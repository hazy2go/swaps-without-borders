import type { Metadata } from "next";
import { LedgerTable } from "@/components/LedgerTable";
import { Leaderboard, LedgerTotals, MyLedger } from "@/components/LedgerExtras";

export const metadata: Metadata = { title: "Ledger", description: "Every solver-confirmed swap and the points it earned." };

export default function LedgerPage() {
  return (
    <>
      <section className="section" style={{ paddingTop: "clamp(36px,6vw,72px)" }}>
        <div className="wrap">
          <div className="section-head">
            <h1 className="display h1">The count, in full.</h1>
            <p className="body">
              A swap is counted when SODAX reports it filled, its hub intent carries the 0.1% charity fee, and it came from
              the wallet that claims it. One point per dollar of input.
            </p>
          </div>
          <LedgerTotals />
          <MyLedger />
          <LedgerTable limit={50} />
        </div>
      </section>
      <section className="section section--rose perf-top">
        <div className="wrap" style={{ maxWidth: 980 }}>
          <h2 className="display h2" style={{ marginBottom: 28 }}>Most points.</h2>
          <Leaderboard />
        </div>
      </section>
    </>
  );
}
