"use client";

import { Suspended } from "./Suspended";
import { useXAccount, useXSignMessage } from "@sodax/wallet-sdk-react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { isOffline, useCurrentRound, useLedger } from "@/lib/hooks";
import { ago, usd } from "@/lib/format";
import { XMark } from "./Logo";
import { WalletDialog } from "./WalletDialog";

/** The current round as a ballot paper. `interactive` turns the rows into a vote. */
export function BallotRows({ interactive = false }: { interactive?: boolean }) {
  const { data, error, isLoading } = useCurrentRound();
  const evm = useXAccount({ xChainType: "EVM" });
  const { data: mine } = useLedger(1, interactive ? evm.address : undefined);
  const { mutateAsync: sign } = useXSignMessage();
  const qc = useQueryClient();
  const [pick, setPick] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);

  if (error) {
    return (
      <Suspended>
        {isOffline(error)
          ? "The ballot box is offline, so rounds and votes can't be shown. The count resumes when it is back. Swaps and the pot are unaffected."
          : "Could not load the current round. Try again in a minute."}
      </Suspended>
    );
  }
  if (isLoading) return <div className="skeleton" style={{ height: 220 }} />;

  const round = data?.round;
  if (!round) {
    return (
      <div className="candidates" style={{ padding: "28px 4px" }}>
        <p className="h3" style={{ margin: 0 }}>No round is open.</p>
        <p className="body" style={{ marginTop: 8 }}>
          A round opens when the pot is worth sending. Until then every swap keeps adding points, and points carry over to
          the next ballot.
        </p>
      </div>
    );
  }

  const total = Math.max(1, round.totals.points);
  const myPoints = mine?.totals.points ?? 0;

  async function cast() {
    if (!pick || !round || !evm.address) return;
    setBusy(true);
    setMsg(null);
    try {
      const message = `VOTE::${round.id}::${pick}::${evm.address.toLowerCase()}`;
      const signature = await sign({ xChainType: "EVM", message });
      if (typeof signature !== "string") throw new Error("Wallet returned no signature.");
      const r = await fetch("/api/ballots", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roundId: round.id, wallet: evm.address, candidateId: pick, signature }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? j.message ?? "The ballot was not accepted.");
      setMsg({ kind: "ok", text: `Counted: ${Number(j.pointsCast).toLocaleString("en-US")} points behind your choice.` });
      qc.invalidateQueries({ queryKey: ["round"] });
    } catch (e) {
      const t = e instanceof Error ? e.message : "Something went wrong.";
      setMsg({ kind: "err", text: /reject|denied/i.test(t) ? "You declined the signature. No ballot was cast." : t });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="declaration__meta" style={{ marginBottom: 12 }}>
        <span>Opened {ago(round.openedAt)}</span>
        <span>Pays out at <strong className="num">{usd(round.thresholdUsd)}</strong></span>
        <span><strong className="num">{round.totals.voters}</strong> ballots, <strong className="num">{round.totals.points.toLocaleString("en-US")}</strong> points cast</span>
      </div>
      <ol className="candidates" role={interactive ? "radiogroup" : undefined} aria-label="Candidates">
        {round.candidates.map((c, i) => {
          const share = (c.tally.points / total) * 100;
          const on = pick === c.id;
          return (
            <li
              key={c.id}
              className={`cand${interactive ? " cand--pick" : ""}`}
              role={interactive ? "radio" : undefined}
              aria-checked={interactive ? on : undefined}
              tabIndex={interactive ? 0 : undefined}
              onClick={interactive ? () => setPick(c.id) : undefined}
              onKeyDown={interactive ? (e) => (e.key === " " || e.key === "Enter") && (e.preventDefault(), setPick(c.id)) : undefined}
            >
              <span className="cand__no">{i + 1}</span>
              <div style={{ minWidth: 0 }}>
                <div className="cand__name">{c.name}</div>
                {c.blurb && <p className="cand__blurb">{c.blurb}</p>}
                {c.website && (
                  <a href={c.website} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: "0.86rem" }}>
                    {c.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </a>
                )}
                <div className="cand__bar" aria-hidden="true"><span style={{ width: `${share}%` }} /></div>
              </div>
              <div className="cand__tally num" style={{ textAlign: "right", fontSize: "0.9rem" }}>
                <div>{c.tally.points.toLocaleString("en-US")} pts</div>
                <div className="muted">{c.tally.voters} ballots</div>
              </div>
              <span className="tick" data-on={on}>
                <XMark />
              </span>
            </li>
          );
        })}
      </ol>
      {interactive ? (
        <div style={{ marginTop: 20, display: "grid", gap: 12, maxWidth: 520 }}>
          {!evm.address ? (
            <>
              <button className="btn btn--ink" onClick={() => setWalletOpen(true)}>Connect an EVM wallet to vote</button>
              <p className="muted" style={{ fontSize: "0.86rem", margin: 0 }}>
                Ballots are signed by the wallet that earned the points. Signing is free and sends nothing.
              </p>
            </>
          ) : (
            <>
              <p style={{ margin: 0, fontSize: "0.92rem" }}>
                Your weight: <strong className="num">{myPoints.toLocaleString("en-US")}</strong> points from confirmed swaps.
                {myPoints === 0 && <> <Link href="/">Swap to earn some.</Link></>}
              </p>
              <button className="btn btn--stamp" disabled={!pick || busy || myPoints === 0} onClick={cast}>
                {busy ? "Waiting for your signature…" : pick ? "Sign and cast my ballot" : "Mark one box"}
              </button>
            </>
          )}
          {msg && <p className={msg.kind === "ok" ? "note note--info" : "note"} role="status">{msg.text}</p>}
        </div>
      ) : (
        <p style={{ marginTop: 18 }}>
          <Link href="/vote" className="btn btn--ink">Mark your ballot</Link>
        </p>
      )}
      <WalletDialog open={walletOpen} focus="EVM" onClose={() => setWalletOpen(false)} />
    </div>
  );
}
