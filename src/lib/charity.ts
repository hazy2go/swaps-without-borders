/**
 * The charity fee, in one place. Safe to import from client and server.
 *
 * Every swap routed through this app carries a SODAX partner fee of
 * FEE_BPS basis points. The server-side proxy injects it into every intent
 * it builds (the browser cannot strip or redirect it), and SODAX deducts it
 * from the input on the hub, where it accrues to the charity wallet.
 */

export const CHARITY_WALLET = (process.env.NEXT_PUBLIC_CHARITY_FEE_ADDRESS ??
  "0x95A8E0BcF616f7eF630b0D923667fbF52AA721AD") as `0x${string}`;

if (!/^0x[0-9a-fA-F]{40}$/.test(CHARITY_WALLET)) {
  throw new Error(`Invalid charity wallet: ${CHARITY_WALLET}`);
}

/** 10 basis points = 0.1%. */
export const FEE_BPS = 10;

/** The fee SODAX takes from `amount` (smallest units), rounded down like the API does. */
export function feeOf(amount: bigint): bigint {
  return (amount * BigInt(FEE_BPS)) / 10_000n;
}

export const SONICSCAN = "https://sonicscan.org";
export const charityWalletUrl = `${SONICSCAN}/address/${CHARITY_WALLET}`;

/** One point per USD of solver-confirmed swap volume. */
export const POINTS_PER_USD = 1;
