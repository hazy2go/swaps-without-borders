# Product

<!-- impeccable:product-schema 1 -->

> Written by an agent from hazy's brief (2026-12-08), not from a live interview. Facts below come from the brief, the repo and its BUILD-LOG/CHANGELOG.

## Platform

web

## Users

- Crypto users who already swap across networks and would rather their swap fee did some good. They arrive from SODAX community channels, X and the docs.sodax.com VibeCode Saga article.
- Community members who earned points and come back to vote for which charity receives the pot.
- Skeptics checking whether the money really goes where the page says. They read the wallet, the explorer links and the history.

## Product Purpose

Swaps without Borders is a cross-network swap app on SODAX. Every swap pays a flat 0.1% partner fee, and 100% of it goes to a community-voted charity wallet on the Sonic hub (`0x95A8E0BcF616f7eF630b0D923667fbF52AA721AD`). Users earn points from the USD value of solver-confirmed swaps. Admin-opened vote rounds put three charities on the ballot, votes are weighted by points, and the winner receives the pot.

Success: people swap here instead of elsewhere because the fee is identical in size but visibly goes to a cause, and the pot, the vote and the payouts are all checkable.

## Positioning

The fee is the product. Most swap apps hide their fee; this one shows exactly where it goes, live, and lets the people who paid it choose the recipient. Points cannot be farmed because they come from the SODAX solver's own status record, not from the client.

## Operating Context

- Swaps go through the SODAX HTTP API, intent-based and filled by solvers, on every network and token the API lists (about 28 networks, 700 tokens, including tokenized stocks).
- The pot is read live from the SODAX partner summary for the charity wallet.
- Rounds are opened and closed by an admin wallet that signs each action.

## Capabilities and Constraints

- Real mainnet money. The UI must never imply a swap succeeded before the solver says so.
- Points and votes live in a Postgres database that production depends on; schema changes are additive only.
- The charity wallet is a single-key wallet today, disclosed as such. A multisig move is planned, not done.
- Showcase mode (`?showcase=1`) demos the flow without a wallet.

## Brand Commitments

- Name: "Swaps without Borders" (kept).
- Never write "SODAX Solver". Say "intent-based, filled by solvers" or "the SODAX solver network".
- Plain, confident first-person-plural voice. No hype, no em-dash-heavy copy. Numbers in tabular mono.

## Evidence on Hand

- The live charity wallet and its partner summary (real fee and volume numbers).
- The charity shortlist in the database (names, blurbs, websites). Do not invent charities, donors, testimonials or payout history.
- No photography of beneficiaries exists. Do not fabricate impact claims ("X meals served").

## Product Principles

1. Show the money path end to end: your swap, the 0.1%, the wallet, the vote, the payout.
2. Every number is live or labelled as an example.
3. Trust is earned by links to the chain, not by adjectives.
4. The swap must feel as good as a normal swap app; charity is not a tax on usability.
