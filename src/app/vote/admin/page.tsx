"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useXAccount, useXSignMessage } from "@sodax/wallet-sdk-react";
import { WalletDialog } from "@/components/WalletDialog";
import { useCurrentRound } from "@/lib/hooks";

const ADMIN_WALLET = (process.env.NEXT_PUBLIC_ADMIN_WALLET ?? "0x9aa8f40bff01e953fe278179c3888ae8195b839b").toLowerCase();

type Charity = { id: string; name: string; blurb: string };

function nonce() {
  const b = new Uint8Array(8);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/**
 * Round control. Every action is a message signed by the admin wallet
 * (OPEN_ROUND / CLOSE_ROUND with a single-use nonce); the server recovers the
 * signer before it writes anything.
 */
export default function AdminPage() {
  const evm = useXAccount({ xChainType: "EVM" });
  const { mutateAsync: sign } = useXSignMessage();
  const qc = useQueryClient();
  const round = useCurrentRound();
  const charities = useQuery({
    queryKey: ["charities"],
    queryFn: async () => {
      const r = await fetch("/api/charities");
      if (!r.ok) throw new Error("Charity list unavailable (database offline?)");
      return (await r.json()) as Charity[];
    },
    retry: 0,
  });
  const [picked, setPicked] = useState<string[]>([]);
  const [threshold, setThreshold] = useState("500");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);

  const isAdmin = evm.address?.toLowerCase() === ADMIN_WALLET;

  async function signed(message: string) {
    const s = await sign({ xChainType: "EVM", message });
    if (typeof s !== "string") throw new Error("No signature returned.");
    return s;
  }

  async function open() {
    setBusy(true);
    setMsg(null);
    try {
      const thr = Number(threshold);
      if (!Number.isFinite(thr) || thr <= 0) throw new Error("Threshold must be a positive number.");
      const n = nonce();
      const signature = await signed(`OPEN_ROUND::${n}::${picked.join(",")}::${thr}`);
      const r = await fetch("/api/rounds", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ candidateIds: picked, thresholdUsd: thr, nonce: n, signature }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Open failed.");
      setMsg("Round opened.");
      setPicked([]);
      qc.invalidateQueries({ queryKey: ["round"] });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Open failed.");
    } finally {
      setBusy(false);
    }
  }

  async function close(winnerId: string) {
    const r0 = round.data?.round;
    if (!r0) return;
    setBusy(true);
    setMsg(null);
    try {
      const n = nonce();
      const signature = await signed(`CLOSE_ROUND::${n}::${r0.id}::${winnerId}`);
      const r = await fetch("/api/rounds/close", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roundId: r0.id, winnerId, nonce: n, signature }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Close failed.");
      setMsg("Round closed and winner declared.");
      qc.invalidateQueries({ queryKey: ["round"] });
      qc.invalidateQueries({ queryKey: ["rounds-history"] });
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Close failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" style={{ paddingTop: "clamp(36px,6vw,72px)" }}>
      <div className="wrap" style={{ maxWidth: 820, display: "grid", gap: 28 }}>
        <div>
          <h1 className="display h2">Returning officer.</h1>
          <p className="body" style={{ marginTop: 12 }}>
            Open a round with three charities from the shortlist, or close the current one and declare the winner. Only the
            admin wallet can sign these.
          </p>
        </div>

        {!evm.address ? (
          <button className="btn btn--ink" onClick={() => setWalletOpen(true)} style={{ justifySelf: "start" }}>Connect the admin wallet</button>
        ) : !isAdmin ? (
          <p className="note">This wallet is not the admin wallet. Nothing here will be accepted.</p>
        ) : null}

        {msg && <p className="note note--info" role="status">{msg}</p>}

        <div className="ballot">
          <div className="ballot__head"><h2 className="h3">Current round</h2></div>
          <div className="ballot__body">
            {round.error ? (
              <p className="muted">Unavailable: the vote database is offline.</p>
            ) : !round.data?.round ? (
              <p className="muted">No open round.</p>
            ) : (
              <ul className="candidates" style={{ borderTop: 0 }}>
                {round.data.round.candidates.map((c) => (
                  <li key={c.id} className="cand" style={{ gridTemplateColumns: "1fr auto auto" }}>
                    <span className="cand__name" style={{ fontSize: "1rem" }}>{c.name}</span>
                    <span className="num muted">{c.tally.points.toLocaleString("en-US")} pts</span>
                    <button className="btn btn--ghost" disabled={!isAdmin || busy} onClick={() => close(c.id)} style={{ padding: "8px 12px", fontSize: "0.86rem" }}>
                      Declare winner
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="ballot">
          <div className="ballot__head"><h2 className="h3">Open a new round</h2><span className="ballot__serial">{picked.length}/3 picked</span></div>
          <div className="ballot__body" style={{ display: "grid", gap: 14 }}>
            {charities.error && <p className="note">{(charities.error as Error).message}</p>}
            <ul className="candidates" style={{ borderTop: 0 }}>
              {charities.data?.map((c) => {
                const on = picked.includes(c.id);
                return (
                  <li
                    key={c.id}
                    className="cand cand--pick"
                    style={{ gridTemplateColumns: "1fr 40px" }}
                    onClick={() => setPicked((p) => (on ? p.filter((x) => x !== c.id) : p.length < 3 ? [...p, c.id] : p))}
                  >
                    <div>
                      <div className="cand__name" style={{ fontSize: "1rem" }}>{c.name}</div>
                      <p className="cand__blurb">{c.blurb}</p>
                    </div>
                    <span className="tick" data-on={on}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5l15 15M19.5 4.5l-15 15" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /></svg>
                    </span>
                  </li>
                );
              })}
            </ul>
            <label style={{ display: "grid", gap: 6, maxWidth: 260 }}>
              <span className="caps muted">Payout threshold (USD)</span>
              <input className="field amount" style={{ padding: "8px 12px", fontSize: "1.1rem" }} value={threshold} onChange={(e) => setThreshold(e.target.value)} inputMode="decimal" />
            </label>
            <button className="btn btn--stamp" disabled={!isAdmin || busy || picked.length !== 3} onClick={open} style={{ justifySelf: "start" }}>
              {busy ? "Waiting for signature…" : "Sign and open round"}
            </button>
            <p className="muted" style={{ fontSize: "0.86rem", margin: 0 }}>
              Opening a round closes any other open round. Fee claims from the hub are done with SODAX partner tooling, outside this app.
            </p>
          </div>
        </div>
      </div>
      <WalletDialog open={walletOpen} focus="EVM" onClose={() => setWalletOpen(false)} />
    </section>
  );
}
