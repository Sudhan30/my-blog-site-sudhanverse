# Register: the blog redesign spec

* **Status:** approved for build by the owner's delegation ("take all the decisions"), 2026-12-01. Revision 2, after three independent reviews.
* **Branch:** `feat/crafted-redesign`. Baseline tag: `pre-register-redesign`.
* **Companion file:** `docs/designs/register-redesign-review-notes.md` holds the reviewers' measurements and exact rules. Where the two differ, this spec wins.

## 1. Why this exists

The owner asked for a full revamp. In their words: the home page layout ("the boxes") is good and stays, the home author section is "not nice", the other pages need real work, and the site "looks AI generated".

The audit found why:

* **Two bugs.** Post paragraphs render at 14px on a 20px line (an Astryx reset beats the intended 17px) at about 96 characters per line. The home author portrait is stretched to 60 by 161px.
* **A label layer.** 76 pills and chips, 46 hashtags and 6 uppercase kickers on the home page; 65% of its text is Geist Mono although the page has no code.
* **A generated kit.** Cream ground, copper accent, Plus Jakarta Sans 800 over Geist, a stat card, a status dot, a solid plus outline button pair, fake window dots on code, an illustrated avatar on every byline, zero counters everywhere, 16 font sizes and 13 corner radii.
* **Leftover pages.** Category pages repeat the home grid, the 404 is a library default, the consent pill covers content.

## 2. Direction

**Name:** Register. The blog reads like an issued engineering record: a register of entries, a facts column beside every post, plates for figures.

**Where it came from.** The design process dealt candidate 6 of 7 from a list of things the audience knows by heart: the engineering drawing set (title block, drawing register, revision table). Two owner decisions outrank that deal and shape its rendition:

1. The home page box layout stays (today).
2. "A conventional engineering blog at the craft level of the Stripe and Linear blogs, not an expressive or themed world" (PRODUCT.md, 2026-10-26).

So the drawing set gives the **structure**. Its materials are translated into a restrained publication, with no blueprint costume: no grid paper, no stencil lettering, no cyan.

**Disciplines borrowed from the directions it was weighed against:**

* The accent is state, never decoration.
* One invariant axis: a left register column that facts, dates and contents hang from.
* On small screens the facts reflow instead of disappearing.
* The margin is one instrument: contents and reading position together.
* A closed type scale, ranked by weight and ink before size.
* The register remembers what you have read: visited entries in ledgers change ink, with no storage.

**What it refuses:** a small line of text directly above a heading (kickers, eyebrows, bylines), pills and hashtag chips, badges laid over pictures, stat rows, status dots, button pairs in the hero, mono type outside code, shadows in the reading flow, side stripes, gradients, glass, fake window chrome, zero counters, arrows and middle dots as decoration, the same sentence in several places.

## 3. Tokens

All tokens live in `src/styles/tokens.css` on `:root` and `[data-astryx-theme]`, as `light-dark()` pairs driven by the existing `html[data-theme]` mechanism.

### 3.1 Colour

| Token | Light | Dark | Job |
|---|---|---|---|
| `--ground` | `#f8fafd` | `#1a1f29` | page |
| `--surface` | `#ffffff` | `#232934` | boxes, cards, inputs |
| `--sunken` | `#edf2f6` | `#121720` | code, figure plates, insets |
| `--border` | `#d3dae1` | `#363d4a` | hairlines |
| `--border-control` | `#7f8a96` | `#6b7587` | form edges (3 to 1) |
| `--ink` | `#182233` | `#e2e9f0` | text |
| `--ink-2` | `#454d5d` | `#b8c2cc` | secondary text |
| `--ink-3` | `#616977` | `#9ba6b2` | labels, dates, captions, placeholders |
| `--accent` | `#0158b2` | `#87baff` | see the accent rules |
| `--accent-hover` | `#00458f` | `#aed0ff` | |
| `--on-accent` | `#ffffff` | `#1a1f29` | label on the filled button |
| `--selection` | `#b6d4ff` | `#2d5a94` | text selection |
| `--mark` | `color-mix(in srgb, var(--accent) 18%, var(--surface))` | the same expression | a tint of the accent; search match highlight only |
| `--warn` | `#af2b25` | `#fda296` | errors, the caution title |
| `--ok` | `#106c3e` | `#88d1a2` | success, strings in code |

**Accent rules.** The accent appears only on: link underlines (and the link text on hover), the current item (nav, text tabs, the contents mark, the active search result), focus rings, the Subscribe button, the reading progress line, keywords in code, the search match tint. Nothing else.

### 3.2 Shape and depth

* `--r-sm: 3px` (inline code, `kbd`, `mark`). `--r: 6px` (controls, inputs, plates, code blocks, dialogs, the portrait). `--r-lg: 10px` (the home boxes: hero box, featured box, cards, the two closing boxes). No other radii. No pills.
* Borders: 1px `--border`. Controls use `--border-control`.
* Shadow: none in the page flow. Floating layers only (search dialog, feedback dialog, image zoom, the mobile menu panel): `0 12px 32px rgb(0 0 0 / .18)`.
* One step of elevation: `--surface` on `--ground`.

### 3.3 Type

Self hosted through Fontsource packages, version 5.3 (all SIL OFL 1.1, served unmodified):

| Role | Package | Weights | Token |
|---|---|---|---|
| Reading text | `@fontsource/charis-sil` | 400, 400 italic, 700 | `--font-text` |
| Interface, meta, tables | `@fontsource/sofia-sans` | 400, 600 | `--font-ui` |
| Headings, card titles | `@fontsource/sofia-sans-semi-condensed` | 700 | `--font-head` |
| Post title, home H1 | `@fontsource/sofia-sans-condensed` | 700 | `--font-display` |
| Code only | `@fontsource/commit-mono` | 400 | `--font-code` |
| Tamil fallback | `@fontsource/tiro-tamil` | 400 | inside `--font-text` |

```css
--font-text: 'Charis SIL', Charter, 'Bitstream Charter', 'Iowan Old Style', Georgia, 'Tiro Tamil', serif;
--font-ui: 'Sofia Sans', 'Helvetica Neue', Arial, sans-serif;
--font-head: 'Sofia Sans Semi Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif;
--font-display: 'Sofia Sans Condensed', 'Sofia Sans Semi Condensed', 'Arial Narrow', sans-serif;
--font-code: 'Commit Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
```

**Loading.**

