import { NextResponse } from "next/server";
import { isAddress, getAddress, recoverMessageAddress } from "viem";
import { prisma } from "@/lib/db";
import { ledgerOffline } from "@/lib/db-safe";

export const dynamic = "force-dynamic";

/**
 * POST /api/ballots
 * Body: { roundId: string, wallet: 0x…, candidateId: string, signature: 0x… }
 *
 * A wallet casts a vote in the current open round. We snapshot their
 * current points balance (sum of pointsAwarded from submitted swaps).
 * Unique constraint [roundId, wallet] prevents double-voting.
 *
 * The wallet signs `VOTE::{roundId}::{candidateId}::{wallet lowercased}`
 * (no gas, no transaction). The server recovers the signer, so nobody can
 * cast a ballot with someone else's points. Ballots are one per wallet per
 * round (unique constraint), so a captured signature cannot be replayed.
 */
export async function POST(req: Request) {
  let body: { roundId?: unknown; wallet?: unknown; candidateId?: unknown; signature?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }

  const { roundId, wallet, candidateId, signature } = body;
  if (typeof roundId !== "string" || !roundId) {
    return NextResponse.json({ error: "bad roundId" }, { status: 400 });
  }
  if (typeof wallet !== "string" || !isAddress(wallet)) {
    return NextResponse.json({ error: "bad wallet (must be EVM 0x)" }, { status: 400 });
  }
  if (typeof candidateId !== "string" || !candidateId) {
    return NextResponse.json({ error: "bad candidateId" }, { status: 400 });
  }

  if (typeof signature !== "string" || !/^0x[0-9a-fA-F]{130,}$/.test(signature)) {
    return NextResponse.json({ error: "sign the ballot with your wallet" }, { status: 400 });
  }
  try {
    const signer = await recoverMessageAddress({
      message: `VOTE::${roundId}::${candidateId}::${wallet.toLowerCase()}`,
      signature: signature as `0x${string}`,
    });
    if (signer.toLowerCase() !== wallet.toLowerCase()) {
      return NextResponse.json({ error: "signature does not match wallet" }, { status: 401 });
    }
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  try {
  const round = await prisma.voteRound.findUnique({ where: { id: roundId } });
  if (!round) return NextResponse.json({ error: "round not found" }, { status: 404 });
  if (round.status !== "open") {
    return NextResponse.json({ error: "round closed" }, { status: 400 });
  }
  if (!round.candidateIds.includes(candidateId)) {
    return NextResponse.json({ error: "candidate not in round" }, { status: 400 });
  }

  const normalized = getAddress(wallet); // checksummed
  const lowercased = normalized.toLowerCase();

  // Snapshot current points = sum of pointsAwarded for this wallet
  // (case-insensitive match on the leaderboard wallet column).
  const grouped = await prisma.swapEvent.groupBy({
    by: ["wallet"],
    // Vote weight = points from solver-confirmed swaps only.
    where: { wallet: { in: [normalized, lowercased] }, status: "confirmed" },
    _sum: { pointsAwarded: true },
  });
  const points = grouped.reduce(
    (acc, g) => acc + (g._sum.pointsAwarded ?? 0),
    0,
  );

  if (points <= 0) {
    return NextResponse.json(
      { error: "No points yet. Swap first to earn them." },
      { status: 400 },
    );
  }

  try {
    const ballot = await prisma.voteBallot.create({
      data: {
        roundId,
        wallet: lowercased,
        candidateId,
        pointsSnapshot: points,
      },
    });
    return NextResponse.json(
      { ok: true, ballotId: ballot.id, pointsCast: points },
      { status: 200 },
    );
  } catch {
    // unique constraint violation = wallet already voted
    return NextResponse.json(
      { error: "already voted in this round" },
      { status: 409 },
    );
  }
  } catch (err) {
    return ledgerOffline(err, "ballots");
  }
}
