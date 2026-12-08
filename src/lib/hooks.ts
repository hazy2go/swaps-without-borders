"use client";

import { useQuery } from "@tanstack/react-query";
import type { Catalog, Pot } from "./catalog-types";

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error((body as { message?: string; error?: string }).message ?? (body as { error?: string }).error ?? `HTTP ${r.status}`);
    (err as Error & { status?: number; code?: string }).status = r.status;
    (err as Error & { code?: string }).code = (body as { error?: string }).error;
    throw err;
  }
  return body as T;
}

export const isOffline = (e: unknown) => (e as { code?: string } | null)?.code === "ledger_offline";

export function useCatalog() {
  return useQuery({ queryKey: ["catalog"], queryFn: () => getJson<Catalog>("/api/catalog"), staleTime: 5 * 60_000 });
}

export function usePot() {
  return useQuery({ queryKey: ["pot"], queryFn: () => getJson<Pot>("/api/pot"), refetchInterval: 30_000 });
}

export type RoundCandidate = {
  id: string;
  name: string;
  blurb: string;
  website: string | null;
  tally: { voters: number; points: number };
};
export type CurrentRound = {
  round: null | {
    id: string;
    openedAt: string;
    thresholdUsd: number;
    candidates: RoundCandidate[];
    totals: { voters: number; points: number };
  };
};

export function useCurrentRound() {
  return useQuery({ queryKey: ["round"], queryFn: () => getJson<CurrentRound>("/api/rounds/current"), refetchInterval: 20_000, retry: 0 });
}

export type HistoryRound = {
  id: string;
  openedAt: string;
  closedAt: string | null;
  thresholdUsd: number;
  winnerId: string | null;
  winnerName: string | null;
  voters: number;
  tally: { id: string; name: string; points: number; voters: number }[];
};

export function useRoundHistory() {
  return useQuery({ queryKey: ["rounds-history"], queryFn: () => getJson<{ rounds: HistoryRound[] }>("/api/rounds/history"), retry: 0 });
}

export type LedgerSwap = {
  id: string;
  wallet: string;
  srcChain: string;
  dstChain: string;
  srcSymbol: string;
  dstSymbol: string;
  srcAmountRaw: string;
  srcDecimals: number;
  usdValue: number | null;
  points: number;
  txHash: string | null;
  hubTxHash: string | null;
  confirmedAt: string | null;
  createdAt: string;
};
export type Ledger = { swaps: LedgerSwap[]; totals: { swaps: number; usd: number; points: number; wallets: number } };

export function useLedger(limit = 25, wallet?: string) {
  const qs = new URLSearchParams({ limit: String(limit), ...(wallet ? { wallet } : {}) });
  return useQuery({ queryKey: ["ledger", limit, wallet ?? ""], queryFn: () => getJson<Ledger>(`/api/ledger?${qs}`), refetchInterval: 30_000, retry: 0 });
}

export type LeaderRow = { rank: number; wallet: string; swapCount: number; totalUsd: number; totalPoints: number };
export function useLeaderboard() {
  return useQuery({ queryKey: ["leaderboard"], queryFn: () => getJson<{ rows: LeaderRow[] }>("/api/leaderboard?limit=25"), retry: 0 });
}
