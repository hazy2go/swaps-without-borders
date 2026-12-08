---
name: Swaps without Borders
description: A cross-network swap printed as a ballot paper; 0.1% of every swap goes to a charity box the swappers vote on.
colors:
  stock: "#dcead6"
  stock-deep: "#c9dcc2"
  stock-line: "#a9c2a1"
  rose: "#f2dcdc"
  sky: "#d7e4ee"
  white: "#f8faf6"
  ink: "#15203f"
  ink-2: "#3b4766"
  ink-3: "#5d6884"
  ink-soft: "rgba(21, 32, 63, 0.14)"
  stamp: "#cf3324"
  stamp-ink: "#a8261a"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5.4vw, 4.6rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 112"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3.2vw, 2.6rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 112"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 700
    lineHeight: 1.2
    fontVariation: "'wdth' 104"
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  lede:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 1.4vw, 1.2rem)"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 700
    letterSpacing: "0.08em"
    fontVariation: "'wdth' 118"
  figure:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "clamp(2.6rem, 6vw, 4.4rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "'tnum', 'zero'"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.78rem"
    fontWeight: 400
    fontFeature: "'tnum', 'zero'"
rounded:
  tick: "1px"
  sheet: "2px"
  pill: "999px"
  round: "50%"
spacing:
  gutter: "clamp(16px, 4vw, 48px)"
  max-width: "1240px"
  sheet-inset: "22px"
  section: "clamp(56px, 8vw, 104px)"
  section-head: "clamp(28px, 4vw, 44px)"
components:
  button-stamp:
    backgroundColor: "{colors.stamp}"
    textColor: "#fff7f3"
    rounded: "{rounded.sheet}"
    padding: "14px 20px"
  button-stamp-hover:
    backgroundColor: "{colors.stamp-ink}"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stock}"
    rounded: "{rounded.sheet}"
    padding: "14px 20px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "14px 20px"
  button-muted:
    backgroundColor: "{colors.stock-deep}"
    textColor: "{colors.ink-3}"
    rounded: "{rounded.sheet}"
    padding: "14px 20px"
  ballot-sheet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
  counterfoil:
    backgroundColor: "{colors.stock-deep}"
    textColor: "{colors.ink}"
    padding: "16px 22px 18px"
  answer-box:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
  token-picker:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "8px 10px 8px 8px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  chip-selected:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
  tick-box:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.tick}"
    size: "28px"
  polling-bar:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.stock}"
    height: "64px"
  note-alert:
    backgroundColor: "{colors.rose}"
    textColor: "#5b1d17"
    rounded: "{rounded.sheet}"
    padding: "10px 14px"
  note-info:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "10px 14px"
---

# Design System: Swaps without Borders

## Overview

**Creative North Star: "The Polling Station"**

Everything here is civic election print. The page is a run of tinted ballot-paper stocks, every word and rule is printed in civic navy ink, and the swap form is a white ballot sheet with a perforated counterfoil torn along the bottom. Results are set as a returning officer's declaration: a rule, a small caps label, then the figure in mono. The one colour that is not paper or ink is the official-stamp vermilion, and it belongs to the live thing: the X, the pot, the action that casts.

Density is form-like, not dashboard-like. Sections are full-bleed stocks with generous vertical rhythm. Inside them, content sits on ruled lines (2px navy rules for heads, 1px soft or dashed rules between rows) instead of in cards. The build rejects the dark DeFi panel with neon gradients; nothing glows, nothing is dark except the polling bar, the FAQ sheet and the footer, which are navy ink stock.

**Key Characteristics:**
- Tinted paper stocks as section grounds: sea-green main, rose and pale-blue secondaries, navy for the bar and foot.
- One navy ink in three strengths for all type, rules and borders.
- Vermilion only on live or cast things.
- Perforations (punched-dot edges) where one stock is torn from another.
- Wide, heavy Archivo for headings; Public Sans for reading; JetBrains Mono for every number, serial, address and hash.

## Colors

Pale printing stocks under one dark navy ink, with a single stamp red.

