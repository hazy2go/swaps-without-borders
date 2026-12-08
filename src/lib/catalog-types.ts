export type ChainFamily =
  | "EVM"
  | "SOLANA"
  | "SUI"
  | "STELLAR"
  | "ICON"
  | "INJECTIVE"
  | "NEAR"
  | "BITCOIN"
  | "STACKS"
  | "TRON"
  | "XRP"
  | "TON"
  | "ZCASH"
  | "CARDANO";

export type CatalogChain = {
  key: string;
  name: string;
  type: ChainFamily | string;
  evmChainId: number | null;
  tokenCount: number;
  stockCount: number;
};

export type CatalogToken = {
  chainKey: string;
  symbol: string;
  name: string;
  decimals: number;
  address: string;
  stock: boolean;
  /** Solver-oracle USD price of the token's hub asset, when the oracle carries it. */
  usd: number | null;
};

export type Catalog = {
  chains: CatalogChain[];
  tokens: CatalogToken[];
  stockTickers: string[];
  updatedAt: string;
};

export type PotRow = {
  hubAsset: string;
  symbol: string;
  chainKey: string | null;
  raw: string;
  decimals: number;
  amount: number;
  usd: number | null;
};

export type Pot = {
  wallet: string;
  totalUsd: number;
  rows: PotRow[];
  volumeUsd: number;
  updatedAt: string;
};
