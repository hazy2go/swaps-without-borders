"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConnectedChains } from "@sodax/wallet-sdk-react";
import { useState } from "react";
import { LogoMark } from "./Logo";
import { WalletDialog } from "./WalletDialog";
import { short } from "@/lib/format";

const LINKS = [
  { href: "/", label: "Swap" },
  { href: "/vote", label: "Vote" },
  { href: "/pot", label: "The pot" },
  { href: "/ledger", label: "Ledger" },
];

export function SiteBar() {
  const path = usePathname();
  const { chains, total, status } = useConnectedChains();
  const [open, setOpen] = useState(false);
  const first = chains[0]?.account.address;

  return (
    <header className="bar">
      <div className="wrap bar__in">
        <Link href="/" className="brand" aria-label="Swaps without Borders, home">
          <LogoMark size={28} box="#dcead6" />
          <span className="brand__word">Swaps without Borders</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={(l.href === "/" ? path === "/" : path.startsWith(l.href)) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <button className="btn btn--onbar" onClick={() => setOpen(true)}>
          {status === "loading" ? (
            "Wallets"
          ) : total === 0 ? (
            "Connect"
          ) : (
            <span className="mono" style={{ fontWeight: 500 }}>
              {short(first ?? "", 5, 4)}
              {total > 1 ? ` +${total - 1}` : ""}
            </span>
          )}
        </button>
      </div>
      <div className="bar__perf" aria-hidden="true" />
      <WalletDialog open={open} onClose={() => setOpen(false)} />
    </header>
  );
}
