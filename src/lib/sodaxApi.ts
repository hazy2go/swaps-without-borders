/**
 * The SODAX API over plain HTTP. Server-side only.
 *
 * Swaps go to https://api.sodax.com/v1/swaps/* with the partner key in
 * `x-api-key`. Read-only data (hub assets, partner summary, intents) comes
 * from https://api.sodax.com/v1/be/*, and prices from the solver oracle at
 * /v1/intent/oracle. The browser never talks to the swaps API directly: it
 * goes through the allowlisted proxy at /api/sodax/*.
 */

import "server-only";

const ROOT = process.env.SODAX_API_ROOT ?? "https://api.sodax.com/v1";
export const SWAPS_BASE = `${ROOT}/swaps`;
export const BE_BASE = `${ROOT}/be`;
export const ORACLE_URL = `${ROOT}/intent/oracle`;

export class SodaxApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(`SODAX API ${status}`);
    this.name = "SodaxApiError";
  }
}

function headers(): HeadersInit {
  const h: Record<string, string> = { "content-type": "application/json", accept: "application/json" };
  const key = process.env.SODAX_API_KEY;
  if (key) h["x-api-key"] = key;
  return h;
}

/** Raw call against the swaps API: returns status + parsed body, never throws on HTTP errors. */
export async function swapsFetch(
  path: string,
  init: { method: "GET" | "POST"; body?: unknown; search?: string; timeoutMs?: number },
): Promise<{ status: number; body: unknown }> {
  const res = await fetch(`${SWAPS_BASE}${path}${init.search ?? ""}`, {
    method: init.method,
    headers: headers(),
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(init.timeoutMs ?? 30_000),
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    /* leave as text */
  }
  return { status: res.status, body };
}

async function getJson<T>(url: string, revalidate: number): Promise<T> {
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    next: { revalidate },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new SodaxApiError(res.status, await res.text().catch(() => ""));
  return (await res.json()) as T;
}

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------

export type ApiToken = { symbol: string; name: string; decimals: number; address: string; chainKey: string };

let tokenCache: { at: number; data: Record<string, ApiToken[]> } | null = null;

/** `GET /swaps/tokens`: every network and token the API routes today, grouped by chain key. */
export async function getAllTokens(): Promise<Record<string, ApiToken[]>> {
  if (tokenCache && Date.now() - tokenCache.at < 10 * 60_000) return tokenCache.data;
  const { status, body } = await swapsFetch("/tokens", { method: "GET" });
  if (status !== 200) throw new SodaxApiError(status, body);
  const raw = body as Record<string, unknown>;
  const data = ("data" in raw ? raw.data : raw) as Record<string, ApiToken[]>;
  tokenCache = { at: Date.now(), data };
  return data;
}

// ---------------------------------------------------------------------------
// Hub assets and oracle prices
// ---------------------------------------------------------------------------

type HubEntry = { asset: string; decimal: number; vault: string; symbol: string; name: string };
export type HubAsset = { asset: string; decimals: number; symbol: string; name: string; chainKey: string; spokeToken: string };

/** `GET /be/config/hub/assets`, indexed both ways: hub asset → spoke token, and spoke token → hub asset. */
export async function getHubIndex(): Promise<{
  byHub: Map<string, HubAsset>;
  bySpoke: Map<string, HubAsset>;
}> {
  const raw = await getJson<Record<string, Record<string, HubEntry>>>(`${BE_BASE}/config/hub/assets`, 600);
  const byHub = new Map<string, HubAsset>();
  const bySpoke = new Map<string, HubAsset>();
  for (const [chainKey, tokens] of Object.entries(raw)) {
    for (const [spokeToken, e] of Object.entries(tokens)) {
      const row: HubAsset = { asset: e.asset, decimals: e.decimal, symbol: e.symbol, name: e.name, chainKey, spokeToken };
      if (!byHub.has(e.asset.toLowerCase())) byHub.set(e.asset.toLowerCase(), row);
      bySpoke.set(spokeKey(chainKey, spokeToken), row);
    }
  }
  return { byHub, bySpoke };
}

export function spokeKey(chainKey: string, token: string): string {
  // EVM-style hex addresses are case-insensitive; everything else is kept as is.
  return `${chainKey}|${/^0x[0-9a-fA-F]{40}$/.test(token) ? token.toLowerCase() : token}`;
}

type OracleRow = { address: string; chainId: string; symbol: string; priceUsd: number; decimals: number };

/** Solver oracle prices for hub (Sonic, chain id 146) assets, keyed by lowercased address. */
export async function getHubPrices(): Promise<Map<string, number>> {
  const rows = await getJson<OracleRow[]>(ORACLE_URL, 60);
  const out = new Map<string, number>();
  for (const r of rows) {
    if (r.chainId === "146" && Number.isFinite(r.priceUsd)) out.set(r.address.toLowerCase(), r.priceUsd);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Partner summary (the pot)
// ---------------------------------------------------------------------------

export type PartnerSummary = {
  receiver: string;
  feeByInputToken: Record<string, string>;
  volumeByOutputToken: Record<string, string>;
};

export async function getPartnerSummary(receiver: string): Promise<PartnerSummary> {
  return getJson<PartnerSummary>(`${BE_BASE}/partners/${receiver}/summary`, 30);
}

// ---------------------------------------------------------------------------
// Swap status and intents (points verification)
// ---------------------------------------------------------------------------

export type SubmitTxStatus = {
  txHash: string;
  srcChainKey: string;
  status: string;
  failureReason?: string;
  userMessage?: string;
  abandonedAt?: string;
  result?: { dstIntentTxHash?: string; intent_hash?: string; fillTxHash?: string; releaseTxHash?: string };
};

/** `GET /swaps/submit-tx/status`. The live response wraps the row in `{ success, data }`. */
export async function getSubmitTxStatus(txHash: string, srcChainKey: string): Promise<SubmitTxStatus | null> {
  const search = `?${new URLSearchParams({ txHash, srcChainKey })}`;
  const { status, body } = await swapsFetch("/submit-tx/status", { method: "GET", search, timeoutMs: 15_000 });
  if (status === 404) return null;
  if (status !== 200) throw new SodaxApiError(status, body);
  const o = body as { data?: SubmitTxStatus } & SubmitTxStatus;
  return o.data ?? o;
}

export type BeIntent = {
  intentHash: string;
  txHash: string;
  open: boolean;
  intent: {
    creator: string;
    inputToken: string;
    outputToken: string;
    inputAmount: string;
    minOutputAmount: string;
    srcChain: number;
    dstChain: number;
    srcAddress: string;
    dstAddress: string;
    data: string;
  };
  events?: { eventType: string; txHash: string; intentState?: { receivedOutput?: string; remainingInput?: string } }[];
};

/** `GET /be/intent/:intentHash` or `/be/intent/tx/:hubTxHash`. */
export async function getIntent(by: { intentHash?: string; hubTxHash?: string }): Promise<BeIntent | null> {
  const url = by.intentHash
    ? `${BE_BASE}/intent/${by.intentHash}`
    : by.hubTxHash
      ? `${BE_BASE}/intent/tx/${by.hubTxHash}`
      : null;
  if (!url) return null;
  const res = await fetch(url, { headers: { accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new SodaxApiError(res.status, await res.text().catch(() => ""));
  const text = await res.text();
  if (!text) return null;
  return JSON.parse(text) as BeIntent;
}
