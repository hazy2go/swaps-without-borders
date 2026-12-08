import type { Metadata } from "next";
import { PotBreakdown } from "@/components/PotBreakdown";
import { RoundHistory } from "@/components/RoundHistory";
import { PotDeclaration } from "@/components/PotDeclaration";
import { CHARITY_WALLET } from "@/lib/charity";

export const metadata: Metadata = { title: "The pot", description: "Every fee the charity wallet has earned, per token, read live from SODAX." };

export default function PotPage() {
  const api = `https://api.sodax.com/v1/be/partners/${CHARITY_WALLET}/summary`;
  return (
    <>
      <section className="section" style={{ paddingTop: "clamp(36px,6vw,72px)" }}>
        <div className="wrap hero__grid" style={{ alignItems: "end" }}>
          <div>
            <h1 className="display h1">The box, opened.</h1>
            <p className="lede" style={{ marginTop: 18 }}>
              Every fee this app has routed to charity, by token, as SODAX reports it. Nothing on this page comes from our
              own database.
            </p>
          </div>
          <PotDeclaration />
        </div>
      </section>
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <PotBreakdown />
        </div>
      </section>
      <section className="section section--sky perf-top">
        <div className="wrap section-head" style={{ marginBottom: 0 }}>
          <h2 className="display h2">Check it yourself.</h2>
          <div className="body" style={{ display: "grid", gap: 12 }}>
            <p style={{ margin: 0 }}>The figures above are one public request away. No key needed:</p>
            <pre className="mono" style={{ margin: 0, background: "var(--white)", padding: "12px 14px", fontSize: "0.8rem", whiteSpace: "pre-wrap", wordBreak: "break-all", borderRadius: 2 }}>
              {`curl ${api}`}
            </pre>
            <p style={{ margin: 0 }}>
              Fees accrue on the Sonic hub as one balance per source token. USD values use the SODAX solver oracle at the
              moment you load the page, so they move with prices.
            </p>
          </div>
        </div>
      </section>
      <section className="section section--rose perf-top">
        <div className="wrap" style={{ maxWidth: 980 }}>
          <h2 className="display h2" style={{ marginBottom: 28 }}>Payout declarations.</h2>
          <RoundHistory />
        </div>
      </section>
    </>
  );
}
