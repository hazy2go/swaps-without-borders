"use client";

import { useCatalog } from "@/lib/hooks";

/** Every stock token SODAX routes, grouped by the network it lives on. Read live from the API. */
export function StockBoard() {
  const { data, error } = useCatalog();
  if (error) return <p className="note">Could not load the token list from SODAX. Try again in a minute.</p>;
  const chains = data?.chains.filter((c) => c.stockCount > 0) ?? [];
  return (
    <div>
      <div className="stockboard">
        {!data &&
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="stockcol">
              <div className="skeleton" style={{ height: 90 }} />
            </div>
          ))}
        {chains.map((c) => {
          const list = data!.tokens.filter((t) => t.chainKey === c.key && t.stock);
          return (
            <div key={c.key} className="stockcol">
              <div className="stockcol__head">
                <span className="h3" style={{ fontSize: "1.02rem" }}>{c.name}</span>
                <span className="num muted" style={{ fontSize: "0.82rem" }}>{list.length} stocks</span>
              </div>
              <div className="tickers">
                {list.map((t) => (
                  <span key={t.address} className="ticker" title={t.name}>{t.symbol}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function NetworkCount() {
  const { data } = useCatalog();
  if (!data) return <span className="skeleton">00 networks</span>;
  const live = data.chains.filter((c) => c.tokenCount > 0).length;
  return (
    <span className="num">
      {live} networks · {data.tokens.length} tokens · {data.stockTickers.length} stock tickers
    </span>
  );
}
