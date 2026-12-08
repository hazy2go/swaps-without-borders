"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Catalog, CatalogToken } from "@/lib/catalog-types";
import { usd } from "@/lib/format";

export function TokenGlyph({ t }: { t: Pick<CatalogToken, "symbol" | "stock"> }) {
  const label = t.symbol.replace(/[^A-Za-z0-9]/g, "").slice(0, t.stock ? 4 : 3).toUpperCase();
  return (
    <span className={`glyph${t.stock ? " glyph--stock" : ""}`} aria-hidden="true">
      {label}
    </span>
  );
}

export function TokenPicker({
  open,
  onClose,
  onPick,
  catalog,
  chainKey,
  title,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (t: CatalogToken) => void;
  catalog: Catalog | undefined;
  chainKey: string | null;
  title: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [net, setNet] = useState<string>("all");
  const [q, setQ] = useState("");
  const [stocksOnly, setStocksOnly] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setNet(chainKey ?? "all");
      setQ("");
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, chainKey]);

  const chainName = useMemo(() => new Map(catalog?.chains.map((c) => [c.key, c.name]) ?? []), [catalog]);

  const list = useMemo(() => {
    if (!catalog) return [];
    const needle = q.trim().toLowerCase();
    return catalog.tokens
      .filter((t) => net === "all" || t.chainKey === net)
      .filter((t) => !stocksOnly || t.stock)
      .filter(
        (t) =>
          !needle ||
          t.symbol.toLowerCase().includes(needle) ||
          t.name.toLowerCase().includes(needle) ||
          t.address.toLowerCase() === needle,
      )
      .sort((a, b) => {
        if (needle) {
          const ax = a.symbol.toLowerCase() === needle ? 0 : 1;
          const bx = b.symbol.toLowerCase() === needle ? 0 : 1;
          if (ax !== bx) return ax - bx;
        }
        return 0;
      })
      .slice(0, 400);
  }, [catalog, net, q, stocksOnly]);

  const stockCount = catalog?.tokens.filter((t) => t.stock && (net === "all" || t.chainKey === net)).length ?? 0;

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={onClose} aria-labelledby="tp-title">
      <div className="dialog__head">
        <h2 id="tp-title" className="h3">{title}</h2>
        <button className="dialog__close" onClick={onClose} aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
      </div>
      <div className="tp">
        <div className="tp__nets" role="group" aria-label="Network">
          <button className="tp__net" aria-pressed={net === "all"} onClick={() => setNet("all")}>
            <span>All networks</span>
            <span className="num">{catalog?.tokens.length ?? ""}</span>
          </button>
          {catalog?.chains.map((c) => (
            <button
              key={c.key}
              className="tp__net"
              aria-pressed={net === c.key}
              onClick={() => setNet(c.key)}
              disabled={c.tokenCount === 0}
              title={c.tokenCount === 0 ? "No swap tokens listed on this network yet" : undefined}
              style={c.tokenCount === 0 ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
            >
              <span>{c.name}</span>
              <span className="num">{c.tokenCount}</span>
            </button>
          ))}
        </div>
        <div className="tp__list">
          <div className="tp__search">
            <input
              autoFocus
              placeholder="Search by name, ticker or address"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search tokens"
            />
            <div className="chips">
              <button className="chip" aria-pressed={!stocksOnly} onClick={() => setStocksOnly(false)}>All tokens</button>
              <button className="chip" aria-pressed={stocksOnly} onClick={() => setStocksOnly(true)}>
                Stocks <span className="num">{stockCount}</span>
              </button>
            </div>
          </div>
          {!catalog && <p className="muted" style={{ padding: 16 }}>Loading the token list from SODAX…</p>}
          {catalog && list.length === 0 && <p className="muted" style={{ padding: 16 }}>Nothing matches. Try another network or ticker.</p>}
          {list.map((t) => (
            <button key={`${t.chainKey}:${t.address}`} className="tp__tok" onClick={() => onPick(t)}>
              <TokenGlyph t={t} />
              <span style={{ minWidth: 0 }}>
                <strong>{t.symbol}</strong>
                {t.stock && <span className="caps" style={{ marginLeft: 8, color: "var(--ink-3)", fontSize: "0.62rem" }}>Stock</span>}
                <small>
                  {t.name} · {chainName.get(t.chainKey) ?? t.chainKey}
                </small>
              </span>
              <span className="num muted" style={{ fontSize: "0.82rem" }}>{t.usd != null ? usd(t.usd, { cents: true }) : ""}</span>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
