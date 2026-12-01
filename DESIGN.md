---
name: Register
description: An engineering record you can check, set as a restrained publication on cool drafting paper with navy ink and one cobalt.
colors:
  ground: "#f8fafd"
  ground-dark: "#1a1f29"
  surface: "#ffffff"
  surface-dark: "#232934"
  sunken: "#edf2f6"
  sunken-dark: "#121720"
  border: "#d3dae1"
  border-dark: "#363d4a"
  border-control: "#7f8a96"
  border-control-dark: "#6b7587"
  ink: "#182233"
  ink-dark: "#e2e9f0"
  ink-2: "#454d5d"
  ink-2-dark: "#b8c2cc"
  ink-3: "#616977"
  ink-3-dark: "#9ba6b2"
  accent: "#0158b2"
  accent-dark: "#87baff"
  accent-hover: "#00458f"
  accent-hover-dark: "#aed0ff"
  on-accent: "#ffffff"
  on-accent-dark: "#1a1f29"
  selection: "#b6d4ff"
  selection-dark: "#2d5a94"
  mark: "#d1e1f1"
  mark-dark: "#354359"
  warn: "#af2b25"
  warn-dark: "#fda296"
  ok: "#106c3e"
  ok-dark: "#88d1a2"
  scrim: "rgb(24 34 51 / 0.45)"
  scrim-dark: "rgb(0 0 0 / 0.6)"
  scrim-strong: "rgb(10 14 22 / 0.88)"
typography:
  display:
    fontFamily: "'Sofia Sans Condensed', 'Sofia Sans Semi Condensed', 'Arial Narrow', sans-serif"
    fontSize: "clamp(2.5rem, 1.6rem + 3.2vw, 3.75rem)"
    fontWeight: 700
    lineHeight: 1
  display-long:
    fontFamily: "'Sofia Sans Condensed', 'Sofia Sans Semi Condensed', 'Arial Narrow', sans-serif"
    fontSize: "clamp(1.75rem, 0.61rem + 5.7vw, 2rem)"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "'Sofia Sans Semi Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 1.4vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.12
  headline:
    fontFamily: "'Sofia Sans Semi Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.18
  headline-phone:
    fontFamily: "'Sofia Sans Semi Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.18
  subhead:
    fontFamily: "'Sofia Sans Semi Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.2
  lead:
    fontFamily: "'Charis SIL', Charter, 'Bitstream Charter', 'Iowan Old Style', Georgia, 'Tiro Tamil', serif"
    fontSize: "1.375rem"
    fontWeight: 400
    lineHeight: 1.42
  lead-phone:
    fontFamily: "'Charis SIL', Charter, 'Bitstream Charter', 'Iowan Old Style', Georgia, 'Tiro Tamil', serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.42
  body:
    fontFamily: "'Charis SIL', Charter, 'Bitstream Charter', 'Iowan Old Style', Georgia, 'Tiro Tamil', serif"
    fontSize: "clamp(1.09375rem, 1.02rem + 0.3vw, 1.15625rem)"
    fontWeight: 400
    lineHeight: 1.6
  body-small:
    fontFamily: "'Charis SIL', Charter, 'Bitstream Charter', 'Iowan Old Style', Georgia, 'Tiro Tamil', serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Sofia Sans', 'Helvetica Neue', Arial, 'Tiro Tamil', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum'"
  label-strong:
    fontFamily: "'Sofia Sans', 'Helvetica Neue', Arial, 'Tiro Tamil', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.5
  caption:
    fontFamily: "'Sofia Sans', 'Helvetica Neue', Arial, 'Tiro Tamil', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
  code:
    fontFamily: "'Commit Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.90625rem"
    fontWeight: 400
    lineHeight: 1.55
  code-phone:
    fontFamily: "'Commit Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.84375rem"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  sm: "3px"
  md: "6px"
  lg: "10px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "20px"
  space-6: "24px"
  space-8: "32px"
  space-12: "48px"
  space-14: "56px"
  space-16: "64px"
  space-24: "96px"
  gutter: "24px"
  gutter-phone: "20px"
  band-gap: "64px"
  band-gap-phone: "48px"
  card-gap: "24px"
  measure: "36.5rem"
  measure-small: "32rem"
  wide: "51.25rem"
  register: "13rem"
  register-gap: "3.5rem"
  label-col: "6.5rem"
  content-width: "1132px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
  button-primary-disabled:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-3}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-secondary-active:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
  button-secondary-disabled:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-3}"
  button-text:
    textColor: "{colors.ink}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.md}"
    padding: "0 4px"
    height: "40px"
  button-text-hover:
    textColor: "{colors.accent}"
  button-text-active:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
  icon-button:
    textColor: "{colors.ink-2}"
    rounded: "{rounded.md}"
    size: "44px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  home-box:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "32px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "16px 20px 20px"
  plate:
    backgroundColor: "{colors.sunken}"
    rounded: "{rounded.md}"
    padding: "16px"
  code-block:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    typography: "{typography.code}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
  callout:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.md}"
    padding: "16px 20px"
  inline-code:
    backgroundColor: "{colors.sunken}"
    rounded: "{rounded.sm}"
    padding: "0.12em 0.36em"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  search-result-active:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  search-match:
    backgroundColor: "{colors.mark}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
  header:
    backgroundColor: "{colors.ground}"
    height: "68px"
