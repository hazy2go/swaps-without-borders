/**
 * The swap, over the SODAX HTTP API. Browser side.
 *
 * No `@sodax/sdk`. The browser calls the same-origin proxy (/api/sodax/*),
 * which adds the API key and writes the charity partner fee into every intent:
 *
 *   1. POST /quote             exact_input; the proxy adds the 0.1% fee, quote is net of it
 *   2. POST /allowance/check   source allowance + both recipients can receive
 *      POST /approve           { tx, resetTx? } when the allowance is short
 *   3. POST /intents           { tx, intent, relayData }: tx is unsigned
 *   4. the wallet signs and broadcasts tx on the source network
 *   5. POST /submit-tx         hand it to SODAX, which relays and notifies solvers
 *   6. GET  /submit-tx/status  poll until solved | failed | abandonedAt set
 *
 * Step 4 is the only one that touches a wallet library: the providers from
 * @sodax/wallet-sdk-react sign the raw transaction exactly as the API built it.
 */

import { feeOf } from "./charity";
import type { ChainFamily } from "./catalog-types";

// ---------------------------------------------------------------------------
// Transport
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(apiMessage(body) ?? `SODAX API error ${status}`);
    this.name = "ApiError";
  }
}

function apiMessage(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return typeof body === "string" ? body.slice(0, 200) : undefined;
  const o = body as Record<string, unknown>;
  const m = o.message ?? o.error;
  if (Array.isArray(m)) return m.join("; ");
  return typeof m === "string" ? m : undefined;
}

