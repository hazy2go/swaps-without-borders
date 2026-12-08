export function usd(n: number | null | undefined, opts: { cents?: boolean } = {}): string {
  if (n == null || !Number.isFinite(n)) return "–";
  const cents = opts.cents ?? n < 1000;
  // Sub-dollar amounts keep four places so a young pot reads honestly, not as $0.01.
  const frac = cents ? (Math.abs(n) > 0 && Math.abs(n) < 1 ? 4 : 2) : 0;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: frac,
    maximumFractionDigits: frac,
  });
}

export function short(addr: string, head = 6, tail = 4): string {
  if (!addr) return "";
  return addr.length <= head + tail + 1 ? addr : `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}

export function compact(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 4 : n < 1000 ? 2 : 0 });
}

export function ago(iso: string | null | undefined): string {
  if (!iso) return "";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Best-effort explorer link for a tx on a SODAX network. */
export function txUrl(chainKey: string, hash: string): string | null {
  const map: Record<string, string> = {
    sonic: "https://sonicscan.org/tx/",
    ethereum: "https://etherscan.io/tx/",
    "0xa4b1.arbitrum": "https://arbiscan.io/tx/",
    "0x2105.base": "https://basescan.org/tx/",
    "0xa.optimism": "https://optimistic.etherscan.io/tx/",
    "0x89.polygon": "https://polygonscan.com/tx/",
    "0x38.bsc": "https://bscscan.com/tx/",
    "0xa86a.avax": "https://snowtrace.io/tx/",
    hyper: "https://hyperevmscan.io/tx/",
    "0x2019.kaia": "https://kaiascan.io/tx/",
    lightlink: "https://phoenix.lightlink.io/tx/",
    redbelly: "https://redbelly.routescan.io/tx/",
    hedera: "https://hashscan.io/mainnet/transaction/",
    solana: "https://solscan.io/tx/",
    sui: "https://suivision.xyz/txblock/",
    stellar: "https://stellar.expert/explorer/public/tx/",
    "0x1.icon": "https://tracker.icon.community/transaction/",
    near: "https://nearblocks.io/txns/",
    "injective-1": "https://explorer.injective.network/transaction/",
    stacks: "https://explorer.hiro.so/txid/",
    xrp: "https://livenet.xrpl.org/transactions/",
    bitcoin: "https://mempool.space/tx/",
  };
  const base = map[chainKey];
  return base ? base + hash : null;
}
