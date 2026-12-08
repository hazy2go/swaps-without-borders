"use client";

import Link from "next/link";
import { CHARITY_WALLET, charityWalletUrl } from "@/lib/charity";
import { usd, short } from "@/lib/format";
import { usePot } from "@/lib/hooks";
import { LiveFigure } from "./LiveFigure";

export function PotDeclaration() {
  const { data, error, isLoading } = usePot();
  return (
    <div className="declaration">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <span className="caps">Fees earned for charity, all time</span>
        <span className="muted" style={{ fontSize: "0.8rem", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 9, background: error ? "var(--ink-3)" : "var(--stamp)", display: "inline-block" }} />
          {error ? "Offline" : "Live from SODAX"}
        </span>
      </div>
      {isLoading ? (
        <div className="declaration__figure skeleton" style={{ width: "6ch" }}>$0.00</div>
      ) : (
        <div className="declaration__figure">
          <LiveFigure value={data?.totalUsd ?? null} />
        </div>
      )}
      <div className="declaration__meta">
        <span>
          Swap volume behind it <strong className="num">{data ? usd(data.volumeUsd) : "–"}</strong>
        </span>
        <span>
          Held at{" "}
          <a href={charityWalletUrl} target="_blank" rel="noreferrer" className="mono">
            {short(CHARITY_WALLET, 6, 4)}
          </a>{" "}
          on Sonic
        </span>
        <Link href="/pot">Where it sits →</Link>
      </div>
    </div>
  );
}