---

# Design System: Register

## Overview

**Creative North Star: "The Issued Drawing Set"**

Register reads like an engineering drawing set that has been issued for checking. Every page hangs from one invariant axis, the register column, where dates, labels, facts and the contents gauge live. Posts open with their facts in the margin before the first sentence. Figures and code sit on flat plates. Ledgers of entries replace feeds. The result is a quiet, conventional engineering publication: dense with checkable facts, generous with reading space, and free of decoration.

Colour is almost entirely ink on cool paper. Navy ink in three steps carries rank; one cobalt marks only what is linked, current or focused. Depth is one step: a white surface on the paper ground, hairlines between rows, and a single soft shadow kept for things that float over the page. Type is ranked by weight and ink before size, from a closed scale. A slab serif carries everything a reader reads; a condensed sans from the lettering tradition of engineering drawings carries titles; a plain sans carries labels and controls; mono appears only inside code.

Motion is nearly absent. The one moving instrument is the contents gauge mark beside a post, and the one transition is the recording poster carried from the home page into its post. Both stop under reduced motion. The world rejects the generated blog kit: a slogan hero with a status pill and a button pair, stat cards, uppercase mono kickers, hashtag chips, and badges laid over pictures.

**Key Characteristics:**
- Cool drafting paper ground, navy ink in three ranks, one cobalt for state only.
- One left register column (13rem) on every page except home, from 1160px.
- Label and value rows divided by 1px hairlines, never boxed tables of chips.
- Flat sunken plates for figures, code, callouts and playgrounds.
- Three radii only (3px, 6px, 10px); no pills.
- Shadow only on floating layers.
- Closed type scale; sentence case everywhere; tabular numbers on dates and counts.
- Light and dark themes are one token set written as `light-dark()` pairs.

## Colors

A cool, low chroma blue grey palette where a single saturated cobalt does all the signalling. Every colour is a `light-dark()` pair in `src/styles/tokens.css`; the frontmatter lists the light value under the plain key and the dark value under the `-dark` key.

### Primary
- **Drafting Cobalt** (`accent`): the only colour with real chroma. It marks link underlines (and link text on hover), the current item (nav, text tabs, the contents gauge mark, the active search result), focus rings, the one Subscribe button, the reading progress line, and keywords in code. In dark it lifts to a pale cornflower so it keeps contrast on the dark ground.
- **Pressed Cobalt** (`accent-hover`): the hover and pressed fill of the primary button. Darker in light, paler in dark.
- **Label on Cobalt** (`on-accent`): text on the filled button. White in light; the dark ground colour in dark, because the dark accent is light.
- **Match Tint** (`mark`): an 18% mix of the accent into the surface (`color-mix(in srgb, var(--accent) 18%, var(--surface))`). Used for the search match highlight only. It is a tint of the accent, never a second hue.
- **Selection Blue** (`selection`): text selection only.

### Neutral
- **Drafting Paper** (`ground`): the page. A near white with a cool cast in light, a deep blue slate in dark. Also the `theme-color` meta value in each theme.
- **Sheet White** (`surface`): the one raised step. Home boxes, cards, fields, dialogs, the consent strip, the mobile menu panel, secondary buttons.
- **Plate Grey** (`sunken`): below the page. Figure plates, code blocks, callouts, inline code, playgrounds, media frames, the pressed state of quiet controls, the active search result.
- **Hairline** (`border`): every 1px rule between rows, around boxes and plates, under the header and above the footer.
- **Control Edge** (`border-control`): the edge of anything you operate: fields, secondary buttons, the key hint, and the hover edge of icon buttons. It holds 3 to 1 against the surface in both themes.
- **Navy Ink** (`ink`): titles, body text, values, and current items. Also the 1px rule under table header rows.
- **Secondary Ink** (`ink-2`): standfirsts, summaries, nav links at rest, visited ledger titles, quotes.
- **Quiet Ink** (`ink-3`): labels, dates, meta lines, captions, placeholders, list markers, code comments, contents entries still ahead.

