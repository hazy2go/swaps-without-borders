import "server-only";
import { BE_BASE, getAllTokens, getHubIndex, getHubPrices, spokeKey } from "./sodaxApi";
import type { Catalog, CatalogChain, CatalogToken } from "./catalog-types";

type ChainCfg = { chain: { id: string; chainId: number | string; name: string; type: string } };

/**
 * Stocks are detected from the API's own data, never from a list in this repo:
 * Solana xStocks say "xStock" in their name, and Robinhood stock tokens are
 * labelled "• Robinhood Token" on the Sonic hub listing. Any token elsewhere
 * that carries one of those tickers is the same stock bridged to that network.
 */
function stockTickers(all: Record<string, { symbol: string; name: string }[]>): Set<string> {
  const s = new Set<string>();
  for (const list of Object.values(all)) {
    for (const t of list) if (/Robinhood Token/i.test(t.name)) s.add(t.symbol);
  }
  return s;
}

function isStock(t: { symbol: string; name: string }, tickers: Set<string>): boolean {
  return /xStock/i.test(t.name) || /Robinhood Token/i.test(t.name) || tickers.has(t.symbol);
}

function prettyStockName(name: string): string {
  return name.replace(/\s*•\s*Robinhood Token$/i, "");
}

let cache: { at: number; data: Catalog } | null = null;

export async function getCatalog(): Promise<Catalog> {
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.data;

  const [all, chainsRes, hub, prices] = await Promise.all([
    getAllTokens(),
    fetch(`${BE_BASE}/config/spoke/all-chains-configs`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(15_000) })
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, ChainCfg>>) : ({} as Record<string, ChainCfg>)))
      .catch(() => ({}) as Record<string, ChainCfg>),
    getHubIndex().catch(() => null),
    getHubPrices().catch(() => new Map<string, number>()),
  ]);

  const tickers = stockTickers(all);
  const tokens: CatalogToken[] = [];
  const chains: CatalogChain[] = [];

  const keys = new Set([...Object.keys(all), ...Object.keys(chainsRes)]);
  for (const key of keys) {
    const cfg = chainsRes[key]?.chain;
    const list = all[key] ?? [];
    let stocks = 0;
    for (const t of list) {
      const h = hub?.bySpoke.get(spokeKey(key, t.address));
      const usd = h ? (prices.get(h.asset.toLowerCase()) ?? null) : null;
      const stock = isStock(t, tickers);
      if (stock) stocks++;
      tokens.push({
        chainKey: key,
        symbol: t.symbol,
        name: stock ? prettyStockName(t.name) : t.name,
        decimals: t.decimals,
        address: t.address,
        stock,
        usd,
      });
    }
    chains.push({
      key,
      name: cfg?.name ?? key,
      type: (cfg?.type ?? "EVM").toUpperCase(),
      evmChainId: cfg?.type === "EVM" && typeof cfg.chainId === "number" ? cfg.chainId : null,
      tokenCount: list.length,
      stockCount: stocks,
    });
  }

  // Hub first, then the busiest networks, then alphabetical.
  chains.sort((a, b) =>
    a.key === "sonic" ? -1 : b.key === "sonic" ? 1 : b.tokenCount - a.tokenCount || a.name.localeCompare(b.name),
  );

  const data: Catalog = {
    chains,
    tokens,
    stockTickers: [...new Set(tokens.filter((t) => t.stock).map((t) => t.symbol))].sort(),
    updatedAt: new Date().toISOString(),
  };
  cache = { at: Date.now(), data };
  return data;
}
