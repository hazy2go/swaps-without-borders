import { Suspense } from "react";
import Link from "next/link";
import { SwapBallot } from "@/components/SwapBallot";
import { PotDeclaration } from "@/components/PotDeclaration";
import { MoneyPath } from "@/components/MoneyPath";
import { BallotRows } from "@/components/BallotRows";
import { StockBoard, NetworkCount } from "@/components/StockBoard";
import { LedgerTable } from "@/components/LedgerTable";
import { CHARITY_WALLET, charityWalletUrl } from "@/lib/charity";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero__grid">
          <div style={{ paddingTop: 8 }}>
            <h1 className="display h1">
              Every swap casts <span style={{ color: "var(--stamp)" }}>0.1%</span> for a cause you choose.
            </h1>
            <p className="lede" style={{ marginTop: 22 }}>
              Swap across networks on SODAX, intent-based and filled by solvers. A tenth of a percent of each swap goes
              into one public charity wallet. Your swaps earn the votes that decide who gets it.
            </p>
            <PotDeclaration />
          </div>
          <Suspense fallback={<div className="ballot skeleton" style={{ height: 560 }} />}>
            <SwapBallot />
          </Suspense>
        </div>
      </section>

      <section className="section section--rose perf-top" id="how">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display h2">Where the money goes, step by step.</h2>
            <p className="body">
              No ops cut and no skim. The fee is the only money this app touches, and it goes straight from your swap to a
              wallet anyone can audit.
            </p>
          </div>
          <MoneyPath />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display h2">On the ballot.</h2>
            <p className="body">
              Three charities per round, picked from the community shortlist. Each wallet casts one ballot, weighted by the
              points its confirmed swaps earned.
            </p>
          </div>
          <BallotRows />
        </div>
      </section>

      <section className="section section--sky perf-top">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display h2">Every network. Every stock.</h2>
            <div>
              <p className="body">
                The token list comes live from the SODAX API, so new networks and listings show up here on their own.
                Tokenized stocks are first-class: Solana xStocks and Robinhood stock tokens on every network that carries
                them.
              </p>
              <p style={{ marginTop: 12, fontSize: "0.92rem" }}>
                <NetworkCount />
              </p>
            </div>
          </div>
          <StockBoard />
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display h2">The count.</h2>
            <p className="body">
              Swaps appear here once SODAX reports them filled. Points are worked out on our server from the hub intent
              itself, so they cannot be typed in or farmed.
            </p>
          </div>
          <LedgerTable limit={8} />
          <p style={{ marginTop: 18 }}>
            <Link href="/ledger">Full ledger and leaderboard →</Link>
          </p>
        </div>
      </section>

      <section className="section section--ink">
        <div className="wrap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 28 }}>
          <h2 className="display h2" style={{ color: "var(--stock)" }}>Plain answers.</h2>
          <div className="faq" style={{ borderColor: "var(--stock)" }}>
            <Faq q="Is the 0.1% on top of normal costs?">
              It replaces nothing and adds 0.1% of your input. Network gas and the solver spread are the same as on any
              SODAX swap. The quote you see already accounts for the fee.
            </Faq>
            <Faq q="Where exactly is the money?">
              SODAX credits partner fees on its Sonic hub to the charity wallet{" "}
              <a href={charityWalletUrl} target="_blank" rel="noreferrer" className="mono" style={{ wordBreak: "break-all" }}>{CHARITY_WALLET}</a>.
              The pot figure on this site is read from SODAX&apos;s partner summary for that address, not from our database.
            </Faq>
            <Faq q="Who controls the wallet?">
              Today it is a single-key wallet held by the project maintainer. That is disclosed here on purpose. Moving it
              to a multisig is planned and will be announced with the new address.
            </Faq>
            <Faq q="How are points counted?">
              One point per US dollar of input, priced by the SODAX solver oracle at confirmation. A swap only scores when
              SODAX reports it solved, its hub intent carries the charity fee, and it was created by the wallet claiming
              the points.
            </Faq>
            <Faq q="Can I try it without a wallet?">
              Yes. <Link href="/?showcase=1">Open the demo</Link>: quotes are live, signing is simulated, and nothing is
              sent.
            </Faq>
          </div>
        </div>
      </section>
    </>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <details style={{ borderColor: "rgba(220,234,214,0.2)" }}>
      <summary>{q}</summary>
      <p style={{ color: "rgba(220,234,214,0.8)" }}>{children}</p>
    </details>
  );
}
