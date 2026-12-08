import "server-only";
import { CHARITY_WALLET } from "./charity";
import { getHubIndex, getHubPrices, getPartnerSummary } from "./sodaxApi";
import type { Pot, PotRow } from "./catalog-types";

function toAmount(raw: string, decimals: number): number {
  const n = BigInt(raw);
  const base = 10n ** BigInt(decimals);
  return Number(n / base) + Number(n % base) / Number(base);
}

let cache: { at: number; data: Pot } | null = null;

/**
 * The pot, read live from SODAX: `GET /v1/be/partners/:wallet/summary` lists
 * every fee the charity wallet has earned, per hub asset, plus the volume
 * those swaps delivered. Each hub asset is named via the hub-asset config and
 * priced with the solver oracle.
 */
export async function getPot(): Promise<Pot> {
  if (cache && Date.now() - cache.at < 30_000) return cache.data;
  const [summary, hub, prices] = await Promise.all([
    getPartnerSummary(CHARITY_WALLET),
    getHubIndex(),
    getHubPrices(),
  ]);

  const rows: PotRow[] = Object.entries(summary.feeByInputToken ?? {}).map(([asset, raw]) => {
    const meta = hub.byHub.get(asset.toLowerCase());
    const decimals = meta?.decimals ?? 18;
    const amount = toAmount(raw, decimals);
    const price = prices.get(asset.toLowerCase());
    return {
      hubAsset: asset,
      symbol: meta?.symbol ?? `${asset.slice(0, 6)}…`,
      chainKey: meta?.chainKey ?? null,
      raw,
      decimals,
      amount,
      usd: price != null ? amount * price : null,
    };
  });
  rows.sort((a, b) => (b.usd ?? 0) - (a.usd ?? 0));

  let volumeUsd = 0;
  for (const [asset, raw] of Object.entries(summary.volumeByOutputToken ?? {})) {
    const meta = hub.byHub.get(asset.toLowerCase());
    const price = prices.get(asset.toLowerCase());
    if (meta && price != null) volumeUsd += toAmount(raw, meta.decimals) * price;
  }

  const data: Pot = {
    wallet: CHARITY_WALLET,
    totalUsd: rows.reduce((s, r) => s + (r.usd ?? 0), 0),
    rows,
    volumeUsd,
    updatedAt: new Date().toISOString(),
  };
  cache = { at: Date.now(), data };
  return data;
}