* Import the per weight Fontsource CSS files from `Base.astro`. Remove the Google Fonts links.
* Set `vite: { build: { assetsInlineLimit: 0 } }` in `astro.config.mjs`. Without it Vite inlines small font subsets as `data:` URIs, which `font-src 'self'` blocks.
* Preload three files with `<link rel="preload" as="font" type="font/woff2" crossorigin>`, each href from `import url from '@fontsource/<package>/files/<file>.woff2?url'`: Charis SIL 400 latin, Sofia Sans Condensed 700 latin, Sofia Sans Semi Condensed 700 latin.
* Tiro Tamil gets a hand written `@font-face` with `unicode-range: U+0B80-0BFF` and `size-adjust: 88%`, so it downloads only on pages with Tamil text.
* Weight 500 is not loaded. Nothing may ask for it (map Astryx `--font-weight-medium` to 600).
* Code comments are not italic (no italic mono face is loaded).

**The scale. These are the only font sizes.** Each is a token; no other `font-size` appears in any stylesheet except `inherit` and `em` values inside prose.

| Token | Value | Use |
|---|---|---|
| `--fs-display` | `clamp(2.5rem, 1.6rem + 3.2vw, 3.75rem)`, line 1.0 | post title, home H1, page titles |
| `--fs-title` | `clamp(1.75rem, 1.4rem + 1.4vw, 2.25rem)`, line 1.12 | the featured title, ledger row titles |
| `--fs-h2` | 1.75rem (1.5rem under 640px), line 1.18 | section headings |
| `--fs-h3` | 1.3125rem, line 1.2 | sub headings, card titles, the header name |
| `--fs-lead` | 1.375rem (1.1875rem under 640px), line 1.42 | standfirst, the hero sentence |
| `--fs-body` | `clamp(1.09375rem, 1.02rem + 0.3vw, 1.15625rem)`, line 1.6 | prose |
| `--fs-small` | 1rem, line 1.5 | Charis: excerpts, summaries, ledger values |
| `--fs-meta` | 0.9375rem, line 1.5 | Sofia Sans: nav, meta, labels, tables, buttons, inputs |
| `--fs-caption` | 0.875rem | captions |
| `--fs-code` | 0.90625rem (0.84375rem under 640px), line 1.55 | code blocks; inline code is `0.88em` |

**Rules.**

* Mono only inside `code`, `pre`, `kbd`, `samp`. No uppercase labels anywhere.
* `font-variant-numeric: tabular-nums` on dates, counts and tables.
* `text-wrap: balance` on titles and headings, `text-wrap: pretty` on paragraphs.
* More space above a heading than below (`2.2em` above, `0.5em` below in prose).
* Dark theme body line height 1.62.
* **Typographic punctuation at display time.** Use the `smartypants` package (quotes and ellipses only, no dash conversion) through one helper, `smartPunctuation(text)`. Apply it to titles, excerpts and highlights where they are displayed, and to post bodies through the matching `marked` extension so code, `kbd` and attributes are skipped. Never apply it to `<title>`, meta tags, JSON-LD, the feeds or the search index. Source files stay untouched.
* **No widows on symbols.** At display time the spaces around a multiplication sign and the space before a dash in a title become no break spaces.

### 3.4 Space and the register

* 4px base: 4, 8, 12, 16, 20, 24, 32, 48, 56, 64, 96.
* Container: content width 1132px, gutters 24px (20px under 640px).
* Home bands sit 64px apart on desktop and 48px on phones. Card grid gap 24px.
* `--measure: 36.5rem` (about 67 characters, measured). `--wide: 51.25rem` (820px).
* `--register: 13rem; --register-gap: 3.5rem`. From 1160px every page except home uses this two column grid, and titles, summaries, tabs and text all start on the main column, so text begins at the same x on every page. The register column holds: on a post, the facts and the contents; on category and tag pages, the year and the dates; on About, the portrait and the ledger labels; on the 404, nothing.
* Inside the home boxes the label column is 6.5rem. From 720px to 1159px listing rows use 6.5rem for the date. No other label widths.

## 4. Shell (every page)

**Header.** Not pinned (`position: relative; z-index: 50`). One row, hairline below. Delete `--header-h`, the `scrolled` listener and every use of them. Set `scroll-padding-top: 24px`.

* Left: the name "Sudharsana Rajasekaran" as text in `--font-head` at `--fs-h3` (`--fs-small` under 480px). No monogram tile. It never truncates.
* Links in `--font-ui` 600 at `--fs-meta`: Writing, Engineering, Hackathons, About, Portfolio (external). No container around them.
* Current page: `aria-current`, ink colour and a 2px accent underline offset 6px. `/` marks Writing; category pages mark their category; a post marks its category; `/about` marks About.
* Right: Search, RSS, theme toggle. Search shows its word from 1100px and the key hint from 1280px on fine pointers; below that it is a 44px icon button.
* **Under 960px** the links collapse into the existing menu (button, `open` class, Escape, outside click). The header then holds the name, the Search icon and the menu button; RSS and the theme toggle move into the menu panel as its last row. The panel is `position: absolute; top: 100%`. Update the `noscript` block to match. This fits 320px.

**Footer.** Three columns from 900px, stacked below.

1. The colophon only, no self introduction: "Set in Charis SIL and Sofia Sans. Built with Astro. Requests come in through a K3s cluster at home, which also holds the database. The app runs on an ARM server in the cloud." then the link "How the cluster was built (2025)" to `/post/k3s-blog-architecture`. Keep the hosting sentences in one constant, `HOSTING_NOTE`, in `src/lib/site.ts`.
2. Sections with counts: Writing, Engineering, Hackathons, About. Hide a section with zero posts.
3. Elsewhere: Portfolio, GitHub, LinkedIn, RSS, Send feedback (the existing island, as a list link).

Last line: "© 2025 to {year} Sudharsana Rajasekaran" and the link "Privacy" to `/about#privacy`. The footer sits at the bottom of short pages.

**Consent.** Same gating, same ids (`cookie-consent`, `cookie-accept`, `cookie-decline`) and the same key (`cookieConsent`).

* Presentation: `<section aria-label="Analytics consent">` in the page flow, directly after the skip link and above the header. Not fixed, not modal, never over content. It scrolls away with the page and returns on the next page until answered.
* Text: "Allow Google Analytics and this site’s own log? Both stay off unless you say yes." then the link "What is collected" to `/about#privacy`. The strip names only what it controls; the Cloudflare page counter is described in the Privacy section. Two equal secondary buttons, 44px high: "Allow" and "No thanks".
* The detail lives in the Privacy section of the About page (section 7), which also holds the control to change the choice.