### Status
- **Warning Red** (`warn`): errors, an error field edge, the caution callout title, a failed check in a playground.
- **Signal Green** (`ok`): success notes, a passed check, strings in code.
- **Scrim** (`scrim`): behind the search and feedback dialogs. **Strong Scrim** (`scrim-strong`): behind the image zoom, the same in both themes.

### Named Rules
**The State Only Rule.** The accent marks what is linked, current or focused, and nothing else. Never use it as a fill, a background tint, a heading colour or decoration. The Subscribe button is the one filled use on the site.

**The Ink Rank Rule.** Rank text by the three inks before reaching for a new size: `ink` for what matters, `ink-2` for what supports it, `ink-3` for labels and dates.

**The One Source Rule.** Every colour, including the code highlighting theme, resolves to a token in `tokens.css`. No stylesheet or template carries a raw hex or rgb value.

## Typography

**Display Font:** Sofia Sans Condensed 700 (with Sofia Sans Semi Condensed, Arial Narrow)
**Heading Font:** Sofia Sans Semi Condensed 700 (with Arial Narrow, Helvetica Neue, Arial)
**Body Font:** Charis SIL 400, 400 italic, 700 (with Charter, Bitstream Charter, Iowan Old Style, Georgia, Tiro Tamil)
**Label Font:** Sofia Sans 400 and 600 (with Helvetica Neue, Arial, Tiro Tamil)
**Mono Font:** Commit Mono 400, inside code only

**Character:** A sturdy, open slab serif for reading set against condensed engineering lettering for titles. The serif makes long technical posts comfortable; the condensed sans makes titles read like title block lettering without shouting.

All faces are self hosted through Fontsource. Only the weights above are loaded; weight 500 does not exist in this system (Astryx medium maps to 600). Tiro Tamil loads only for Tamil text through its `unicode-range`.

### Hierarchy
- **Display** (700, 40px to 60px fluid, line 1): the home H1, post titles and page titles. A post title over 60 characters steps down to **Display Long** (28px to 32px) under 640px so it stays within four lines.
- **Title** (700, 28px to 36px fluid, line 1.12): the featured post title on home only.
- **Headline** (700, 28px, 24px under 640px, line 1.18): section headings, prose H2, ledger row titles from 640px.
- **Subhead** (700, 21px, line 1.2): prose H3, card titles, box titles, the site name, brief ledger rows, ledger titles under 640px.
- **Lead** (400, 22px, 19px under 640px, line 1.42): the standfirst and the hero sentence, in `ink-2`, capped at the measure.
- **Body** (400, about 17.5px to 18.5px fluid, line 1.6; 1.62 in dark): post prose, capped at 36.5rem (about 67 characters).
- **Body Small** (400, 16px, line 1.5): excerpts, summaries, label row values, the colophon, capped at 32rem.
- **Label** (400 or 600, 15px, line 1.5): nav, meta lines, labels, tables, buttons, fields, form notes. 600 marks a control or the lead fact of a meta line.
- **Caption** (400, 14px, line 1.45): figure captions, the code language word, key hints, search hints.
- **Code** (400, 14.5px, 13.5px under 640px, line 1.55): code blocks. Inline code and `kbd` use 0.88em of the surrounding text.

### Named Rules
**The Closed Scale Rule.** The sizes above are the only font sizes. No stylesheet sets a raw `font-size` except `inherit` and the 0.88em inline code inside prose.

**The Sentence Case Rule.** No uppercase labels, no letter spacing, no kickers or eyebrows above titles. A label is the label font at 15px in `ink-3`, in sentence case.

**The Mono Stays In Code Rule.** Commit Mono appears only in `code`, `pre`, `kbd` and `samp`. Code comments are not italic.

**The Tabular Count Rule.** Dates, counts, meta lines and tables use `font-variant-numeric: tabular-nums`.

Titles and headings use `text-wrap: balance`; paragraphs use `text-wrap: pretty`. Prose headings take more space above than below (2.2em above, 0.5em below).

## Layout

The container is 1132px of content with 24px gutters (20px under 640px), centred.

