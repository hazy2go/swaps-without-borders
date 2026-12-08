import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ledgerOffline } from "@/lib/db-safe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/rounds/history — closed rounds, their winners and final counts. */
export async function GET() {
  try {
    const rounds = await prisma.voteRound.findMany({
      where: { status: "closed" },
      orderBy: { closedAt: "desc" },
      take: 20,
      include: { ballots: { select: { candidateId: true, pointsSnapshot: true } } },
    });
    const ids = [...new Set(rounds.flatMap((r) => r.candidateIds))];
    const charities = await prisma.charity.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, website: true } });
    const name = (id: string | null) => charities.find((c) => c.id === id)?.name ?? null;
    return NextResponse.json({
      rounds: rounds.map((r) => {
        const tally = r.candidateIds.map((id) => ({
          id,
          name: name(id) ?? "Unknown charity",
          points: r.ballots.filter((b) => b.candidateId === id).reduce((s, b) => s + b.pointsSnapshot, 0),
          voters: r.ballots.filter((b) => b.candidateId === id).length,
        }));
        return {
          id: r.id,
          openedAt: r.openedAt,
          closedAt: r.closedAt,
          thresholdUsd: Number(r.thresholdUsd),
          winnerId: r.winnerId,
          winnerName: name(r.winnerId),
          tally,
          voters: r.ballots.length,
        };
      }),
    }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return ledgerOffline(err, "rounds/history");
  }
}