**Links: three roles.**

* **Inline** (prose, callouts, the colophon, topic lists, end matter): ink text, 1px accent underline, `text-underline-offset: 0.18em`.
* **Action** (a link that stands alone: Read the post, Watch the demo, All 10 posts, More about me, All writing, the hero text links): `--font-ui` 600, ink, 1px accent underline.
* **List** (every item in the group is a link: nav, text tabs, footer columns, breadcrumb, contents, card and row titles): no underline at rest; 1px accent underline on hover and focus.
* Hover on inline and action links: accent text, 2px underline.
* **Visited:** in ledgers only (category and tag pages, the hackathons table, Continue reading, the 404 list) a visited title drops to `--ink-2`. Home cards, the featured box and Selected work keep `--ink`.
* Standalone links and text buttons are at least 44px high under `(pointer: coarse)`. Stacked link lists have a row pitch of at least 28px.

**Browser surfaces.** `::selection` uses `--selection` behind `--ink`. `caret-color` and `accent-color` are the accent. `scrollbar-color: var(--border-control) transparent`. Placeholders are `--ink-3`. `theme-color` is `#f8fafd` and `#1a1f29` and follows the theme. Favicon: an ink `#182233` square with a 6px radius and the initials SR in Sofia Sans Condensed 700 in `#f8fafd`, rendered from the real font to PNG at 32, 180 and 192px under new file names; replace the neon cyan icon.

**Focus:** `outline: 2px solid var(--accent); outline-offset: 2px`. Keep the skip link.

**Motion.** None added. One hover response per element. Keep the global reduced motion rule and the view transition cross fade (off under reduced motion). The only thing that moves is the contents mark.

**Search island.** Quick links: All writing, Engineering, Hackathons, About, RSS feed, Portfolio. Result meta reads "Engineering, 9 min". Placeholder "Search posts". Empty text "No posts match." The key hint reads "Ctrl K" unless the platform is Apple (set after hydration). One frame, anchored `12vh` from the top so it does not jump; titles clamp to two lines; the hint row is hidden on touch. Accessibility: the input is a combobox (`role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant`), every option has an id, and a visually hidden `role="status"` reads the result count. The active option has a `--sunken` fill.

**Also in scope.** The home meta description: "Build logs by Sudharsana Rajasekaran, Staff Data Engineer: AI agents built with hackathon teams, an Android voice typing app, and self hosted infrastructure." The RSS channel title is the site name and its description is "First hand build logs by Sudharsana Rajasekaran." The `<title>` uses the tagline in sentence case.

## 5. Home page

The composition is fixed: seven bands in this order on one 1132px column. Keep every grid ratio and breakpoint listed here.

| Band | Layout to keep |
|---|---|
| Hero | two columns `minmax(0,1.35fr) minmax(0,0.85fr)`, gap 48px, one column at 1024px and below; a bordered box on the right |
| Featured box | two columns `minmax(0,1.02fr) minmax(0,1.12fr)`, text left, 16 by 9 picture right, one column at 900px and below |
| Archive head | heading left, 400px filter field right, a row of category filters |
| Card grid | three equal columns; two columns to 1024px; one under 640px; picture on top, text below |
| Closing band | two equal boxes, one column at 900px and below |
| Footer | see shell |

`archive-rows` and `feature-story` are test hooks. Keep them in the markup, never use them as CSS selectors, and never import a stylesheet from a page file (Astro would inline it and break a test); `labs.css` on the post page is the one exception.

**What the owner will notice has changed** (copy this list into the pull request): the grid backdrop, glow, name pill and green dot are gone; two hero buttons become one quiet button and two links; the 10, 7, 3 counters and six hashtags become four Selected work rows; corners go from 16 to 20px down to 10px; the copper accent becomes blue used sparingly; typefaces change; pills, hashtags and picture badges are gone; the portrait is fixed and square; dark diagram covers render as light drawings in the light theme.

**Hero, left.** Remove the grid backdrop, the glow, the pill, the dot and both buttons. Nothing sits above the H1.

1. H1, the kept tagline, in the display face: "Resolving dependencies, one idea at a time."
2. A lead sentence: "I'm Sudharsana Rajasekaran, a Staff Data Engineer. I build data platforms for a living. On my own time I build things and write up how they went: AI agents with hackathon teams, an Android voice typing app, and the cluster behind this site."
3. One secondary button, "About me" (`/about`), then two action links: "Portfolio" and "GitHub". No link to a post here; the featured box follows.

**Hero, right: the box becomes "Selected work".** A heading at `--fs-h3` ruled below with a hairline, then four label and value rows. Label column 6.5rem in `--font-ui` `--ink-3`; value in Charis at `--fs-small`. In each value only the name is the link (an action link); the rest is plain text. Rows describe what the linked post documents. The list lives in `src/lib/selected-work.ts` and uses frontmatter slugs, never file names.

| Label | Value (the linked name is in bold here) | Post slug |
|---|---|---|
| Hackathon | **HealthForce**, first place with a team of three at the Anthropic × Snowflake Intelligence at Work Hackathon | `healthforce-snowflake-anthropic-hackathon` |
| Android | **BabbleScribe**, private voice typing for Android | `babblescribe-private-voice-typing` |
| AI agents | **A text to SQL agent** for my chat app, built on two local models | `text-to-sql-agent` |
| Homelab | **The K3s cluster** behind this site | `k3s-blog-architecture` |

Foot line: the action link "All {n} posts" to `#latest`. A row whose slug does not resolve is skipped at run time. When no row resolves the box shows its heading and the foot line only; with no posts at all the box is not rendered. No statistics, no hashtags.

