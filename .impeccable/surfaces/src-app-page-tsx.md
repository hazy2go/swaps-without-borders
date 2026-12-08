---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Surface brief: home (landing + swap) and the app surfaces (vote, pot, history)

Scope: `/` is Persuade (landing with the working swap in its first viewport). `/vote`, `/pot`, `/history`, `/leaderboard` are Operate surfaces in the same world.
Audience: crypto users who swap across networks; points holders who vote; skeptics auditing the money path.
Action: swap (in the first viewport); then vote.
Proof: the live pot from the SODAX partner summary, the charity wallet address, explorer links, the confirmed-swap ledger.
Decision note: run as a subagent with no attended user, so the assigned direction was built unattended; no decision page was served.

## Direction contract

THESIS: The swap is a ballot. Every swap casts 0.1% into a sealed, public box, and the people who cast it count it and choose where it goes. Refuses the category default: dark DeFi panel with neon gradients and a centered swap card.

OWN-WORLD: Civic election print. Grounds are tinted ballot-paper stocks (sea-green main stock, rose and pale-blue secondary stocks per section), deep civic-navy ink for all type and rules, one official-stamp vermilion reserved for the single live thing (the X, the live pot, the primary action). Perforated counterfoil edges with serial numbers, ruled ballot rows with square tick boxes, returning-officer declaration sheets for results. Type: a sturdy civic grotesque for display and UI, tabular mono only for serials, amounts and hashes.

STORY: A visitor sees a ballot paper that is also a swap form, understands the 0.1% goes to a public box they can watch, swaps, then returns to mark their X for a charity with the points the count gave them.

FIRST VIEWPORT: Left 5/12: headline set like a ballot heading, one line of plain explanation, the live pot as a declaration figure in vermilion with the wallet address under it. Right 7/12: the swap form printed as a ballot paper with a perforated counterfoil strip (serial = the quote) and the primary "Swap and cast 0.1%" stamp button at its foot. Top: polling-station style nav bar in navy.

FORM: Ballot paper and polling station, position 3 of my ordered list of 7. seed:c719011acffc9d9f
RAISE (from vu-meter bridge, declined): the pot readout is an instrument, not a label; it moves only when real data moves, with damped count-up ballistics, never a fake ticker.
RAISE (from mezzotint, declined): one light only; vermilion appears on exactly one active element per view.
SIGNATURE INTERACTION: choosing a charity stamps an inked X into its box (scale-down press, ink spread via clip-path), and a confirmed swap stamps the counterfoil "COUNTED".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
