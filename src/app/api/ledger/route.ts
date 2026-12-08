import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ledgerOffline } from "@/lib/db-safe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export type LedgerSwap = {
  id: string;
  wallet: string;
  srcChain: string;
  dstChain: string;
  srcSymbol: string;
  dstSymbol: string;
  srcAmountRaw: string;
  srcDecimals: number;
  usdValue: number | null;
  points: number;
  txHash: string | null;
  hubTxHash: string | null;
  confirmedAt: string | null;
  createdAt: string;
};

export type LedgerResponse = {
  swaps: LedgerSwap[];
  totals: { swaps: number; usd: number; points: number; wallets: number };
};

/** GET /api/ledger?limit=25&wallet=… — the public record of solver-confirmed swaps. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const raw = Number(url.searchParams.get("limit"));
  const limit = Math.min(100, Math.max(1, Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 25));
  const wallet = url.searchParams.get("wallet");
  const walletWhere = wallet && /^[A-Za-z0-9:._/-]{1,128}$/.test(wallet)
    ? { wallet: { in: [wallet, wallet.toLowerCase()] } }
    : {};

  try {
    const [rows, agg, wallets] = await Promise.all([
      prisma.swapEvent.findMany({
        where: { status: "confirmed", ...walletWhere },
        orderBy: [{ confirmedAt: "desc" }, { createdAt: "desc" }],
        take: limit,
      }),
      prisma.swapEvent.aggregate({
        where: { status: "confirmed", ...walletWhere },
        _count: { _all: true },
        _sum: { usdValue: true, pointsAwarded: true },
      }),
      prisma.swapEvent.groupBy({ by: ["wallet"], where: { status: "confirmed", ...walletWhere } }),
    ]);
    const out: LedgerResponse = {
      swaps: rows.map((r) => ({
        id: r.id,
        wallet: r.wallet,
        srcChain: r.srcChain,
        dstChain: r.dstChain,
        srcSymbol: r.srcSymbol,
        dstSymbol: r.dstSymbol,
        srcAmountRaw: r.srcAmountRaw,
        srcDecimals: r.srcDecimals,
        usdValue: r.usdValue != null ? Number(r.usdValue) : null,
        points: r.pointsAwarded,
        txHash: r.txHash,
        hubTxHash: r.dstTxHash,
        confirmedAt: r.confirmedAt?.toISOString() ?? null,
        createdAt: r.createdAt.toISOString(),
      })),
      totals: {
        swaps: agg._count._all,
        usd: Number(agg._sum.usdValue ?? 0),
        points: agg._sum.pointsAwarded ?? 0,
        wallets: wallets.length,
      },
    };
    return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    return ledgerOffline(err, "ledger");
  }
}
