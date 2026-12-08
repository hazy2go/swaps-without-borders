import Link from "next/link";
import { CHARITY_WALLET, charityWalletUrl } from "@/lib/charity";
import { LogoMark } from "./Logo";

export function SiteFoot() {
  return (
    <footer className="foot">
      <div className="wrap foot__grid">
        <div>
          <div className="brand" style={{ marginBottom: 14 }}>
            <LogoMark size={24} box="#dcead6" />
            <span className="brand__word" style={{ color: "var(--stock)" }}>Swaps without Borders</span>
          </div>
          <p style={{ margin: 0, maxWidth: "46ch" }}>
            Cross-network swaps on SODAX, intent-based and filled by solvers. 0.1% of every swap goes to a public charity
            wallet on Sonic, and the people who swap choose where it goes.
          </p>
          <p className="mono" style={{ margin: "14px 0 0", fontSize: "0.8rem", wordBreak: "break-all" }}>
            Charity wallet: <a href={charityWalletUrl} target="_blank" rel="noreferrer">{CHARITY_WALLET}</a>
          </p>
        </div>
        <div>
          <div className="caps" style={{ color: "var(--stock)", marginBottom: 10 }}>The app</div>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
            <li><Link href="/">Swap</Link></li>
            <li><Link href="/vote">Vote</Link></li>
            <li><Link href="/pot">The pot</Link></li>
            <li><Link href="/ledger">Ledger</Link></li>
            <li><Link href="/?showcase=1">Demo without a wallet</Link></li>
          </ul>
        </div>
        <div>
          <div className="caps" style={{ color: "var(--stock)", marginBottom: 10 }}>The source</div>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6 }}>
            <li><a href="https://github.com/hazy2go/swaps-without-borders" target="_blank" rel="noreferrer">Code (MIT)</a></li>
            <li><a href="https://docs.sodax.com" target="_blank" rel="noreferrer">SODAX docs</a></li>
            <li><a href={charityWalletUrl} target="_blank" rel="noreferrer">Wallet on Sonicscan</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