**The register grid.** From 1160px every page except home uses two columns: the 13rem register column and the main column, 3.5rem apart. Titles, summaries, tabs and text all start on the main column, so text begins at the same x on every page. The register column holds the facts and the contents gauge on a post, the years and dates on category and tag pages, and the portrait and ledger labels on About. Below 1160px everything is one column, and a post centres at the wide width (51.25rem).

**The label column.** Inside home boxes and listing rows from 720px to 1159px, labels and dates take a 6.5rem column. No other label widths exist.

**Measures.** Reading text caps at 36.5rem; small Charis text at 32rem; figures, code blocks, tables, media and playgrounds extend to 51.25rem on the same left edge.

**Home.** Bands stack 64px apart (48px under 640px). The hero is a two column grid (1.35fr and 0.85fr) with the Selected work box at right, one column from 1024px down. The featured box splits copy and media, one column from 900px down with media first. The archive card grid is three columns, two from 1024px, one under 640px, with a 24px gap. The closing band is two boxes, one column from 900px down.

**Spacing rhythm.** A 4px base scale: 4, 8, 12, 16, 20, 24, 32, 48, 56, 64, 96. Pages open with 48px above (32px under 640px); sections inside a page sit 48px to 64px apart; rows pad 12px to 16px; the footer sits 96px below content (64px under 640px).

**Touch.** Every interactive element grows to 44px on coarse pointers: buttons, fields, nav links, text tabs, breadcrumb links, footer links. Links inside a sentence grow an invisible hit area instead, so line pitch never changes.

**The Fold Rule.** On small screens the facts reflow under the standfirst (two per row from 480px, label beside value under 480px) and the contents fold into one disclosure. Nothing in the register column disappears.

## Elevation & Depth