### Primary
- **Stamp Vermilion** (stamp): the official stamp. The primary "Swap and cast 0.1%" and "Sign and cast my ballot" buttons, the live pot figure, the X in a tick box and the logo, the COUNTED stamp, the "Elected" mark, the fee line once an amount is entered, the focus outline.
- **Pressed Stamp** (stamp-ink): hover state of the stamp button and the tight under-shadow that makes it read as pressed ink.

### Neutral
- **Sea-Green Stock** (stock): the main ballot paper and page ground; also the colour of every perforation hole and the text colour on navy.
- **Deep Stock** (stock-deep): counterfoil strip, wells, muted/disabled button, skeleton band.
- **Stock Rule** (stock-line): dashed rules between counterfoil rows.
- **Rose Stock** (rose): secondary section ground; alert notes.
- **Pale-Blue Stock** (sky): secondary section ground; info notes.
- **Answer-Box White** (white): ballot sheets, answer boxes, dialogs, tick boxes, ticker tags.
- **Civic Navy** (ink): all headings and body ink, 2px head rules, field borders, polling bar, footer, the navy FAQ section.
- **Navy 2** (ink-2): secondary prose, ledes, row labels.
- **Navy 3** (ink-3): metadata, serials, step numbers, table heads.
- **Ink Wash** (ink-soft): 1px row dividers, chip borders, vote-share track.

### Named Rules
**The Stamp Rule.** Vermilion marks something live or something cast, never decoration, never a ground, never a hover. If it is not the pot, the X, the cast action or a result, it is navy.

**The Two Inks Rule.** There are exactly two inks: navy and vermilion. Every other colour on the page is paper.

## Typography

**Display Font:** Archivo, variable width axis (with system-ui)
**Body Font:** Public Sans (with system-ui)
**Label/Mono Font:** JetBrains Mono 400/500 (with ui-monospace)

**Character:** Archivo stretched wide (wdth 104 to 125) and set heavy reads as poster-printed ballot headings; Public Sans is a government-form workhorse; the mono makes every figure line up like a count sheet.

### Hierarchy
- **Display** (800, wdth 112, clamp 2.5 to 4.6rem, 0.98): the one page headline, balanced wrap.
- **Headline** (800, wdth 112, clamp 1.75 to 2.6rem, 0.98): section heads, always sentence case with a full stop ("The count.").
- **Title** (700 to 800, wdth 104 to 108, 1.1 to 1.2rem): ballot sheet head, candidate names, money-path steps, FAQ questions.
- **Body** (400, 16px, 1.55): prose in ink-2, max 68ch; lede up to 1.2rem at 44ch.
- **Label** (700, wdth 116 to 118, 0.72rem, 0.08em, uppercase): names a figure or a column: the declaration label, table heads, footer column heads.
- **Figure / Mono** (JetBrains Mono, tabular, slashed zero): pot figure at clamp 2.6 to 4.4rem, amounts in answer boxes at clamp 1.5 to 1.9rem, serials and hashes at about 0.78rem.

### Named Rules
**The Count Sheet Rule.** Any number, address, serial or hash is mono with tabular, slashed-zero figures. Words are never mono.

**The Wide Heading Rule.** Display type widens rather than enlarges: emphasis comes from the wdth axis and weight 800, not from a second face.

## Layout

One centred column (max 1240px, fluid gutter clamp 16 to 48px) inside full-bleed stock sections padded clamp 56 to 104px. A section opens with a two-column head (headline left, body right, aligned to the bottom), collapsing to one column under 860px. The hero is a 5fr / 6fr grid (statement and pot declaration left, swap ballot right), single column under 980px. Lists are ruled, not boxed: the money path is a five-column strip between 2px navy rules with dashed dividers (stacks under 900px), candidates are rows on a 44px / 1fr / auto / 40px grid. Under 860px the nav moves to a fixed navy bar at the bottom with the current page marked by a top inset line.

## Elevation & Depth

Flat paper on flat paper. Depth comes from stock tint changes and perforations, not from shadow. Only two objects lift: the white ballot sheet (it is a separate piece of paper lying on the stock) and modal dialogs.

### Shadow Vocabulary
- **Sheet lift** (`0 1px 0 rgba(21,32,63,0.08), 0 18px 40px -24px rgba(21,32,63,0.45)`): the swap ballot only.
- **Stamp press** (`0 1px 0 var(--stamp-ink), 0 6px 18px -8px rgba(168,38,26,0.6)`): the stamp button.
- **Dialog** (`0 30px 80px -20px rgba(10,16,34,0.6)`), over a navy 55% backdrop with a 2px blur.

