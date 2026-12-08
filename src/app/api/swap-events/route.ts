import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { ledgerOffline } from "@/lib/db-safe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/swap-events
 *
 * Logs a swap the browser just handed to SODAX (`POST /v1/swaps/submit-tx`).
 * The row starts as `submitted` with zero points. Nothing here is trusted for
 * scoring: /api/swap-events/confirm later re-reads the swap from the SODAX API
 * and sets the USD value and points from the hub intent itself.
 *
 * The descriptive fields (symbols, amounts) are kept for the public ledger.
 */

const RX_CHAIN_KEY = /^[a-zA-Z0-9._:-]{1,64}$/;
const RX_SYMBOL = /^[A-Za-z0-9._()\- ]{1,32}$/;
const RX_DECIMAL_STR = /^\d{1,80}$/;
// Addresses and tx hashes span ecosystems: EVM hex, base58, Sui type tags,
// NEAR names, ICON hx/cx, Injective denoms, XRP r-addresses, Stacks contracts.
const RX_CHAIN_ADDR = /^[A-Za-z0-9:._/-]{1,128}$/;
const RX_TX = /^(0x)?[A-Za-z0-9]{32,128}$/;
const RX_ADDR_40 = /^0x[a-fA-F0-9]{40}$/;

function canonAddr(v: string): string {
  return RX_ADDR_40.test(v) ? v.toLowerCase() : v;
}

type Body = Record<string, unknown>;

const str = (v: unknown, rx: RegExp): v is string => typeof v === "string" && rx.test(v);
const int = (v: unknown, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max;

export async function POST(req: Request) {
  const rl = rateLimit(`swap-events:${clientIp(req)}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) return NextResponse.json({ error: "rate limit exceeded" }, { status: 429 });

  if (Number(req.headers.get("content-length") ?? 0) > 4_096) {
    return NextResponse.json({ error: "payload too large" }, { status: 413 });
  }

  let b: Body;
  try {
    b = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  if (!str(b.wallet, RX_CHAIN_ADDR)) return NextResponse.json({ error: "invalid wallet" }, { status: 400 });
  if (!str(b.srcChain, RX_CHAIN_KEY) || !str(b.dstChain, RX_CHAIN_KEY)) {
    return NextResponse.json({ error: "invalid chain" }, { status: 400 });
  }
  if (!str(b.srcToken, RX_CHAIN_ADDR) || !str(b.dstToken, RX_CHAIN_ADDR)) {
    return NextResponse.json({ error: "invalid token" }, { status: 400 });
  }
  if (!str(b.srcSymbol, RX_SYMBOL) || !str(b.dstSymbol, RX_SYMBOL)) {
    return NextResponse.json({ error: "invalid symbol" }, { status: 400 });
  }
  if (!str(b.srcAmountRaw, RX_DECIMAL_STR)) return NextResponse.json({ error: "invalid amount" }, { status: 400 });
  if (b.dstQuotedRaw != null && !str(b.dstQuotedRaw, RX_DECIMAL_STR)) {
    return NextResponse.json({ error: "invalid quoted amount" }, { status: 400 });
  }
  if (!int(b.srcDecimals, 36) || !int(b.dstDecimals, 36)) {
    return NextResponse.json({ error: "invalid decimals" }, { status: 400 });
  }
  if (!str(b.txHash, RX_TX)) return NextResponse.json({ error: "invalid txHash" }, { status: 400 });

  try {
    const existing = await prisma.swapEvent.findUnique({ where: { txHash: b.txHash } });
    if (existing) return NextResponse.json({ ok: true, id: existing.id, idempotent: true });

    const row = await prisma.swapEvent.create({
      data: {
        wallet: canonAddr(b.wallet),
        presetId: "api-v1",
        srcChain: b.srcChain,
        dstChain: b.dstChain,
        srcToken: canonAddr(b.srcToken),
        dstToken: canonAddr(b.dstToken),
        srcSymbol: b.srcSymbol.slice(0, 32),
        dstSymbol: b.dstSymbol.slice(0, 32),
        srcAmountRaw: b.srcAmountRaw,
        srcDecimals: b.srcDecimals,
        dstQuotedRaw: (b.dstQuotedRaw as string | undefined) ?? null,
        dstDecimals: b.dstDecimals,
        usdValue: null,
        priceSource: null,
        pointsAwarded: 0,
        txHash: b.txHash,
        status: "submitted",
      },
    });
    return NextResponse.json({ ok: true, id: row.id });
  } catch (err) {
    return ledgerOffline(err, "swap-events");
  }
}