async function api<T>(
  path: string,
  init?: { method?: "GET" | "POST"; body?: unknown; search?: Record<string, string>; signal?: AbortSignal },
): Promise<T> {
  const qs = init?.search ? `?${new URLSearchParams(init.search)}` : "";
  const res = await fetch(`/api/sodax/${path}${qs}`, {
    method: init?.method ?? "GET",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    signal: init?.signal,
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* text */
  }
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

async function apiRetry<T>(path: string, init: Parameters<typeof api>[1], attempts = 5): Promise<T> {
  let delay = 1_000;
  for (let i = 0; ; i++) {
    try {
      return await api<T>(path, init);
    } catch (e) {
      const retryable = e instanceof ApiError ? e.status === 429 || e.status >= 500 : true;
      if (!retryable || i >= attempts - 1) throw e;
      await sleep(delay);
      delay = Math.min(delay * 2, 8_000);
    }
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// Quote
// ---------------------------------------------------------------------------

export type SwapToken = { chainKey: string; address: string; symbol: string; decimals: number };

export type Quote = {
  inputAmount: bigint;
  fee: bigint;
  quotedOutput: bigint;
  minOutput: bigint;
  slippageBps: number;
  fetchedAt: number;
};

/**
 * Quote on the full input. The proxy adds the charity partnerFee to /quote, and
 * the API deducts it, so quotedAmount already comes back net of the 0.1% fee.
 * `fee` is only for display.
 */
export async function getQuote(
  src: SwapToken,
  dst: SwapToken,
  inputAmount: bigint,
  slippageBps: number,
  signal?: AbortSignal,
): Promise<Quote> {
  const fee = feeOf(inputAmount);
  if (inputAmount - fee <= 0n) throw new Error("Amount too small.");
  const res = await api<{ quotedAmount: string }>("quote", {
    method: "POST",
    signal,
    body: {
      tokenSrc: src.address,
      tokenSrcChainKey: src.chainKey,
      tokenDst: dst.address,
      tokenDstChainKey: dst.chainKey,
      amount: inputAmount.toString(),
      quoteType: "exact_input",
    },
  });
  const quotedOutput = BigInt(res.quotedAmount);
  if (quotedOutput <= 0n) throw new Error("No solver liquidity for this pair right now.");
  const minOutput = (quotedOutput * BigInt(10_000 - slippageBps)) / 10_000n;
  return { inputAmount, fee, quotedOutput, minOutput, slippageBps, fetchedAt: Date.now() };
}

export function humanQuoteError(e: unknown): string {
  const msg = e instanceof Error ? e.message : "";
  if (/liquidity/i.test(msg)) return "No solver liquidity for this pair right now.";
  if (/amount/i.test(msg) && /small|minimum|low/i.test(msg)) return "Amount is below the minimum for this route.";
  if (/not supported|not found|unsupported/i.test(msg)) return "This pair is not routable right now.";
  if (e instanceof ApiError && e.status === 429) return "Too many quotes. Give it a few seconds.";
  return msg ? `Quote unavailable: ${msg}` : "Quote unavailable.";
}

// ---------------------------------------------------------------------------
// Execution
// ---------------------------------------------------------------------------

export type Phase =
  | "checking"
  | "trustline"
  | "approving"
  | "building"
  | "signing"
  | "submitting"
  | "relaying"
  | "filling"
  | "solved";

export type ApiIntent = Record<string, unknown>;

export type SwapState = {
  phase: Phase;
  approvalTxHash?: string;
  srcTxHash?: string;
  hubTxHash?: string;
  fillTxHash?: string;
  intent?: ApiIntent;
};

export type SwapResult = { ok: true; state: SwapState } | { ok: false; state: SwapState; error: string };

type BuiltTx = Record<string, unknown>;
type CreatedIntent = { tx: BuiltTx; intent: ApiIntent; relayData: { address: string; payload: string } };

const NATIVE_EVM = new Set(["0x0000000000000000000000000000000000000000", "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"]);

/** Families the API can build a source transaction for and the wallet kit can sign. */
export const SOURCE_FAMILIES: ReadonlySet<string> = new Set([
  "EVM",
  "SOLANA",
  "SUI",
  "STELLAR",
  "ICON",
  "INJECTIVE",
  "NEAR",
  "STACKS",
  "XRP",
]);

const SOLVE_TIMEOUT_MS = 10 * 60_000;
const STATUS_POLL_MS = 3_000;

export async function executeSwap(args: {
  family: ChainFamily;
  src: SwapToken;
  dst: SwapToken;
  quote: Quote;
  srcAddress: string;
  dstAddress: string;
  walletProvider: unknown;
  evmChainId: number | null;
  onProgress: (s: SwapState) => void;
  onSubmitted?: (srcTxHash: string) => void;
  signal?: AbortSignal;
}): Promise<SwapResult> {
  const { family, src, dst, quote, srcAddress, dstAddress, walletProvider: provider } = args;
  const state: SwapState = { phase: "checking" };
  const emit = (next: Partial<SwapState>) => {
    Object.assign(state, next);
    args.onProgress({ ...state });
  };
  const fail = (error: string): SwapResult => ({ ok: false, state: { ...state }, error });

  if (!provider) return fail("Connect a wallet on the source network first.");
  if (!SOURCE_FAMILIES.has(family)) return fail(`Swapping from ${family} is not available here yet.`);

  if (family === "EVM" && args.evmChainId) {
    const p = provider as { getChainId?: () => Promise<number>; switchChain?: (id: number) => Promise<void> };
    try {
      if (p.getChainId && p.switchChain && (await p.getChainId()) !== args.evmChainId) await p.switchChain(args.evmChainId);
    } catch {
      return fail("Switch your wallet to the source network, then try again.");
    }
  }

  let deadline: string;
  try {
    deadline = (await api<{ deadline: string }>("deadline", { search: { offsetSeconds: "900" } })).deadline;
  } catch (e) {
    return fail(`Could not reach SODAX (${errText(e)}).`);
  }

  const params: Record<string, unknown> = {
    srcChainKey: src.chainKey,
    dstChainKey: dst.chainKey,
    inputToken: src.address,
    outputToken: dst.address,
    inputAmount: quote.inputAmount.toString(),
    minOutputAmount: quote.minOutput.toString(),
    deadline,
    allowPartialFill: false,
    srcAddress,
    dstAddress,
  };
  if (family === "STACKS") {
    const p = provider as { getPublicKey?: () => Promise<string> };
    try {
      params.srcPublicKey = await p.getPublicKey?.();
    } catch {
      return fail("Your Stacks wallet did not share its public key.");
    }
  }

  // 1. Allowance, approval, and whether both ends can receive.
  try {
    const check = await api<{ valid: boolean; reason?: string; field?: string; message?: string }>("allowance/check", {
      method: "POST",
      body: params,
    });
    if (!check.valid) {
      if (check.reason !== "allowance-insufficient") {
        const where = check.field === "dstAddress" ? "The receiving address" : "Your wallet";
        if (/trustline/i.test(check.reason ?? "")) {
          return fail(`${where} needs a trustline for this token first. Open it from the receiving wallet, then retry.`);
        }
        return fail(check.message ?? `${where} cannot receive this token yet (${check.reason ?? "unknown reason"}).`);
      }
      const isNative = family === "EVM" && NATIVE_EVM.has(src.address.toLowerCase());
      if (!isNative) {
        emit({ phase: "approving" });
        const approval = await api<{ tx: BuiltTx; resetTx?: BuiltTx }>("approve", { method: "POST", body: params });
        if (approval.resetTx) await signAndBroadcast(family, provider, approval.resetTx);
        emit({ approvalTxHash: await signAndBroadcast(family, provider, approval.tx) });
      }
    }
  } catch (e) {
    return fail(walletOrApiError(e, "Approval failed."));
  }

  // 2. Build the intent. The proxy adds the charity partner fee.
  emit({ phase: "building" });
  let created: CreatedIntent;
  try {
    created = await api<CreatedIntent>("intents", { method: "POST", body: params });
  } catch (e) {
    return fail(`Could not build the swap (${errText(e)}).`);
  }
  emit({ intent: created.intent });

  // 3. Sign and broadcast on the source network.
  emit({ phase: "signing" });
  let srcTxHash: string;
  try {
    srcTxHash = await signAndBroadcast(family, provider, created.tx);
  } catch (e) {
    return fail(walletOrApiError(e, "The transaction was not sent."));
  }
  emit({ srcTxHash });

  const submit = {
    txHash: srcTxHash,
    srcChainKey: src.chainKey,
    walletAddress: srcAddress,
    intent: created.intent,
    relayData: created.relayData.payload,
  };
  rememberPending(submit);

  // 4. Hand it to SODAX. Idempotent on (txHash, srcChainKey).
  emit({ phase: "submitting" });
  try {
    await apiRetry("submit-tx", { method: "POST", body: submit });
  } catch (e) {
    return fail(
      `Sent, but SODAX did not take the handoff (${errText(e)}). Your funds are safe: reload this page to retry.`,
    );
  }
  args.onSubmitted?.(srcTxHash);

  // 5. Watch it.
  emit({ phase: "relaying" });
  const until = Date.now() + SOLVE_TIMEOUT_MS;
  while (Date.now() < until) {
    if (args.signal?.aborted) return fail("Stopped watching. The swap keeps going without this page.");
    try {
      const st = await trackSwap(srcTxHash, src.chainKey);
      if (st.hubTxHash && st.hubTxHash !== state.hubTxHash) emit({ hubTxHash: st.hubTxHash });
      if ((st.status === "posting_execution" || st.status === "posted_execution") && state.phase !== "filling") {
        emit({ phase: "filling" });
      }
      if (st.status === "solved") {
        forgetPending(srcTxHash);
        emit({ phase: "solved", fillTxHash: st.fillTxHash });
        return { ok: true, state: { ...state } };
      }
      if (st.status === "failed") {
        return fail(st.userMessage ?? "Solvers could not fill this swap. Cancel the intent to get your funds back.");
      }
      if (st.abandonedAt) {
        forgetPending(srcTxHash);
        return fail(
          st.userMessage ??
            "SODAX stopped processing this swap and flagged it for manual review. It was not filled; cancel the intent to get your funds back.",
        );
      }
    } catch {
      /* a polling blip is not a failed swap */
    }
    await sleep(STATUS_POLL_MS);
  }
  return fail("This is taking longer than usual. The swap keeps going; check the ledger in a few minutes.");
}

export async function trackSwap(txHash: string, srcChainKey: string) {
  const raw = await api<{ data?: Record<string, unknown> } & Record<string, unknown>>("submit-tx/status", {
    search: { txHash, srcChainKey },
  });
  const row = (raw.data ?? raw) as {
    status: string;
    userMessage?: string;
    abandonedAt?: string;
    result?: { dstIntentTxHash?: string; fillTxHash?: string };
  };
  return {
    status: row.status,
    hubTxHash: row.result?.dstIntentTxHash,
    fillTxHash: row.result?.fillTxHash,
    userMessage: row.userMessage,
    abandonedAt: row.abandonedAt,
  };
}

/** Builds the cancel transaction for an open intent and has the creator sign it. */
export async function cancelIntent(family: ChainFamily, provider: unknown, srcChainKey: string, intent: ApiIntent) {
  const { tx } = await api<{ tx: BuiltTx }>("intents/cancel", { method: "POST", body: { srcChainKey, intent } });
  return signAndBroadcast(family, provider, tx);
}

// ---------------------------------------------------------------------------
// Signing: the one place a wallet library is used
// ---------------------------------------------------------------------------

type Fn<A extends unknown[] = unknown[], R = unknown> = (...a: A) => Promise<R>;

/**
 * Signs and broadcasts an unsigned transaction exactly as the API built it,
 * waits for it where the provider can, and returns the hash in the source
 * network's own format (what /submit-tx expects).
 */
export async function signAndBroadcast(family: string, provider: unknown, tx: BuiltTx): Promise<string> {
  const p = provider as Record<string, Fn | undefined>;
  switch (family) {
    case "EVM": {
      const hash = (await p.sendTransaction!({
        from: String(tx.from),
        to: String(tx.to),
        value: BigInt(String(tx.value ?? "0")),
        data: String(tx.data ?? "0x"),
      })) as string;
      const receipt = (await p.waitForTransactionReceipt!(hash)) as { status?: string } | undefined;
      if (receipt?.status && receipt.status !== "success") throw new Error(`Transaction ${hash} reverted.`);
      return hash;
    }
    case "SOLANA": {
      const sig = (await p.signAndSendTransaction!({
        from: String(tx.from),
        to: String(tx.to),
        value: BigInt(String(tx.value ?? "0")),
        data: String(tx.data),
      })) as string;
      const res = (await p.waitForConfirmation!(sig, "confirmed")) as { value?: { err?: unknown } } | undefined;
      if (res?.value?.err) throw new Error("The transaction failed on Solana.");
      return sig;
    }
    case "SUI": {
      const json = typeof tx.data === "string" ? tx.data : JSON.stringify(tx.data);
      return (await p.signAndExecuteTxn!({ toJSON: async () => json })) as string;
    }
    case "STELLAR": {
      const hash = (await p.signAndSendTransaction!({
        from: String(tx.from),
        to: String(tx.to),
        value: BigInt(String(tx.value ?? "0")),
        data: String(tx.data),
      })) as string;
      if (p.waitForTransactionReceipt) await p.waitForTransactionReceipt(hash);
      return hash;
    }
    case "ICON": {
      const hash = (await p.sendTransaction!(tx)) as string;
      if (p.waitForTransactionReceipt) await p.waitForTransactionReceipt(hash);
      return hash;
    }
    case "INJECTIVE":
      return (await p.signAndSendTransaction!(tx)) as string;
    case "NEAR":
      return (await p.signAndSubmitTxn!(tx)) as string;
    case "STACKS":
      return (await p.signAndSendTransaction!(tx)) as string;
    case "XRP": {
      // The API returns the Payment under `transaction`. GemWallet signs and
      // submits in one step and hands back the hash.
      const payment = (tx.transaction ?? tx) as Record<string, unknown>;
      const signed = (await p.signTransaction!(payment)) as { tx_blob?: string; hash?: string };
      let hash = signed.hash ?? "";
      if (signed.tx_blob && p.sendTransaction) hash = (await p.sendTransaction(signed)) as string;
      if (!hash) throw new Error("The XRP wallet returned no transaction hash.");
      if (p.waitForTransactionReceipt) await p.waitForTransactionReceipt(hash);
      return hash;
    }
    default:
      throw new Error(`Swapping from ${family} is not available here yet.`);
  }
}

function errText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function walletOrApiError(e: unknown, fallback: string): string {
  const m = errText(e);
  if (/reject|denied|cancel/i.test(m)) return "The wallet declined. Nothing was sent.";
  if (/insufficient|balance|funds/i.test(m)) return "Not enough balance to cover the amount plus network fees.";
  return m ? `${fallback} (${m.slice(0, 180)})` : fallback;
}

// ---------------------------------------------------------------------------
// Pending submits survive a reload
// ---------------------------------------------------------------------------

export type PendingSubmit = {
  txHash: string;
  srcChainKey: string;
  walletAddress: string;
  intent: ApiIntent;
  relayData: string;
};
const PENDING_KEY = "swb:pending-submits";

function rememberPending(p: PendingSubmit) {
  try {
    const all = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "{}") as Record<string, PendingSubmit>;
    all[p.txHash] = p;
    localStorage.setItem(PENDING_KEY, JSON.stringify(all));
  } catch {
    /* storage blocked: the swap still proceeds */
  }
}

function forgetPending(txHash: string) {
  try {
    const all = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "{}") as Record<string, PendingSubmit>;
    delete all[txHash];
    localStorage.setItem(PENDING_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

/** Re-sends any submit-tx a closed tab left behind. Idempotent upstream. */
export async function resumePendingSubmits(): Promise<number> {
  let all: Record<string, PendingSubmit> = {};
  try {
    all = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "{}");
  } catch {
    return 0;
  }
  let n = 0;
  for (const p of Object.values(all)) {
    try {
      await api("submit-tx", { method: "POST", body: p });
      const st = await trackSwap(p.txHash, p.srcChainKey);
      if (st.status === "solved" || st.status === "failed" || st.abandonedAt) forgetPending(p.txHash);
      n++;
    } catch {
      /* try again next visit */
    }
  }
  return n;
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------

export function parseUnits(amount: string, decimals: number): bigint {
  const clean = amount.trim();
  if (!/^\d*\.?\d*$/.test(clean) || clean === "" || clean === ".") return 0n;
  const [whole, frac = ""] = clean.split(".");
  const fracPadded = (frac + "0".repeat(decimals)).slice(0, decimals);
  return BigInt(whole || "0") * 10n ** BigInt(decimals) + BigInt(fracPadded || "0");
}

export function formatUnits(value: bigint, decimals: number, maxFrac = 6): string {
  const neg = value < 0n;
  const v = neg ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = v / base;
  let frac = (v % base).toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "");
  if (whole === 0n && frac === "" && v > 0n) frac = "0".repeat(maxFrac - 1) + "1";
  const w = whole.toLocaleString("en-US");
  return `${neg ? "-" : ""}${w}${frac ? `.${frac}` : ""}`;
}
