import { NextResponse } from "next/server";

/**
 * The points ledger lives in Postgres. When the database is unreachable the
 * swap still works (it only needs the SODAX API), so ledger routes answer a
 * clear 503 instead of a stack trace and the UI shows an "offline" state.
 */
export function ledgerOffline(err: unknown, where: string) {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`[ledger] ${where}:`, msg.split("\n").slice(-2).join(" "));
  return NextResponse.json(
    { error: "ledger_offline", message: "The points ledger is offline right now. Swaps still work." },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}