**Featured box.** In this order: the title in `--font-head` at `--fs-title`; one meta line in `--font-ui` (category, date, reading time, then the post's `badge` as plain text when it has one); the excerpt in Charis; the highlights as a plain three item list (default markers in `--ink-3`, a hairline above); the action link "Read the post"; and "Watch the demo" as a second action link when the post has a video. The picture has no overlay. The picture link is `tabindex="-1" aria-hidden="true"` so the box has one link to the post per control.

**Archive head.** No kicker. Heading "Writing". The filter field stays. Category filters become text tabs with counts ("All 10", "Engineering 7", "Hackathons 3"): links in a `<nav>` with `aria-current`, never ARIA tabs; counts carry hidden text ("7 posts"). The active tab is ink with a 2px accent underline. Hide categories with zero posts and remove the "Open source archive" link.

**Cards.** Keep the box, the picture and the grid. Under the picture, in this order: the title (`<h3><a>` with a stretched `::after`, so each card is one link; the focus ring shows on the card), the meta line ("Engineering, Dec 1, 2026, 5 min"), a three line excerpt in Charis, and "Demo video" as plain text when the post has one. When the badge is a result (it matches winner, place or finalist) it leads the meta line in ink 600: "1st Place Winner, Hackathons, Oct 23, 2026, 9 min". No hashtags, no arrow, no category pill, no other badge. Engagement counts appear only above zero. Hover: the title underlines; nothing else changes. The featured post also appears as a card (a test and PRODUCT.md require it). A lone card in the last row is left as it is.

**Pictures on cards and in the featured box.** Screenshots and photographs crop from the top. Diagrams (any `.svg` cover) fill the 16 by 9 frame with `object-fit: contain` on `--sunken` and render as light drawings in the light theme (section 6, Figures).

**Closing band, left: about.** Heading "About me". The portrait beside one paragraph, then one line of list links (Portfolio, GitHub, LinkedIn) and the action link "More about me" to `/about`. No label and value rows in this box.

* Portrait: a derived file, `public/assets/images/author-portrait-400.jpg`, a 400px square cropped from the original (source rectangle about x 170 to 620, y 40 to 490: head and shoulders), under 40 KB, in colour, no filter. Shown at 96px with a 6px radius, a 1px `--border`, explicit `width`, `height` and `aspect-ratio`, aligned to the top of the text, `alt=""`. The original file stays untouched.
* Paragraph: "Every post here is a first hand build log. If it describes a system, I built it, on my own or with a hackathon team, and it ran."

**Closing band, right: email.** Heading "New posts by email". One line: "A short email when a new post is published." The field and the Subscribe button (the one filled accent button on the page). The success message reads "Subscribed. You will get an email when the next post is published." Then "Browse by topic:" followed by the eight most used topics as inline links in a wrapping list (commas drawn with `::after`), and a disclosure "All {n} topics" with the rest. Order topics by count, then alphabetically.

**Topic names.** Display names come from a map in `src/lib/topics.ts`: ai AI, ai-agents AI agents, llm LLM, sql SQL, gcp GCP, k3s K3s, gitops GitOps, devops DevOps, android Android, typescript TypeScript, bigquery BigQuery, google-cloud Google Cloud, snowflake Snowflake, claude Claude, gemini Gemini, kubernetes Kubernetes, firebase Firebase, ollama Ollama. Any other tag: hyphens become spaces. As a page title the name takes a capital first letter. URLs keep the raw tag. No hash signs anywhere.

## 6. Post page

**Markup, one copy, in this order inside the article:** the header stack; then `<aside class="register">` holding `dl.facts` and `<details id="article-contents">`; then the key facts, the media and the body; then the end matter.

**From 1160px** the aside is placed by grid in column 1 (the register column), spanning from the header stack to the end of the body. Everything else is on the main column. Text measure `--measure`; wide blocks (cover, video, figures, code, tables, the playground) may run to `--wide`, sharing the text's left edge. Never set `overflow` on `html`, `body`, `main` or `article` (use `overflow-x: clip` if needed); it would break the sticky contents.

**Under 1160px** one centred column. The same `dl.facts` shows under the standfirst as a grid, two facts per line from 480px, so no fact is dropped. Contents follows as a closed disclosure.

**Header stack.** A breadcrumb (`<nav aria-label="Breadcrumb"><ol>`, plain list links: "Writing / Engineering"), the title in the display face (`max-width: var(--wide)`, `text-wrap: balance`; under 640px a title longer than 60 characters is set at 2rem), the standfirst at `--fs-lead`. No badges, no avatar, no like, comment or share buttons here. No title may run past 3 lines at 1440px or 4 at 390px.

**Facts (`dl.facts`).** Not a card. Rows stack: the label on its own line in `--font-ui` `--ink-3`, the value under it in `--font-ui` `--ink`, 12px padding, a hairline between rows, `overflow-wrap: anywhere`. A value that contains " · " is split into separate lines; middle dots are never printed. Rows, built by one pure function in `src/lib/facts.ts`:

* Written by: Sudharsana Rajasekaran (links to `/about`)
* Published: December 1, 2026 (a real `<time>`)
* Updated: only when the post has an `updated` date
* Reading time: 5 minutes
* Filed under: the category (link)
* Hackathon posts: Event (the text of `event` before the first " · "), Track (the rest of `event`, when there is any), then the `badge` under "Result" when it matches winner, place or finalist, otherwise under "Entry". A result is never inferred.
* Other posts: Platform (`event`) when present; the `badge` under "Status" when it reads as a status (coming soon, now on, released, available), otherwise under "Subject".

**Contents is the gauge.** The existing table of contents (`#article-contents` with its `ol a` links; keep those hooks), shown when the post has at least three sections.

* A 1px `--border` track runs down the left edge of the list. One element, `.gauge-mark` (2px wide, `--accent`), sits on the track and takes the top and height of the current link, moving over 150ms `cubic-bezier(.2,.8,.2,1)`; under reduced motion it jumps. No border on individual items.
* The current link is ink 600; links above it `--ink-2`; links below `--ink-3`.
* From 1160px: `position: sticky; top: 24px; max-height: calc(100dvh - 48px); overflow-y: auto; overscroll-behavior: contain`. The script keeps the current item in view by setting the list's `scrollTop`, never `scrollIntoView`.
* An inline script directly after the element sets `open` from `matchMedia('(min-width: 1160px)')` before paint; `post.ts` keeps the change listener. In `post.ts` use a header offset of 0 for the progress line and a current section threshold of 96px.
* The headings "Contents" and "Key facts" are set in `--font-ui` 600 at `--fs-meta`.

**Key facts.** The post's `highlights`, as a plain list on the main column under the standfirst at every width. Split an item on its first colon only when the colon sits before character 40; the key part is weight 600. Items without a key print plain. Split values on " · " into separate lines.

**Media.** The cover or the video follows the key facts, on a plate at the wide width.

* Video: the poster is a button that fills the plate. One control sits bottom left inside the image: `--surface`, 1px `--border-control`, 6px radius, 44px high, a drawn play icon and the words "Play the demo". On play the native player replaces the poster inside the same 16 by 9 box, with no layout shift. Keep `id="recording"`, `data-play-recording` and the lazy loading. The video always precedes the body.

**Playground.** The four interactive playgrounds move from above the article to after its introduction. The page splits the rendered HTML at the first `<h2`; when there is none the playground follows the whole body. Markup: `<div id="article-content">` holding `<div class="prose">` with the introduction, then the playground, then `<div class="prose">` with the rest. The playground is never a descendant of `.prose`. Its root sets its own type (`--font-ui` at `--fs-meta`) and a maximum width of `--wide`.

Rebuild the playgrounds' look in `labs.css` and `server/templates/interactive-widgets.ts` on the new tokens: one frame (`--sunken`, 1px border, 6px, 24px padding); no bordered box inside a bordered box; no kickers, stripes, dots, chips, arrows or fake waveform; scenario choices are secondary buttons, the selected one ink with a 2px accent underline; tabs are the text tabs without numbers; before and after panels are two columns divided by a hairline; nothing under `--fs-caption`. Keep every id and class the inline scripts use (`bf-*`, `hf-*`, `rs-*`, `sql-*`) and all behaviour. Delete the compat alias tokens once nothing reads them.

**Prose.**

* Family, size and line height are set on `.prose`. The Astryx leak is closed in `base.css` with `@layer reset { p, h1, h2, h3, h4, h5, h6, small { font: inherit; color: inherit; } }`. It sits in the same layer as the Astryx element rules with higher specificity, so it wins there and still loses to every component class. Never write an unlayered element reset. Every paragraph and heading outside prose therefore gets its own class rule.
* Paragraph gap `0.9em`, no indent.
* `h2` and `h3` in `--font-head`; `h4` is `--font-ui` 600 at `--fs-body`. Heading anchors hang in the left margin from 1160px and appear on hover or focus; below that they follow the heading text and stay visible in `--ink-3` on devices without hover.
* Lists: hanging markers in `--ink-3`.
* Blockquote: Charis italic, indented `1.5em`, `--ink-2`, no stripe.
* `hr`: a 1px `--border` line with `2.2em` above and below.
* Callouts keep their markup and labels (tests pin them). One quiet style: `--sunken` ground, 6px radius, 16px by 20px padding, `--fs-small` text, the title as a bold line in `--font-ui`, no stripe, no icon. Only the caution title takes `--warn`.
* Inline code: `--sunken`, 3px radius.
* Code blocks: `--sunken`, 1px border, 6px radius, padding 16px by 20px. Delete the window dots. The head shows the language as a quiet word in `--font-ui` `--ink-3` (the text stays as emitted; a test pins `SQL`) and a "Copy" text button that reads "Copied" for two seconds. Shiki keeps dual themes (tests pin `--shiki-light` and `--shiki-dark`) with two small custom theme objects whose colours are token references: text `var(--ink)`, comments `var(--ink-3)`, keywords `var(--accent)`, strings `var(--ok)`, the rest `var(--ink)` or `var(--ink-2)`.
* Tables: `--font-ui` at `--fs-meta`, tabular numerals, no outer box, 1px row rules, the header row in 600 with an ink rule below. Cells wrap at spaces only (`overflow-wrap: normal; word-break: normal`), never `nowrap`, with a column minimum of 9rem; the wrapper scrolls sideways and is emitted as `<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways">`.
* Figures: every image figure is a plate (`--sunken`, 1px border, 6px radius, 16px padding; 8px under 640px) with a left aligned caption in `--font-ui` `--ink-3` at `--fs-caption`. `markdown.ts` numbers every captioned figure from the first one: each gets `id="fig-N"` and its caption starts with a link "Fig. N." in ink 600. A figure without a caption is not numbered; the cover never is.
* Diagrams: any `.svg` figure or cover gets the class `is-diagram`. In the light theme it renders as a light drawing: `html[data-theme="light"] img.is-diagram { filter: invert(1) hue-rotate(180deg) saturate(.55); }`. No filter in the dark theme. The same rule applies inside the zoom dialog. Check each diagram once in both themes.
* Zoom: click to zoom stays. The dialog body scrolls in both directions and shows diagrams at `max(100%, 1100px)` wide; "Close image" stays fixed and is 44px.
* Transcript: `details.transcript` is a disclosure with hairlines above and below, the summary in `--font-ui` 600, timestamps in `--font-ui` with tabular numerals.
* Tamil: `markdown.ts` wraps runs of U+0B80 to U+0BFF in `<span lang="ta">`.
* End mark: `#article-content::after`, one 8px ink square after the last element.

**End matter, in this order.**

1. A meta row above a hairline. Left: "Published December 1, 2026 in Engineering." then "Topics: Android, speech to text, privacy." as inline links. Right: "Applaud" and "Copy link" as text buttons. Applaud, when pressed, reads "Applauded" in ink 600 with `aria-pressed="true"`; a count shows only above zero; a failure shows one line in `--warn`. Copy link reads "Copied" for two seconds and announces "Link copied" in a `role="status"`.
2. An author note, no box and no avatar: "Written by Sudharsana Rajasekaran, a Staff Data Engineer. I write up what I build and how it went." with the action link "More about me".
3. Email signup in one row: "Get the next post by email", field, Subscribe.
4. "Continue reading" (keep this exact heading, a test pins it): three ledger rows with title, date and a one line summary. No thumbnails.
5. Comments. Heading "Comments". With none: one line, "No comments yet. Leave the first one.", and the form. Hide the count, the sort control and the summary until there are at least two comments. The summary is titled "Summary of the comments, written by a local AI model", with the meta line "From {n} comments, updated Dec 1, 2026." and `aria-label="AI summary of the comments"`. Placeholder: "Write a comment". While loading show "Loading comments"; on failure show a message that names the problem. Pagination never smooth scrolls under reduced motion. Post comment and Send feedback are secondary buttons.

**Reading progress.** Keep it as a 2px accent line at the very top (`#reading-progress`).

## 7. Listing pages, About, 404

All of these use the register grid from 1160px.

**Category page (`/engineering`, `/category/...`).** A ledger, not the home grid.

* Head: breadcrumb, the title in the display face (one name per category: "Engineering", "Hackathons"), one sentence, then the same text tabs as the home archive.
* Sentences, also used as the meta descriptions: Engineering, "{n} build logs: apps, AI systems and the infrastructure behind my sites." Hackathons, "{n} hackathon builds, written up with what worked and what broke."
* Rows grouped by year. The year is an `h2` in the register column from 1160px (above its group below that). Each row: the date ("Dec 1", `--font-ui` `--ink-3`, tabular) in the date column, then the title in `--font-head` at `--fs-h2` (`--fs-h3` under 640px), a one or two line summary in Charis at `--fs-small`, and the reading time as meta. Under 720px the date sits above the title. One link per row.
* An unknown category is a 404.

**Hackathons page.** The same head, then:

* **From 720px:** a real table with a visually hidden caption "Hackathon builds" and columns Date, Event, Build, Entry, Demo. Event is the text of `event` before the first " · ". Build is the title and a one line summary, linked. Entry lists, each on its own line: a `badge` that matches winner, place or finalist first, in ink 600; then the rest of `event` after the first " · "; then any other `badge` unless it only repeats the track. A row with none of these keeps an empty cell. Demo reads "Watch" with an accessible name that includes the build ("Watch the HealthForce demo").
* **Under 720px** the table is not rendered: the same entries are ledger rows with one meta line (the event, the result when there is one, and "Watch the demo").
* Rename the category label from "Hackathon Builds & Wins" to "Hackathons".

**Tag page.** The same ledger rows. Title: the topic name in the display face, then "1 post on this topic." or "{n} posts on this topic." and the action link "All writing". Use `Astro.params` as given and never call `decodeURIComponent` on it (today `/tag/%25` returns a 500). A tag with no posts is a 404. The tag must be escaped at every sink (title, meta, JSON-LD, body).

**About page (`/about`, new, in the nav).** In this order:

1. Title "About". The portrait (the same derived file) at 200px, `alt="Illustrated portrait of Sudharsana Rajasekaran"`, in the register column from 1160px.
2. "I'm Sudharsana Rajasekaran, a Staff Data Engineer. I build data platforms for a living. Outside of work I build things and write them up here: AI agents with hackathon teams, an Android app for private voice typing, and the cluster this blog is served through."
3. "Everything on this site is a first hand build log. If a post describes a system, I built it, on my own or with a hackathon team, and it ran."
4. A ledger of label and value rows (labels in the register column from 1160px), with these exact rows:
   * Elsewhere: Portfolio (sudharsana.dev), GitHub (sudhan30), LinkedIn (sudharsanarajasekaran), RSS.
   * Work: "Staff Data Engineer. I build data platforms." Plain text, no link.
   * Hackathons: HealthForce, first place with a team of three at the Anthropic × Snowflake Intelligence at Work Hackathon (`healthforce-snowflake-anthropic-hackathon`); Recall Storm, Gemini 4 Argon (`recall-storm-gemini-hackathon`); Hearth, Google Cloud Agents for Impact 2026 (`hearth-housing-navigator-hackathon`).
   * Android: BabbleScribe: why I built it (`why-i-built-babblescribe`) and how it works (`babblescribe-private-voice-typing`).
   * AI systems: a chat system with memory and search (`building-ai-chat-system`); a text to SQL agent for it (`text-to-sql-agent`).
   * Infrastructure: the K3s cluster behind this blog (`k3s-blog-architecture`); moving the portfolio to Firebase (`my-cloud-site`); two sites, two paths (`two-sites-two-paths`).
5. "Short bio", a paragraph to copy: "Sudharsana Rajasekaran is a Staff Data Engineer who builds data platforms, AI agents and self hosted infrastructure, and writes first hand build logs at blog.sudharsana.dev."
6. **Privacy** (`id="privacy"`). Label and value rows:
   * Google Analytics: only with your OK. IP addresses are anonymised.
   * This site's own log: only with your OK. Pages viewed, the referring page, links clicked, scroll depth, time on page, browser and window size, under a random ID stored in this browser.
   * Cloudflare Web Analytics: a page counter without cookies, added by the network in front of this site. It loads on every visit. (Confirmed on 2026-12-01: the network adds the beacon for browser requests, before any choice.)
   * Likes and comments: a random ID and the name you choose are kept in this browser.
   * Then the current state ("Analytics are on." or "Analytics are off.") and one secondary button to change it. Turning analytics off after they were on writes `declined`, removes `blog_user_id` and `blog_session_id`, expires the `_ga` cookies, sets `window['ga-disable-G-F2C1BRDZDW'] = true` and reloads the page, so nothing keeps running.
7. Colophon: the typefaces and their licences, Astro, and the hosting note with "as of December 2026".

No employer, city or years of experience: they are not recorded anywhere and must not be invented.

**404.** Keep the status and the strings the tests pin ("Page not found", a link to `/#latest`, the canonical). No numeral. The heading "Page not found" in the display face, then the line "This dependency did not resolve." with the requested path in `code` (`Astro.originPathname`, decoded inside try and catch, escaped), a Search button, the action link "All writing", and the five newest posts as ledger rows.

## 8. Islands and Astryx

On `[data-astryx-theme]`, in `base.css`:

* Fonts: `--font-family-body: var(--font-ui); --font-family-heading: var(--font-head); --font-family-code: var(--font-code); --font-weight-medium: 600`.
* Size and shape: `--radius-element: 6px; --radius-container: 6px; --radius-page: 6px; --radius-inner: 3px; --radius-full: 6px` (restore a full radius only on a spinner if it squares off); `--size-element-sm: 32px; --size-element-md: 40px; --size-element-lg: 40px` (all 44px under `(pointer: coarse)`); `--text-body-size` and `--text-label-size: 0.9375rem`, left at 1rem under `(pointer: coarse)`.
* Colour: `--color-background-body: var(--ground)`; `--color-background-card`, `-popover` and `-surface: var(--surface)`; `--color-background-muted: var(--sunken)`; `--color-text-primary: var(--ink)`; `-secondary: var(--ink-2)`; `-disabled: var(--ink-3)`; `-error: var(--warn)`; `-success: var(--ok)`; `--color-border: var(--border)`; `--color-border-emphasized: var(--border-control)`; `--color-accent: var(--accent)`; `--color-accent-hover: var(--accent-hover)`; `--color-on-accent: var(--on-accent)`.
* Focus and depth: `--focus-outline-color: var(--accent); --focus-outline-width: 2px; --focus-outline-offset: 2px`; the three shadow tokens map to the one floating shadow.

**States.**

* Secondary button: rest `--surface` with a `--border-control` edge; hover the edge goes to `--ink`; pressed `--sunken`; disabled `--surface`, `--border`, text `--ink-3`, no opacity change; loading keeps its width.
* Primary exists once per page: Subscribe.
* Fields: `--surface`, `--border-control`, 6px; an error shows a `--warn` border and a message that names the problem and the fix; success messages use `--ok`.
* Comment thread: the name in `--font-ui` 600, the date as meta, the body in Charis at `--fs-small`; like is a text button; pagination uses secondary buttons.

## 9. Copy rules

* One name per thing: "Writing" (the archive), "Engineering", "Hackathons", "Comments", "Portfolio".
* One introduction per page. The name and role are stated once.
* Retire: "deep dive", "System Specs", "At a Glance", "Explore", "Stay Updated", "No noise. Just", "Next up", "Reader Pulse", "Applause · 0".
* Sentence case. First person where the author speaks. No arrows or middle dots as decoration. No dashes used as separators in interface copy.
* Hackathon builds were team efforts: never word one as a solo build.
* Dates: "Dec 1, 2026" in cards and rows, "December 1, 2026" on a post. Helpers `dateShort` and `dateLong` format with `timeZone: 'UTC'`.
* Post titles, excerpts and bodies are the owner's writing and are not edited, except the BabbleScribe image references and their alt text. Display transforms (punctuation, no break spaces, splitting frontmatter values) are not edits.

## 10. BabbleScribe pictures

Fresh renders of the current app (version 0.33.2, green look, invented notes) are in `~/Desktop/babblescribe-current-screens/`. Build three composites and commit them under new file names (static files cache for a day):

| File | Content | Used by |
|---|---|---|
| `public/assets/images/babblescribe/app-screens-2026-12.png` | Home, the first run choice, Notes, and Notes in the dark theme, side by side | first figure of the technical post |
| `public/assets/images/babblescribe/floating-mic-2026-12.png` | the floating mic in each state: recording, transcribing, polishing, done, error | cover and second figure of the technical post |
| `public/assets/images/babblescribe/story-cover-2026-12.png` | Home, the Share audio sheet and a note, side by side | cover of the story post |

Each is 16 by 9, 2400px wide at most, screens with a 1px border and 28px corner radius on a `#edf2f6` plate, under 600 KB. A cover in frontmatter and its use in the body must be the identical path string. Update the alt text (the app says Notes now, not History). Keep `screens.png` and `pill.png` in place for this release (they are live link previews). Record each new picture's origin with the design tool's provenance command.

## 11. Accessibility, performance, security

* WCAG 2.2 AA throughout. Visible focus everywhere. 44px touch targets. A semantic `dl` for facts, a real `table` with `scope` and a caption, `aria-current` in the nav, the tabs and the contents, the skip link kept.
* No sideways overflow at 320px on any page. Usable at 200% zoom.
* Reduced motion honoured everywhere.
* Fonts are served from the site's own origin. Remove the two Google Fonts hosts and the unused cdnjs host from the Content Security Policy in `server/middleware/security.ts`, add `object-src 'none'`, and set `X-XSS-Protection: 0` (security audit, 2026-12-01).
* No new client storage. Read state uses `:visited` only.
* Every value that comes from a URL (tag, category, search query, the 404 path) is escaped at the sink, and a bad percent sequence never returns a 500.

## 12. Tests

**Keep all nine existing tests green.** They pin: `<section class="feature-story"` and its link; the order of post links after the first `archive-rows`; on a filtered page, that no link to a non matching post appears anywhere in the HTML; `name="robots" content="noindex, follow"`; "1 article matching"; `href="/?category=engineering#latest">Clear search`; "No articles matching"; heading ids with `class="prose-heading"` and `class="heading-anchor" href="#id"`; `<figure class="code-block" data-lang="sql">`, `<span class="code-block-lang">SQL</span>`, `--shiki-light:` and `--shiki-dark:`; `<aside class="callout callout-important" role="note">` and `<p class="callout-title">Key Decision</p>`; "Continue reading" and a related link; on missing pages the canonical, "Page not found" and `href="/#latest"`. `renderMarkdown(content)` keeps its one argument signature and its return shape. Every new helper tolerates a post with only title, date, category, slug and tags.

**Add unit tests (bun) for each new pure function and page:**

* the facts builder (hackathon and other labels, the result, status and subject rules, missing fields, splitting on " · ");
* the selected work resolver, plus a test that reads the real `content/posts` and fails if any slug named in Selected work, the footer link or the About ledger does not resolve;
* topic names (the map, hyphens, title casing, ordering) and both date formats under `TZ=America/Los_Angeles`;
* `smartPunctuation`: an apostrophe inside a word, quotes, an ellipsis, and that code is untouched;
* figure numbering (none with one figure, ids and numbers with two, the cover excluded) and the Tamil span;
* a hostile tag (`"><script>alert(1)</script>`): the response is a 404 and the raw string never appears in the HTML; `/tag/100%25` and `/category/%25` return 404, not 500; the 404 page echoes a hostile path escaped;
* `/about` returns 200, the nav marks it current, and it never names an employer;
* a category with zero posts is not linked from the home page or the footer;
* the folded facts markup contains every value the register shows.

**Add a local check script, `scripts/visual-check.mjs`** (not part of CI; `playwright-core` with a `CHROME` path, plus `axe-core`). On a built site it:

* loads all ten posts and asserts: the computed `font-family` of `.prose p`, `.prose li` and `.prose blockquote p` starts with Charis SIL after `document.fonts.ready`; paragraph and list sizes are equal and at least 17px; the median line is under 80 characters at 1440px; no title exceeds 3 lines at 1440px or 4 at 390px;
* asserts no sideways overflow at 320, 390, 820, 960 and 1160px on home, a post per category, Engineering, Hackathons, a tag page, About and the 404;
* asserts no element uses a mono face outside `code`, `pre`, `kbd` and `samp`, playgrounds and the transcript included;
* runs axe-core on those pages in both themes and fails on any serious or critical finding;
* clicks one control in each playground and asserts the page responds;
* tabs through each page once and fails on a stop with no visible outline.

## 13. Out of scope

* Rewriting posts or their titles.
* Curating 37 tags down to a short topic list (editorial work for the owner).
* Replacing the illustrated portrait (needs a real photograph from the owner).
* Removing Astryx, or changing how comments, likes and the newsletter work.
* Redrawing the architecture diagrams.
* Whether the Cloudflare beacon should load before a choice (a question for the owner; the consent text makes no claim about it).

## 14. Build order

0. **Baseline.** Tag `pre-register-redesign`. Commit this spec, the review notes and the design context so every worktree has them.
1. **Foundation**, in sequence, every commit building with the tests green.
   * Tooling: the Vite inline limit; the font packages, `smartypants`, `marked-smartypants`, `playwright-core` and `axe-core` (only Foundation edits `package.json` and `bun.lock`); a `typecheck` script (`tsc --noEmit -p .`) with the one existing error fixed; the CI test step becomes `bun test tests/`.
   * Move the existing rules verbatim into partials, all imported from `Base.astro` in this order: `tokens.css`, `legacy-tokens.css`, `base.css`, `shell.css`, `components.css`, `home.css`, `listing.css`, `post.css`, `prose.css`, `islands.css` (`labs.css` stays on the post page). Zero visual change at this step.
   * New tokens, fonts, the layer reset, the Astryx overrides, the CSP edit. Old token names stay as aliases in `legacy-tokens.css` so pages not yet rebuilt still render.
   * Header, footer, consent, browser surfaces, favicon.
   * Shared primitives in `components.css` with Astro components `LabelRows`, `LedgerRow`, `TextTabs`, `MetaLine`, `Breadcrumb`, `EmptyNote`.
   * Helpers with tests in `src/lib/format.ts`, `facts.ts`, `selected-work.ts`, `topics.ts`, `punctuation.ts`; `server/lib/posts.ts` gets one `name` per category (old fields kept as aliases) and `updated`; the counts rule in `src/scripts/site.ts`; the feeds; the portrait derivative; the nav About link with a stub `about.astro`.
   * Freeze the class and component contract, then cut worktrees.
2. **Six packages in parallel**, each in its own git worktree, each touching only its own files.
   * **Home:** `src/pages/index.astro`, `FeaturedPost.astro`, `PostCard.astro`, `Engagement.astro`, `home.css`, `tests/home.test.ts`.
   * **Post:** `src/pages/post/[slug].astro`, `RelatedPosts.astro`, `src/scripts/post.ts`, `server/lib/markdown.ts`, `post.css`, `prose.css`, `tests/post.test.ts`; deletes `CategoryBadge.astro`.
   * **Playgrounds:** `server/templates/interactive-widgets.ts`, `labs.css`.
   * **Listing:** `CategoryPage.astro`, `src/pages/category/`, `src/pages/tag/`, `404.astro`, `about.astro`, `engineering.astro`, `hackathons.astro`, `open-source.astro`, `listing.css`, `tests/listing.test.ts`; deletes `PostRow.astro`, `HackathonCard.astro`, `OssCard.astro`.
   * **Islands:** everything in `src/components/react/`, `islands.css`, `tests/islands.test.ts`.
   * **Pictures and checks:** the two BabbleScribe posts (image references and alt text only), `public/assets/images/babblescribe/`, and `scripts/visual-check.mjs`.
   * Nobody edits `tests/featured-home.test.ts`, `Base.astro`, `src/lib/`, `server/lib/posts.ts`, `src/scripts/site.ts`, or the tokens, base, shell and components partials. A needed change is reported, not made.
3. **Integrate** in this order, running the build, all tests, the typecheck and the check script after each merge: Pictures and checks, Islands, Listing, Home, Playgrounds, Post. Then delete `legacy-tokens.css`, `ArchiveNavigation.tsx` and dead rules, and confirm no old token name remains.
4. **Inspect once, in a batch:** home, the Hearth post, the text to SQL post, the story post, Engineering, Hackathons, a tag page, About, the 404, the search dialog open, the menu open, a post with three mocked comments and a summary, and a first visit with the consent prompt; at 320, 390, 820, 960, 1160, 1366 by 768 and 1440; in both themes; plus one pass each with scripts off and with reduced motion. Review ledgers in a private window (the owner's browser has every post in its history). Fixes in one batch, one confirming round.
5. **Finish:** the finish review, design documentation (`DESIGN.md` and its sidecar, the stale lines in `PRODUCT.md`), pull request, deploy by the current runbook with the previous image kept for rollback, then check live: fonts return 200 with the immutable cache header, the CSP has no Google hosts, the colophon link returns 200.

## 15. Decisions after review

* The consent strip names only what it controls (Google Analytics and the site's own log), not the Cloudflare counter.
* Astryx stays in the islands; a native rework was rejected.
* Continue reading rows use the brief ledger row, with a title at the h3 size.
* The Work row was removed from About: it repeated the page's first sentence.
* Table regions are numbered when a post has several.
* The hackathons phone rows and the table summary rules stay as built.
* The footer colophon paragraph is omitted on About, which prints the full colophon in its body.
* The reader id is created only on a like or a comment.
* Ledger titles are 28px from 640px and 21px below; brief rows are 21px at every width.
* The hackathons table shows from 1024px; below that the page uses ledger rows.
* A tag page has no breadcrumb.
* Key facts with one value line print as a run in a sentence.
* Under 480px each fact is one row with the label beside the value.
* The contents list is open in the HTML and closed by script under 1160px.
* The BabbleScribe pictures have a transparent ground, so the page paints the plate.
* Pages without a raster cover share a default picture card (`/og-2026-12.png`).
* Tab counts follow a search.
* One Cloudflare row covers the page counter and the bot check.
* Category alias addresses redirect to the canonical address.
* The footer is one column under 480px, two from 480 to 899px (the colophon across both) and three from 900px.
* The tag page decodes the raw address segment once (Astro decodes a percent sign twice): /tag/%2561ndroid is a 404 and /tag/c%2B%2B resolves a tag named c++.
* The hackathons table summary wraps to at most two lines.
* Every captioned figure is numbered, from the first one.
* Key facts use the stacked label rows (a lead is the label, each value line prints on its own line with its first letter in upper case); items without a lead follow as one plain list. This replaces the run in a sentence.
* The search match tint is a mix of the accent, not a second hue. Ledger titles are capped at the reading measure on every page.
* The hackathons table has one Entry column (result first, then track and entry lines), so no row shows an empty cell.
* The home author box carries the name and role with a Writes row and an Elsewhere row, in the Selected work grammar (design finish review).
* A display name is generated only when a reader starts a comment.
