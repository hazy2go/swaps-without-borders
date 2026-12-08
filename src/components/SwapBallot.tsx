"use client";

import { useXAccount, useXService, useWalletProvider } from "@sodax/wallet-sdk-react";
import type { ChainType, XToken } from "@sodax/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { feeOf, FEE_BPS } from "@/lib/charity";
import type { CatalogToken } from "@/lib/catalog-types";
import { usd, short, txUrl } from "@/lib/format";
import { useCatalog } from "@/lib/hooks";
import {
  executeSwap,
  formatUnits,
  getQuote,
  humanQuoteError,
  parseUnits,
  resumePendingSubmits,
  SOURCE_FAMILIES,
  type Phase,
  type SwapState,
} from "@/lib/swap";
import { TokenGlyph, TokenPicker } from "./TokenPicker";
import { WalletDialog, FAMILY_LABEL } from "./WalletDialog";

const SLIPPAGES = [50, 100, 200];

const PHASES: { key: Phase; label: string }[] = [
  { key: "checking", label: "Check allowance and recipients" },
  { key: "approving", label: "Approve the token" },
  { key: "building", label: "Build the intent, 0.1% to the charity box" },
  { key: "signing", label: "Sign in your wallet" },
  { key: "submitting", label: "Hand the intent to SODAX" },
  { key: "relaying", label: "Relay to the Sonic hub" },
  { key: "filling", label: "A solver fills the swap" },
  { key: "solved", label: "Delivered" },
];

