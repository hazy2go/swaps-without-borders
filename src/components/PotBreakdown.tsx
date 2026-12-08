"use client";

import { useCatalog, usePot } from "@/lib/hooks";
import { compact, usd } from "@/lib/format";

export function PotBreakdown() {
  const { data, error, isLoading } = usePot();
  const { data: cat } = useCatalog();
  const name = (k: string | null) => (k ? (cat?.chains.find((c) => c.key === k)?.name ?? k) : "Hub");
  if (error) return <p className="note">Could not reach SODAX for the pot. Try again in a minute.</p>;
  return (
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th>Token</th>
            <th>Swapped from</th>
            <th className="r">Amount</th>
            <th className="r">USD now</th>
            <th className="r">Share</th>
          </tr>
        </thead>
        <tbody>
          {isLoading &&
            Array.from({ length: 3 }).map((_, i) => (
              <tr key={i}><td colSpan={5}><div className="skeleton" style={{ height: 18 }} /></td></tr>
            ))}
          {data?.rows.length === 0 && (
            <tr><td colSpan={5} className="muted" style={{ padding: "28px 12px" }}>The box is empty. The first swap fills it.</td></tr>
          )}
          {data?.rows.map((r) => (
            <tr key={r.hubAsset}>
              <td><strong>{r.symbol}</strong></td>
              <td className="muted">{name(r.chainKey)}</td>
              <td className="r num">{compact(r.amount)}</td>
              <td className="r num">{usd(r.usd, { cents: true })}</td>
              <td className="r num muted">{data.totalUsd > 0 && r.usd != null ? `${((r.usd / data.totalUsd) * 100).toFixed(1)}%` : "–"}</td>
            </tr>
          ))}
        </tbody>
        {data && data.rows.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={3} style={{ fontWeight: 700, paddingTop: 14 }}>Total</td>
              <td className="r num" style={{ fontWeight: 700, color: "var(--stamp)", paddingTop: 14 }}>{usd(data.totalUsd, { cents: true })}</td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
