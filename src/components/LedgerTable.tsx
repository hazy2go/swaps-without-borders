"use client";

import { Suspended } from "./Suspended";
import { formatUnits } from "@/lib/swap";
import { ago, short, txUrl, usd } from "@/lib/format";
import { isOffline, useCatalog, useLedger } from "@/lib/hooks";

export function LedgerTable({ limit = 10, wallet }: { limit?: number; wallet?: string }) {
  const { data, error, isLoading } = useLedger(limit, wallet);
  const { data: cat } = useCatalog();
  const name = (k: string) => cat?.chains.find((c) => c.key === k)?.name ?? k;

  if (error) {
    return (
      <Suspended title="Count suspended">
        {isOffline(error)
          ? "The points ledger is offline. Swaps and the pot are unaffected, and confirmed swaps will be counted once it is back."
          : "Could not load the ledger. Try again in a minute."}
      </Suspended>
    );
  }
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th>When</th>
            <th>Wallet</th>
            <th>Route</th>
            <th className="r">Sent</th>
            <th className="r">USD</th>
            <th className="r">Points</th>
          </tr>
        </thead>
        <tbody>
          {isLoading &&
            Array.from({ length: 4 }).map((_, i) => (
              <tr key={i}>
                <td colSpan={6}><div className="skeleton" style={{ height: 18 }} /></td>
              </tr>
            ))}
          {data?.swaps.length === 0 && (
            <tr>
              <td colSpan={6} className="muted" style={{ padding: "28px 12px" }}>
                No confirmed swaps yet{wallet ? " for this wallet" : ""}. The first one lands here the moment solvers fill it.
              </td>
            </tr>
          )}
          {data?.swaps.map((s) => {
            const link = s.txHash ? txUrl(s.srcChain, s.txHash) : null;
            return (
              <tr key={s.id}>
                <td className="muted" style={{ whiteSpace: "nowrap" }}>
                  {link ? <a href={link} target="_blank" rel="noreferrer">{ago(s.confirmedAt ?? s.createdAt)}</a> : ago(s.confirmedAt ?? s.createdAt)}
                </td>
                <td className="mono" style={{ fontSize: "0.84rem" }}>{short(s.wallet, 6, 4)}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {s.srcSymbol} <span className="muted">{name(s.srcChain)}</span> → {s.dstSymbol} <span className="muted">{name(s.dstChain)}</span>
                </td>
                <td className="r num">{formatUnits(BigInt(s.srcAmountRaw || "0"), s.srcDecimals, 4)}</td>
                <td className="r num">{usd(s.usdValue, { cents: true })}</td>
                <td className="r num">{s.points.toLocaleString("en-US")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