type Pick = { chainKey: string; address: string };
const DEFAULT_SRC: Pick = { chainKey: "0x2105.base", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" };
const DEFAULT_DST: Pick = { chainKey: "solana", address: "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB" };

function serialOf(seed: string): string {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return `No. ${String((h >>> 0) % 1_000_000).padStart(6, "0")}`;
}

export function SwapBallot() {
  const showcase = useSearchParams().get("showcase") === "1";
  const qc = useQueryClient();
  const { data: catalog, error: catalogError } = useCatalog();

  const [srcPick, setSrcPick] = useState<Pick>(DEFAULT_SRC);
  const [dstPick, setDstPick] = useState<Pick>(DEFAULT_DST);
  const [amountStr, setAmountStr] = useState("");
  const [debounced, setDebounced] = useState("");
  const [slippage, setSlippage] = useState(100);
  const [dstOverride, setDstOverride] = useState<string | null>(null);
  const [picker, setPicker] = useState<null | "src" | "dst">(null);
  const [walletFocus, setWalletFocus] = useState<string | null>(null);
  const [run, setRun] = useState<null | { state: SwapState; error?: string; done?: boolean; points?: number | null; pointsNote?: string }>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(amountStr), 450);
    return () => clearTimeout(t);
  }, [amountStr]);

  useEffect(() => {
    if (!showcase) resumePendingSubmits().catch(() => {});
  }, [showcase]);

  const find = (p: Pick) =>
    catalog?.tokens.find((t) => t.chainKey === p.chainKey && t.address.toLowerCase() === p.address.toLowerCase());
  const src = find(srcPick) ?? catalog?.tokens.find((t) => t.chainKey === srcPick.chainKey);
  const dst = find(dstPick) ?? catalog?.tokens.find((t) => t.chainKey === dstPick.chainKey && t.stock);
  const srcChain = catalog?.chains.find((c) => c.key === src?.chainKey);
  const dstChain = catalog?.chains.find((c) => c.key === dst?.chainKey);
  const srcFamily = (srcChain?.type ?? "EVM") as ChainType;
  const dstFamily = (dstChain?.type ?? "EVM") as ChainType;

  const srcAccount = useXAccount({ xChainType: srcFamily });
  const dstAccount = useXAccount({ xChainType: dstFamily });
  const provider = useWalletProvider({ xChainType: srcFamily });
  const service = useXService({ xChainType: srcFamily });

  const dstAddress = (dstOverride ?? dstAccount.address ?? "").trim();
  const amount = src ? parseUnits(amountStr, src.decimals) : 0n;
  const debouncedAmount = src ? parseUnits(debounced, src.decimals) : 0n;

  const balance = useQuery({
    queryKey: ["bal", src?.chainKey, src?.address, srcAccount.address],
    enabled: !!src && !!srcAccount.address && !!service && !showcase,
    refetchInterval: 20_000,
    queryFn: async () => {
      const xToken = { ...src!, chainKey: src!.chainKey, hubAsset: "0x0", vault: "0x0" } as unknown as XToken;
      return service!.getBalance(srcAccount.address, xToken);
    },
  });

  const quote = useQuery({
    queryKey: ["quote", src?.chainKey, src?.address, dst?.chainKey, dst?.address, debouncedAmount.toString(), slippage],
    enabled: !!src && !!dst && debouncedAmount > 0n && !(src.chainKey === dst.chainKey && src.address === dst.address),
    refetchInterval: 25_000,
    retry: 0,
    queryFn: ({ signal }) => getQuote(src!, dst!, debouncedAmount, slippage, signal),
  });

  const fee = feeOf(amount);
  const inUsd = src?.usd != null ? Number(formatUnits(amount, src.decimals, 8).replace(/,/g, "")) * src.usd : null;
  const feeUsd = inUsd != null ? (inUsd * FEE_BPS) / 10_000 : null;
  const stale = amountStr !== debounced;

  const sourceUnsupported = srcChain && !SOURCE_FAMILIES.has(srcChain.type);
  const insufficient = balance.data != null && amount > balance.data;

  let cta: { label: string; action?: () => void; disabled?: boolean; kind: "stamp" | "ink" | "muted" } = {
    label: "Choose an amount",
    disabled: true,
    kind: "muted",
  };
  if (!catalog) cta = { label: catalogError ? "Token list unavailable" : "Loading networks…", disabled: true, kind: "muted" };
  else if (sourceUnsupported)
    cta = { label: `Swapping from ${srcChain!.name} is not open here yet`, disabled: true, kind: "muted" };
  else if (!showcase && !srcAccount.address)
    cta = { label: srcFamily === "EVM" ? "Connect an EVM wallet" : `Connect a ${FAMILY_LABEL[srcFamily] ?? srcFamily} wallet`, action: () => setWalletFocus(srcFamily), kind: "ink" };
  else if (amount <= 0n) cta = { label: "Enter an amount", disabled: true, kind: "muted" };
  else if (insufficient) cta = { label: `Not enough ${src?.symbol}`, disabled: true, kind: "muted" };
  else if (!showcase && !dstAddress)
    cta = { label: `Add a ${dstChain?.name ?? ""} address to receive`, action: () => setWalletFocus(dstFamily), kind: "ink" };
  else if (stale || quote.isFetching && !quote.data) cta = { label: "Getting a quote…", disabled: true, kind: "muted" };
  else if (quote.error) cta = { label: "No route right now", disabled: true, kind: "muted" };
  else if (quote.data) cta = { label: `Swap and cast ${FEE_BPS / 100}%`, action: () => start(), kind: "stamp" };

  async function logAndConfirm(srcTxHash: string) {
    const q = quote.data!;
    let id: string | null = null;
    try {
      const r = await fetch("/api/swap-events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wallet: srcAccount.address,
          srcChain: src!.chainKey,
          dstChain: dst!.chainKey,
          srcToken: src!.address,
          dstToken: dst!.address,
          srcSymbol: src!.symbol,
          dstSymbol: dst!.symbol,
          srcAmountRaw: q.inputAmount.toString(),
          srcDecimals: src!.decimals,
          dstQuotedRaw: q.quotedOutput.toString(),
          dstDecimals: dst!.decimals,
          txHash: srcTxHash,
        }),
      });
      const j = await r.json();
      id = j.id ?? null;
      if (!id) {
        setRun((s) => (s ? { ...s, pointsNote: "The points ledger is offline. Your swap is unaffected." } : s));
        return;
      }
    } catch {
      return;
    }
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, i < 5 ? 4000 : 8000));
      try {
        const r = await fetch("/api/swap-events/confirm", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id }),
        });
        const j = await r.json();
        if (j.status === "confirmed") {
          setRun((s) => (s ? { ...s, points: j.pointsAwarded ?? 0 } : s));
          qc.invalidateQueries({ queryKey: ["ledger"] });
          return;
        }
        if (j.status === "failed") {
          setRun((s) => (s ? { ...s, pointsNote: `No points for this one: ${j.reason ?? "not verified"}.` } : s));
          return;
        }
      } catch {
        /* keep trying */
      }
    }
  }

  async function start() {
    if (!src || !dst || !quote.data) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setRun({ state: { phase: "checking" } });

    if (showcase) {
      const fake = (n: number) => "0x" + Array.from({ length: 64 }, (_, i) => ((i * 7 + n) % 16).toString(16)).join("");
      const seq: Phase[] = ["checking", "building", "signing", "submitting", "relaying", "filling", "solved"];
      for (const ph of seq) {
        if (ac.signal.aborted) return;
        await new Promise((r) => setTimeout(r, ph === "signing" ? 1300 : 900));
        setRun((s) => ({
          state: {
            ...(s?.state ?? {}),
            phase: ph,
            ...(ph === "submitting" ? { srcTxHash: fake(1) } : {}),
            ...(ph === "filling" ? { hubTxHash: fake(3) } : {}),
          },
        }));
      }
      setRun((s) => (s ? { ...s, done: true, points: inUsd != null ? Math.round(inUsd) : 0, pointsNote: "Demo mode. Nothing was signed or sent." } : s));
      return;
    }

    const res = await executeSwap({
      family: srcFamily,
      src,
      dst,
      quote: quote.data,
      srcAddress: srcAccount.address!,
      dstAddress,
      walletProvider: provider,
      evmChainId: srcChain?.evmChainId ?? null,
      signal: ac.signal,
      onProgress: (state) => setRun((s) => ({ ...(s ?? {}), state })),
      onSubmitted: (h) => void logAndConfirm(h),
    });
    setRun((s) => ({ ...(s ?? { state: res.state }), state: res.state, error: res.ok ? undefined : res.error, done: res.ok }));
    if (res.ok) {
      balance.refetch();
      qc.invalidateQueries({ queryKey: ["pot"] });
    }
  }

  function flip() {
    setSrcPick(dstPick);
    setDstPick(srcPick);
    setDstOverride(null);
    setAmountStr("");
  }

  const serial = useMemo(() => serialOf(`${src?.symbol}${dst?.symbol}${debounced}`), [src?.symbol, dst?.symbol, debounced]);
  const activeIdx = run ? PHASES.findIndex((p) => p.key === run.state.phase) : -1;

  return (
    <section className="ballot" aria-label="Swap">
      <div className="ballot__head">
        <h2 className="h3">Swap ballot</h2>
        <span className="ballot__serial">{showcase ? "DEMO · " : ""}{serial}</span>
      </div>

      {!run && (
        <div className="ballot__body" style={{ display: "grid", gap: 0 }}>
          <div className="field">
            <div className="field__label">
              <span>You send</span>
              {srcAccount.address && balance.data != null && src && (
                <button className="linkbtn mono" style={{ fontSize: "0.78rem" }} onClick={() => setAmountStr(formatUnits(balance.data!, src.decimals, src.decimals).replace(/,/g, ""))}>
                  Balance {formatUnits(balance.data, src.decimals)} · Max
                </button>
              )}
            </div>
            <div className="field__main">
              <input
                className="amount"
                inputMode="decimal"
                placeholder="0.00"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value.replace(",", ".").replace(/[^0-9.]/g, ""))}
                aria-label="Amount to send"
              />
              <TokenButton t={src} net={srcChain?.name} onClick={() => setPicker("src")} />
            </div>
            <div className="field__label" style={{ padding: "0 14px 10px" }}>
              <span className="num">{inUsd != null && amount > 0n ? `≈ ${usd(inUsd, { cents: true })}` : " "}</span>
            </div>
          </div>

          <button className="flip" onClick={flip} aria-label="Swap direction">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 2v11M2 10l3 3 3-3M11 14V3M8 6l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          </button>

          <div className="field">
            <div className="field__label">
              <span>You receive, at least</span>
            </div>
            <div className="field__main">
              <output className="amount" aria-live="polite" style={{ opacity: stale || quote.isFetching ? 0.45 : 1 }}>
                {quote.data && dst ? formatUnits(quote.data.minOutput, dst.decimals) : "0.00"}
              </output>
              <TokenButton t={dst} net={dstChain?.name} onClick={() => setPicker("dst")} />
            </div>
            <div className="field__label" style={{ padding: "0 14px 4px" }}>
              <span>Send to</span>
              {dstOverride != null && dstAccount.address && (
                <button className="linkbtn" style={{ fontSize: "0.78rem" }} onClick={() => setDstOverride(null)}>Use my connected wallet</button>
              )}
            </div>
            <input
              className="addr"
              placeholder={`${dstChain?.name ?? "Destination"} address`}
              value={dstAddress}
              onChange={(e) => setDstOverride(e.target.value)}
              aria-label="Destination address"
              spellCheck={false}
            />
          </div>

          {quote.error && !stale && (
            <p className="note" role="alert" style={{ marginTop: 12 }}>{humanQuoteError(quote.error)}</p>
          )}
          {sourceUnsupported && srcChain?.type === "BITCOIN" && (
            <p className="note note--info" style={{ marginTop: 12 }}>
              Swapping out of Bitcoin needs a Bound trading wallet, which this app does not set up yet. You can still swap into BTC.
            </p>
          )}
        </div>
      )}

      {run && <Progress run={run} activeIdx={activeIdx} srcChainKey={src?.chainKey ?? ""} showcase={showcase} onReset={() => { setRun(null); setAmountStr(""); }} />}

      <div className="counterfoil">
        <dl style={{ margin: 0 }}>
          <div className="row">
            <dt>To the charity box ({FEE_BPS / 100}%)</dt>
            <dd className="num" style={{ color: amount > 0n ? "var(--stamp)" : undefined }}>
              {src && amount > 0n ? `${formatUnits(fee, src.decimals)} ${src.symbol}` : "–"}
              {feeUsd != null && amount > 0n ? <span className="muted"> · {usd(feeUsd, { cents: true })}</span> : null}
            </dd>
          </div>
          <div className="row">
            <dt>Quoted output</dt>
            <dd className="num">{quote.data && dst ? `${formatUnits(quote.data.quotedOutput, dst.decimals)} ${dst.symbol}` : "–"}</dd>
          </div>
          <div className="row">
            <dt>Slippage guard</dt>
            <dd>
              <span className="chips" style={{ justifyContent: "flex-end" }}>
                {SLIPPAGES.map((s) => (
                  <button key={s} className="chip num" aria-pressed={slippage === s} onClick={() => setSlippage(s)} disabled={!!run}>
                    {s / 100}%
                  </button>
                ))}
              </span>
            </dd>
          </div>
          <div className="row">
            <dt>Points if confirmed</dt>
            <dd className="num">{inUsd != null && amount > 0n ? `≈ ${Math.round(inUsd).toLocaleString("en-US")}` : "–"}</dd>
          </div>
        </dl>
        {!run && (
          <button
            className={`btn btn--block btn--${cta.kind}`}
            style={{ marginTop: 14 }}
            onClick={cta.action}
            disabled={cta.disabled}
          >
            {cta.label}
          </button>
        )}
        {showcase && !run && (
          <p className="muted" style={{ fontSize: "0.82rem", margin: "10px 0 0" }}>
            Demo mode: live quotes, simulated signing. Nothing leaves a wallet.
          </p>
        )}
      </div>

      <TokenPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        catalog={catalog}
        chainKey={picker === "src" ? (src?.chainKey ?? null) : (dst?.chainKey ?? null)}
        title={picker === "src" ? "Send from" : "Receive"}
        onPick={(t) => {
          const p = { chainKey: t.chainKey, address: t.address };
          if (picker === "src") setSrcPick(p);
          else {
            setDstPick(p);
            setDstOverride(null);
          }
          setPicker(null);
        }}
      />
      <WalletDialog open={walletFocus !== null} focus={walletFocus} onClose={() => setWalletFocus(null)} />
    </section>
  );
}

