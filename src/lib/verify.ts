import "server-only";
import { CHARITY_WALLET, POINTS_PER_USD } from "./charity";
import { srcAddressMatches } from "./addresses";
import { getHubIndex, getHubPrices, getIntent, getSubmitTxStatus, type BeIntent } from "./sodaxApi";

export type Verdict =
  | {
      verdict: "confirmed";
      usd: number | null;
      points: number | null;
      intentHash: string | null;
      hubTxHash: string | null;
      feeRaw: string | null;
      inputSymbol: string | null;
    }
  | { verdict: "failed"; reason: string }
  | { verdict: "pending"; stage: string }
  | { verdict: "unknown" };

const MAX_USD = 10_000_000;

/**
 * Partner-fee data on a hub intent: `0x01` + uint256 fee amount + address
 * receiver (ABI words). Returns the fee when the receiver is the charity.
 */
export function charityFeeOf(data: string): bigint | null {
  const d = data.toLowerCase().replace(/^0x/, "");
  if (!d.startsWith("01") || d.length < 2 + 128) return null;
  const amount = BigInt(`0x${d.slice(2, 66)}`);
  const receiver = `0x${d.slice(66 + 24, 66 + 64)}`;
  return receiver === CHARITY_WALLET.toLowerCase() ? amount : null;
}

function filled(bi: BeIntent): boolean {
  return (bi.events ?? []).some((e) => e.eventType === "intent-filled");
}

async function priceIntent(bi: BeIntent) {
  const [hub, prices] = await Promise.all([getHubIndex(), getHubPrices()]);
  const asset = bi.intent.inputToken.toLowerCase();
  const meta = hub.byHub.get(asset);
  const price = prices.get(asset);
  if (!meta || price == null) return { usd: null, symbol: meta?.symbol ?? null };
  const raw = BigInt(bi.intent.inputAmount);
  const base = 10n ** BigInt(meta.decimals);
  const amount = Number(raw / base) + Number(raw % base) / Number(base);
  return { usd: Math.min(MAX_USD, amount * price), symbol: meta.symbol };
}

/**
 * The trust boundary for points. Nothing the browser says is believed:
 *   1. `GET /v1/swaps/submit-tx/status` must say `solved` for (txHash, srcChainKey).
 *   2. The hub intent (`GET /v1/be/intent/:hash`) must carry the charity partner fee.
 *   3. Its `srcAddress` must be the wallet claiming the points.
 *   4. USD value = the intent's own input amount, priced by the solver oracle.
 * Rows logged by the old SDK build (no submit-tx record) fall back to the
 * intent's on-chain `intent-filled` event.
 */
export async function verifySwap(row: {
  wallet: string;
  srcChain: string;
  txHash: string | null;
  dstTxHash: string | null;
  intentHash: string | null;
}): Promise<Verdict> {
  let intentHash = row.intentHash;
  let hubTxHash = row.dstTxHash;
  let viaSubmitTx = false;

  if (row.txHash) {
    const st = await getSubmitTxStatus(row.txHash, row.srcChain).catch(() => null);
    if (st) {
      viaSubmitTx = true;
      if (st.status === "failed") return { verdict: "failed", reason: st.userMessage ?? st.failureReason ?? "failed" };
      if (st.abandonedAt) return { verdict: "failed", reason: st.userMessage ?? st.failureReason ?? "abandoned" };
      if (st.status !== "solved") return { verdict: "pending", stage: st.status };
      intentHash = st.result?.intent_hash ?? intentHash;
      hubTxHash = st.result?.dstIntentTxHash ?? hubTxHash;
    }
  }

  const ok = (h: string | null) => !!h && /^0x[0-9a-fA-F]{64}$/.test(h);
  let bi: BeIntent | null = null;
  if (ok(intentHash)) bi = await getIntent({ intentHash: intentHash! }).catch(() => null);
  if (!bi && ok(hubTxHash)) bi = await getIntent({ hubTxHash: hubTxHash! }).catch(() => null);
  if (!bi) return viaSubmitTx ? { verdict: "pending", stage: "indexing" } : { verdict: "unknown" };

  if (!viaSubmitTx && !filled(bi)) return bi.open ? { verdict: "pending", stage: "open" } : { verdict: "unknown" };

  const fee = charityFeeOf(bi.intent.data);
  if (fee == null) return { verdict: "failed", reason: "intent carries no charity fee" };
  if (!srcAddressMatches(bi.intent.srcAddress, row.wallet)) {
    return { verdict: "failed", reason: "intent was created by a different wallet" };
  }

  const { usd, symbol } = await priceIntent(bi).catch(() => ({ usd: null, symbol: null }));
  return {
    verdict: "confirmed",
    usd,
    points: usd != null ? Math.max(0, Math.round(usd * POINTS_PER_USD)) : null,
    intentHash: bi.intentHash,
    hubTxHash: bi.txHash,
    feeRaw: fee.toString(),
    inputSymbol: symbol,
  };
}
