import { EVM_CHAIN_KEYS } from "@sodax/types";
import type { SodaxWalletConfig } from "@sodax/wallet-sdk-react";

const wcProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://charity-swap.vercel.app";

/**
 * Every chain family @sodax/wallet-sdk-react 2.4.0 supports. The kit is only
 * used to connect wallets and sign the raw transactions the SODAX API builds.
 * RPCs fall back to the kit's defaults; EVM networks are listed explicitly so
 * new ones in EVM_CHAIN_KEYS are picked up on the next upgrade.
 */
export const walletConfig: SodaxWalletConfig = {
  EVM: {
    ssr: true,
    reconnectOnMount: true,
    ...(wcProjectId ? { walletConnect: { projectId: wcProjectId } } : {}),
    chains: Object.fromEntries(EVM_CHAIN_KEYS.map((k) => [k, {}])),
  },
  SOLANA: { autoConnect: true },
  SUI: { autoConnect: true, network: "mainnet" },
  STELLAR: {},
  ICON: {},
  INJECTIVE: {},
  NEAR: {},
  BITCOIN: {},
  STACKS: {},
  TRON: {},
  XRP: {},
  TON: { manifestUrl: `${siteUrl}/tonconnect-manifest.json` },
  ZCASH: {},
  CARDANO: {},
};