### Named Rules
**The Loose Sheet Rule.** Only a loose sheet of paper casts a shadow. Sections, rows and tables never do.

## Shapes

Square paper. Sheets, buttons, fields and notes take a 2px corner, tick boxes 1px. Circles are reserved for the flip control and token monograms; full pills only for slippage chips. Perforations are radial-gradient punched holes (about 3.2px radius on a 14px pitch) in the colour of the stock above, used at the foot of the polling bar, the top of the counterfoil and the top edge of rose and sky sections. Rules carry structure: 2px solid navy under heads, 1px ink-soft between rows, 1px dashed between ruled steps and counterfoil rows.

## Components

### Buttons
Heavy, wide and printed. Archivo 800 at wdth 112, 1rem, 14px 20px padding, 2px corners; press is a 1px drop and 0.99 scale.
- **Stamp:** vermilion with off-white text and the stamp-press shadow; the one cast action in view (swap, cast ballot, open round). Hover deepens to stamp-ink.
- **Ink:** navy on stock text; navigation-weight actions such as "Mark your ballot" or "Connect an EVM wallet".
- **Ghost / On-bar:** a 1.5px inset navy (or stock at 50% on the bar) outline; the bar's Connect button.
- **Muted:** deep stock with ink-3 text; the swap button's resting state before an amount exists.

### Chips
Slippage guards: transparent pill, 1.5px ink-soft border, ink-2 text, mono figure. Selected takes a navy border, navy text and stock fill.

### Cards / Containers
There are no cards. The **swap ballot** is the one container: a white sheet with the sheet-lift shadow, a head separated by a 2px navy rule carrying the title and a mono serial, a body of answer boxes, and a **counterfoil** strip in deep stock with a perforated top edge and dashed-ruled definition rows (fee, quoted output, slippage, points), ending in the full-width cast button.

### Inputs / Fields
Answer boxes: white, 1.5px navy border, 2px corner. Small ink-3 label on top, a mono amount in navy, the token picker (stock-filled, monogram plus symbol and network) on the right. Focus is a 3px vermilion wash ring around the whole box (18% alpha), plus the global 2px vermilion focus outline on controls.

### Navigation
Sticky navy polling bar, 64px, with the logo mark (a broken-corner tick box with a vermilion X) and the wide wordmark. Links are Public Sans 600 in stock at 78%; hover goes full stock on an 8% wash; the current page gets a 2px stock underline inset. A perforated strip hangs below the bar.

### Tick Box (signature)
A 28px white square with a 2px navy border. Marking it wipes a vermilion X in from the left via clip-path over 0.45s. Progress steps reuse a smaller 18px box: done holds the X, active pulses a vermilion halo.

### Declaration (signature)
A 2px navy rule, the uppercase label with a "Live from SODAX" dot, then the pot as a large mono vermilion figure, then mono metadata (volume, wallet). The figure eases from its last value to the new one over 1.1s only when the data changes.

### COUNTED Stamp (signature)
Archivo 900 at wdth 125, vermilion text in a 3px vermilion border, rotated -6deg, multiply-blended; it lands from 1.7x scale with a blur in 0.42s once the solver confirms.

## Do's and Don'ts

### Do:
- **Do** lay every new surface on a stock (stock, rose or sky) and print it in navy; alternate stocks between sections and perforate the join.
- **Do** set results as declarations: 2px navy rule, uppercase label, mono figure.
- **Do** structure lists as ruled rows with 2px heads and 1px or dashed dividers.
- **Do** keep every figure, serial, address and hash in JetBrains Mono with tabular, slashed-zero numerals.
- **Do** honour reduced motion; the build collapses all animation and transition durations.

### Don't:
- **Don't** use vermilion for categories, tags, hovers or decoration (see The Stamp Rule).
- **Don't** put content in floating cards with shadows; only the ballot sheet and dialogs lift.
- **Don't** round corners beyond 2px on sheets, fields or buttons.
- **Don't** introduce dark panels, gradients or glow; navy appears only as ink, the polling bar, the FAQ sheet and the footer.