Register is flat. Depth comes from one tonal step (`surface` on `ground`), from the `sunken` plate below the page, and from hairlines. The only shadow belongs to layers that float over the page: the search dialog, the feedback dialog, the image zoom and the mobile menu panel.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 12px 32px rgb(0 0 0 / 0.18)`): floating layers only. Astryx low, medium and high shadows all map to it.

### Named Rules
**The No Shadow In The Flow Rule.** Nothing in the page flow carries a shadow: not cards, not boxes, not buttons, not images. If it scrolls with the page, it is flat.

**The One Step Rule.** There is one step of elevation. Never stack a surface on a surface to make a third level; use a hairline or a sunken plate instead.

## Shapes

Gently squared corners and 1px rules. Three radii, each with a fixed job:

- **Small** (`rounded.sm`): inline code, `kbd`, the key hint, the search match, search result rows, the 404 path, inline images in prose.
- **Medium** (`rounded.md`): controls, fields, buttons, icon buttons, plates, code blocks, callouts, playgrounds, media frames, dialogs, portraits.
- **Large** (`rounded.lg`): the home boxes only: the hero box, the featured box, cards and the two closing boxes.

Borders are 1px `border` everywhere; controls use `border-control`. Table headers sit on a 1px `ink` rule. The image zoom goes square and full screen under 640px. The end of a post is marked by one 8px ink square.

**The No Pill Rule.** No fully rounded shapes. Astryx's full radius maps to the medium radius, so even island controls stay squared.

## Components

### Buttons
Quiet and squared; one filled button per page at most.
- **Shape:** medium radius, 40px high (44px on touch), 16px side padding, label font at 600.
- **Primary:** cobalt fill and edge, `on-accent` label. Used once: Subscribe. Hover and press take `accent-hover`.
- **Secondary:** sheet white with a control edge and ink label. Hover darkens the edge to ink; press fills `sunken`. The hero's About me, consent choices, Filter, Post comment.
- **Text:** no fill or edge, ink label, 4px side padding. Hover turns the word cobalt with a 2px underline; press fills `sunken`. Counts beside the word never underline.
- **Disabled:** every variant drops to `surface`, a `border` edge and `ink-3` text, with no opacity change.
- **Icon button:** 44px square, transparent edge, `ink-2` icon; hover shows a control edge and ink; press fills `sunken`. Icons are inline SVG.

### Links
Three roles, all underlined in cobalt and never coloured cobalt at rest.
- **Inline link:** ink text, 1px cobalt underline offset 0.18em; hover turns the text cobalt and the underline 2px.
- **Action link:** the inline link set in the label font at 600, 15px when standalone ("Read the post", "All 10 posts").
- **List link:** ink, no underline until hover or focus. A visited ledger entry drops its title to `ink-2`, with no storage.

### Inputs / Fields
- **Style:** sheet white, control edge, medium radius, 40px (44px on touch), label font.
- **Focus:** a 2px cobalt outline offset 2px, the same ring as every focusable element.
- **Error:** the edge turns `warn`; the message sits under the field as plain text in the label font, no fill.
- **Labels and hints** sit above the field: label at 600 in ink, hint at 400 in `ink-3`.

### Cards / Containers
- **Corner Style:** large radius for home boxes and cards; medium for plates.
- **Background:** `surface` for boxes and cards; `sunken` for figure plates, code blocks, callouts and playgrounds.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px `border`; card media sits above a hairline.
- **Internal Padding:** home boxes 32px (the hero box is 24px beside the hero text and 32px once stacked; all boxes 20px under 640px); cards 16px top, 20px sides and bottom; plates 16px (8px under 640px); code and callouts 16px by 20px; playgrounds 24px (16px under 640px).
- The whole card is the link target; its focus ring draws around the card.

### Navigation
- **Header:** one row on the ground colour, not pinned, a hairline below, 68px high. The site name in the subhead face; nav links in the label font at 600 in `ink-2`.
- **States:** hover and focus turn a link ink with a 1px cobalt underline offset 6px; the current page is ink with a 2px cobalt underline.
- **Search trigger:** a 44px icon button, showing the word from 1100px and the key hint from 1280px on fine pointers.
- **Mobile:** under 960px the links open in a surface panel under the header row, the one non dialog element with the float shadow.
- **Footer:** colophon in Charis `ink-2`, then Sections and Elsewhere columns; one column under 480px, two to 899px, three from 900px.

### Text Tabs
Category filters and playground tabs. Label font at 600 in `ink-2` with counts at 400 in `ink-3`. Hover shows a 1px cobalt underline; the current tab is ink with a 2px cobalt underline offset 6px. No chips, no pills, no fills.

### Label Rows
The core unit of the system. A label (`ink-3`, label font) beside or above a value (Charis or label font, ink), each row between 1px hairlines with 12px vertical padding. Side by side from 720px on a 6.5rem label column, or on the register column from 1160px. Used for Selected work, the post facts, key facts, About ledgers.

### Ledger Row
A dated entry: date in `ink-3` tabular numbers on the label column, then the title (headline face, subhead under 640px), a one or two line Charis summary in `ink-2`, and a meta line. Rows sit between hairlines; hover and focus underline the title in cobalt. Brief rows (Continue reading) use the subhead size at every width.

### Contents Gauge (signature)
In the register column of a post: the contents list hangs from a 1px hairline track, and one 2px cobalt mark rides the track to the current section (150ms, instant under reduced motion). Entries above read ink at 400, the current entry ink at 600, entries ahead `ink-3`. It stays sticky beside the text from 1160px and folds into a disclosure below.

### Plates and Code
Figure plates are `sunken` with a hairline edge; captions are numbered, in caption type, `ink-3`, left aligned. SVG diagrams are dark drawings inverted to light drawings in the light theme and drop the plate. Code blocks carry a quiet head (language word and Copy) above a hairline; highlighting uses only ink, `ink-2`, `ink-3`, cobalt keywords and green strings.

### Dialogs
Search and feedback dialogs: sheet white, hairline edge, medium radius, float shadow, anchored 12vh from the top, over `scrim`. No open or close animation. The image zoom sits on `sunken` over `scrim-strong`.

## Do's and Don'ts

### Do:
- **Do** take every value from `tokens.css`: colour, size, radius and space.
- **Do** hang dates, labels and facts on the register column (13rem from 1160px) or the 6.5rem label column.
- **Do** separate rows with 1px `border` hairlines and put figures and code on `sunken` plates.
- **Do** rank text by ink (`ink`, `ink-2`, `ink-3`) and weight (400, 600, 700) before size.
- **Do** keep the accent to links, the current item, focus rings, the Subscribe fill, the progress line and code keywords.
- **Do** give every control a 44px target on touch and a 2px cobalt focus ring offset 2px.
- **Do** check both themes; every colour token is a light and dark pair.

### Don't:
- **Don't** add a slogan hero with a status pill and a button pair, stat cards, hashtag chips, or badges laid over pictures.
- **Don't** set uppercase labels, letter spacing, or kickers and eyebrows above titles.
- **Don't** put a shadow on anything in the page flow.
- **Don't** use any radius besides 3px, 6px and 10px, and never a pill.
- **Don't** use the accent as a fill or tint except the Subscribe button and the search match tint.
- **Don't** add a font size, a font weight (500 is not loaded) or a raw hex value outside the tokens.
- **Don't** animate anything besides the contents gauge mark and the recording poster transition.
- **Don't** use mono outside code.
