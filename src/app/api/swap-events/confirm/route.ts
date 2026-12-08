import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { verifySwap } from "@/lib/verify";
import { ledgerOffline } from "@/lib/db-safe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/swap-events/confirm  { id }
 *
 * Reconciles a logged swap against SODAX. Points only count once a row is
 * `confirmed`, and only this route sets that, from the API's own record
 * (see lib/verify.ts). The client cannot confirm, price or score a swap.
 */

const RX_CUID = /^[a-z0-9]{20,40}$/;

export async function POST(req: Request) {
  const rl = rateLimit(`swap-confirm:${clientIp(req)}`, { limit: 60, windowMs: 60_000 });
  if (!rl.allowed) return NextResponse.json({ error: "rate limit exceeded" }, { status: 429 });

  let body: { id?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }
  if (typeof body.id !== "string" || !RX_CUID.test(body.id)) {
    return NextResponse.json({ error: "invalid id" }, { status: 400 });
  }

  try {
    const row = await prisma.swapEvent.findUnique({ where: { id: body.id } });
    if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (row.status !== "submitted") {
      return NextResponse.json({ ok: true, status: row.status, pointsAwarded: row.status === "confirmed" ? row.pointsAwarded : 0 });
    }

    const v = await verifySwap(row);

    if (v.verdict === "confirmed") {
      const updated = await prisma.swapEvent.update({
        where: { id: row.id },
        data: {
          status: "confirmed",
          confirmedAt: new Date(),
          intentHash: v.intentHash ?? row.intentHash,
          dstTxHash: v.hubTxHash ?? row.dstTxHash,
          // Rows from the old SDK build keep the points they were logged with.
          ...(v.usd != null && row.presetId === "api-v1"
            ? { usdValue: v.usd, pointsAwarded: v.points ?? 0, priceSource: "sodax-oracle" }
            : {}),
        },
      });
      return NextResponse.json({ ok: true, status: "confirmed", pointsAwarded: updated.pointsAwarded, usdValue: updated.usdValue });
    }
    if (v.verdict === "failed" && v.reason.includes("different wallet")) {
      // Someone logged a tx that is not theirs. Drop the row so the unique
      // txHash is free for the real owner to log.
      await prisma.swapEvent.delete({ where: { id: row.id } });
      return NextResponse.json({ ok: true, status: "failed", reason: v.reason });
    }
    if (v.verdict === "failed") {
      await prisma.swapEvent.update({ where: { id: row.id }, data: { status: "failed" } });
      return NextResponse.json({ ok: true, status: "failed", reason: v.reason });
    }
    return NextResponse.json({ ok: true, status: "submitted", stage: v.verdict === "pending" ? v.stage : "unknown" });
  } catch (err) {
    if (err instanceof Error && /prisma|database|P10\d\d/i.test(err.message)) return ledgerOffline(err, "confirm");
    console.error("[confirm]", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: true, status: "submitted", stage: "retry" });
  }
}
