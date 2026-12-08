"use client";

import {
  useConnectedChains,
  useEnabledChainTypes,
  useXConnect,
  useXConnectorsByChain,
  useXDisconnect,
  type IXConnector,
} from "@sodax/wallet-sdk-react";
import { useEffect, useRef, useState } from "react";
import { short } from "@/lib/format";

export const FAMILY_LABEL: Record<string, string> = {
  EVM: "EVM networks",
  SOLANA: "Solana",
  SUI: "Sui",
  STELLAR: "Stellar",
  ICON: "ICON",
  INJECTIVE: "Injective",
  NEAR: "NEAR",
  BITCOIN: "Bitcoin",
  STACKS: "Stacks",
  TRON: "Tron",
  XRP: "XRP Ledger",
  TON: "TON",
  ZCASH: "Zcash",
  CARDANO: "Cardano",
};

const ORDER = ["EVM", "SOLANA", "SUI", "STELLAR", "XRP", "NEAR", "INJECTIVE", "ICON", "STACKS", "BITCOIN", "TRON", "TON", "ZCASH", "CARDANO"];

export function WalletDialog({ open, onClose, focus }: { open: boolean; onClose: () => void; focus?: string | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  const enabled = useEnabledChainTypes();
  const byChain = useXConnectorsByChain();
  const { chains } = useConnectedChains();
  const { mutateAsync: connect } = useXConnect();
  const disconnect = useXDisconnect();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (open && focus) document.getElementById(`wl-${focus}`)?.scrollIntoView({ block: "center" });
  }, [open, focus]);

  const families = [...enabled].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

  async function onConnect(c: IXConnector) {
    setErr(null);
    if (!c.isInstalled && c.installUrl) {
      window.open(c.installUrl, "_blank", "noopener");
      return;
    }
    setBusy(c.id + c.xChainType);
    try {
      await connect(c);
    } catch (e) {
      setErr(e instanceof Error ? e.message.slice(0, 160) : "Could not connect.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={onClose} aria-labelledby="wl-title">
      <div className="dialog__head">
        <h2 id="wl-title" className="h3">Wallets</h2>
        <button className="dialog__close" onClick={onClose} aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
      </div>
      <div className="wl">
        <p className="body" style={{ fontSize: "0.9rem", margin: "10px 0 4px" }}>
          Connect the wallet you swap from. Connect a second one if you want the output on another network.
        </p>
        {err && <p className="note" role="alert">{err}</p>}
        {families.map((fam) => {
          const conn = chains.find((c) => c.chainType === fam);
          const list = (byChain[fam] ?? []) as IXConnector[];
          return (
            <section key={fam} id={`wl-${fam}`} className="wl__fam" style={focus === fam ? { background: "var(--stock)", margin: "0 -20px", padding: "14px 20px" } : undefined}>
              <div className="wl__row">
                <span className="h3" style={{ fontSize: "1rem" }}>{FAMILY_LABEL[fam] ?? fam}</span>
                {conn?.account.address ? (
                  <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span className="mono" style={{ fontSize: "0.85rem" }}>{short(conn.account.address)}</span>
                    <button className="linkbtn" style={{ fontSize: "0.85rem" }} onClick={() => disconnect({ xChainType: fam })}>
                      Disconnect
                    </button>
                  </span>
                ) : null}
              </div>
              {!conn?.account.address && (
                <div className="wl__conns">
                  {list.length === 0 && <span className="muted" style={{ fontSize: "0.86rem" }}>No wallet detected for this network in this browser.</span>}
                  {list.map((c) => (
                    <button key={c.id} className="wl__conn" onClick={() => onConnect(c)} disabled={!!busy}>
                      {c.icon ? <img src={c.icon} alt="" /> : null}
                      {busy === c.id + c.xChainType ? "Connecting…" : c.name}
                      {!c.isInstalled && c.installUrl ? <span className="muted" style={{ fontWeight: 500 }}>install</span> : null}
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </dialog>
  );
}
