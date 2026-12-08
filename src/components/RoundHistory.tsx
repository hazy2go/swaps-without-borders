"use client";

import { Suspended } from "./Suspended";
import { isOffline, useRoundHistory } from "@/lib/hooks";
import { usd } from "@/lib/format";

export function RoundHistory() {
  const { data, error, isLoading } = useRoundHistory();
  if (error) {
    return (
      <Suspended title="Records unavailable">
        {isOffline(error) ? "Past rounds live in the vote database, which is offline right now." : "Could not load past rounds."}
      </Suspended>
    );
  }
  if (isLoading) return <div className="skeleton" style={{ height: 120 }} />;
  if (!data?.rounds.length) return <p className="body">No round has closed yet. The first declaration will be posted here.</p>;
  return (
    <div style={{ display: "grid", gap: 28 }}>
      {data.rounds.map((r) => {
        const total = Math.max(1, r.tally.reduce((s, t) => s + t.points, 0));
        return (
          <article key={r.id} style={{ borderTop: "2px solid var(--ink)", paddingTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <span className="h3">
                {r.closedAt ? new Date(r.closedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Closed"}
              </span>
              <span className="muted num" style={{ fontSize: "0.86rem" }}>
                {r.voters} ballots · threshold {usd(r.thresholdUsd)}
              </span>
            </div>
            <table className="table" style={{ marginTop: 10 }}>
              <tbody>
                {r.tally.map((t) => (
                  <tr key={t.id}>
                    <td>
                      {t.id === r.winnerId && <span className="caps" style={{ color: "var(--stamp)", marginRight: 10 }}>Elected</span>}
                      {t.name}
                    </td>
                    <td className="r num">{t.points.toLocaleString("en-US")} pts</td>
                    <td className="r num muted">{((t.points / total) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        );
      })}
    </div>
  );
}
