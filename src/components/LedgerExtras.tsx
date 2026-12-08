"use client";

import { Suspended } from "./Suspended";
import { useConnectedChains } from "@sodax/wallet-sdk-react";
import { isOffline, useLeaderboard, useLedger } from "@/lib/hooks";
import { short, usd } from "@/lib/format";
import { LedgerTable } from "./LedgerTable";

export function LedgerTotals() {
  const { data } = useLedger(1);
  if (!data) return null;
  const cells = [
    ["Confirmed swaps", data.totals.swaps.toLocaleString("en-US")],
    ["Volume counted", usd(data.totals.usd)],
    ["Points issued", data.totals.points.toLocaleString("en-US")],
    ["Wallets", data.totals.wallets.toLocaleString("en-US")],
  ];
  return (
    <dl style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", margin: "0 0 36px", borderTop: "2px solid var(--ink)" }}>
      {cells.map(([k, v]) => (
        <div key={k} style={{ padding: "14px 16px 14px 0" }}>
          <dt className="caps muted">{k}</dt>
          <dd className="num" style={{ margin: "6px 0 0", fontSize: "1.6rem" }}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MyLedger() {
  const { chains } = useConnectedChains();
  const addrs = chains.map((c) => c.account.address).filter((a): a is string => !!a);
  if (!addrs.length) return null;
  return (
    <div style={{ marginBottom: 40 }}>
      {addrs.map((a) => (
        <div key={a} style={{ marginBottom: 20 }}>
          <h2 className="h3" style={{ marginBottom: 10 }}>
            Your swaps <span className="mono muted" style={{ fontWeight: 400, fontSize: "0.86rem" }}>{short(a)}</span>
          </h2>
          <LedgerTable limit={20} wallet={a} />
        </div>
      ))}
      <h2 className="h3" style={{ marginBottom: 10 }}>Everyone</h2>
    </div>
  );
}

export function Leaderboard() {
  const { data, error, isLoading } = useLeaderboard();
  if (error) return <Suspended title="Count suspended">{isOffline(error) ? "The leaderboard is offline with the points ledger." : "Could not load the leaderboard."}</Suspended>;
  if (isLoading) return <div className="skeleton" style={{ height: 160 }} />;
  if (!data?.rows.length) return <p className="body">Nobody has scored yet.</p>;
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr><th>#</th><th>Wallet</th><th className="r">Swaps</th><th className="r">Volume</th><th className="r">Points</th></tr>
        </thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.wallet}>
              <td className="num muted">{r.rank}</td>
              <td className="mono" style={{ fontSize: "0.86rem" }}>{short(r.wallet, 8, 6)}</td>
              <td className="r num">{r.swapCount}</td>
              <td className="r num">{usd(r.totalUsd)}</td>
              <td className="r num" style={{ fontWeight: 600 }}>{r.totalPoints.toLocaleString("en-US")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