function TokenButton({ t, net, onClick }: { t: CatalogToken | undefined; net: string | undefined; onClick: () => void }) {
  return (
    <button className="picker" onClick={onClick} aria-label={t ? `${t.symbol} on ${net}, change token` : "Choose token"}>
      {t ? <TokenGlyph t={t} /> : <span className="glyph skeleton" />}
      <span style={{ minWidth: 0 }}>
        <span className="picker__sym">{t?.symbol ?? "Choose"}</span>
        <span className="picker__net">{net ?? "network"}</span>
      </span>
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
    </button>
  );
}

function Progress({
  run,
  activeIdx,
  srcChainKey,
  showcase,
  onReset,
}: {
  run: { state: SwapState; error?: string; done?: boolean; points?: number | null; pointsNote?: string };
  activeIdx: number;
  srcChainKey: string;
  showcase: boolean;
  onReset: () => void;
}) {
  const { state } = run;
  const skipped = (k: Phase) => k === "approving" && !state.approvalTxHash && activeIdx > 1;
  const srcLink = state.srcTxHash && !showcase ? txUrl(srcChainKey, state.srcTxHash) : null;
  const hubLink = state.hubTxHash && !showcase ? txUrl("sonic", state.hubTxHash) : null;
  return (
    <div className="ballot__body" aria-live="polite">
      <ol className="steps">
        {PHASES.filter((p) => !skipped(p.key)).map((p) => {
          const idx = PHASES.findIndex((x) => x.key === p.key);
          const st = run.done || idx < activeIdx ? "done" : idx === activeIdx && !run.error ? "active" : "todo";
          return (
            <li key={p.key} className="step" data-state={st}>
              <span className="step__box">
                {st === "done" && (
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="var(--stamp)" strokeWidth="2.2" /></svg>
                )}
              </span>
              <span>{p.label}</span>
              <span className="num muted" style={{ fontSize: "0.78rem" }}>
                {p.key === "signing" && state.srcTxHash ? short(state.srcTxHash, 6, 4) : ""}
                {p.key === "relaying" && state.hubTxHash ? short(state.hubTxHash, 6, 4) : ""}
              </span>
            </li>
          );
        })}
      </ol>
      {run.error && (
        <p className="note" role="alert" style={{ marginTop: 12 }}>
          {run.error}
        </p>
      )}
      {run.done && (
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 16, flexWrap: "wrap" }}>
          <span className="stampmark">COUNTED</span>
          <span style={{ fontSize: "0.92rem" }}>
            {run.points != null ? (
              <>
                <strong className="num">{run.points.toLocaleString("en-US")}</strong> points credited.
              </>
            ) : (
              run.pointsNote ? null : "Confirming your points with SODAX…"
            )}
            {run.pointsNote ? <span className="muted"> {run.pointsNote}</span> : null}
          </span>
        </div>
      )}
      <div style={{ display: "flex", gap: 16, marginTop: 14, flexWrap: "wrap", fontSize: "0.86rem" }}>
        {srcLink && <a href={srcLink} target="_blank" rel="noreferrer">Source transaction</a>}
        {hubLink && <a href={hubLink} target="_blank" rel="noreferrer">Hub transaction</a>}
        {(run.done || run.error) && (
          <button className="linkbtn" onClick={onReset}>New swap</button>
        )}
      </div>
    </div>
  );
}
