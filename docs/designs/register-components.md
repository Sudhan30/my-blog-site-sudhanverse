# Register: frozen component and class contract

Status: frozen after Foundation. Spec: `docs/designs/register-redesign.md`. A needed change to anything below is reported to the integrator, not made in a package.

## 1. Tokens (`src/styles/tokens.css`, on `:root` and `[data-astryx-theme]`)

* **Colour** (`light-dark()` pairs): `--ground --surface --sunken --border --border-control --ink --ink-2 --ink-3 --accent --accent-hover --on-accent --selection --mark --warn --ok`. **Scrims:** `--scrim` (a pair, behind dialogs) and `--scrim-strong` (one value, behind the image zoom).
* **Shape and depth:** `--r-sm` 3px, `--r` 6px, `--r-lg` 10px (home boxes only), `--shadow-float` (floating layers only).
* **Families:** `--font-text` (Charis SIL, reading), `--font-ui` (Sofia Sans, then Tiro Tamil before the generic family, so Tamil in interface text has one face on every platform; the face downloads only where Tamil text exists), `--font-head` (Semi Condensed 700), `--font-display` (Condensed 700), `--font-code` (code only).
* **Type scale, the only font sizes:** `--fs-display --fs-display-long --fs-title --fs-h2 --fs-h3 --fs-lead --fs-body --fs-small --fs-meta --fs-caption --fs-code`. Line heights: `--lh-display --lh-title --lh-h2 --lh-h3 --lh-lead --lh-body --lh-small --lh-meta --lh-caption --lh-code`. `--fs-h2 --fs-lead --fs-code --gutter --band-gap` change under 640px inside tokens.css.
* **Space:** `--space-1` 4px, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-8` 32, `-12` 48, `-14` 56, `-16` 64, `-24` 96 (named by quarter px).
* **Layout:** `--content-width` 1132px, `--gutter` 24px (20px under 640px), `--container`, `--band-gap`, `--card-gap`, `--measure` 36.5rem, `--measure-small` 32rem, `--wide` 51.25rem, `--register` 13rem, `--register-gap` 3.5rem, `--label-col` 6.5rem.
* **Measure.** 16px Charis on `--measure` (36.5rem) runs about 80 characters. Use `--measure-small` (32rem, about 74 characters) for 16px text blocks. `.text-small` and `.ledger-summary` use it.
* The old token names and `legacy-tokens.css` are gone. `--header-h` no longer exists.

## 2. Utility classes (`base.css`)

* **Links, three roles.** `.link-inline` (ink, 1px accent underline), `.link-action` (Sofia Sans 600, same underline), `.link-list` (no underline at rest, 1px accent underline on hover and focus). Every rebuilt link carries one. Hover rules sit inside `@media (hover: hover)` (links, buttons, nav, footer, tabs, ledger rows); `:focus-visible` and `:active` stay outside, so a tapped control on touch never keeps its hover look. Inside a sentence use `.link-action.in-text`; a standalone action link uses `.link-action` alone, is `--fs-meta` on every page, and is 44px high on touch. `.in-text` stays inline on touch (same line pitch) and grows its hit area with a 45px high `::after`. The header name and the footer colophon links are 44px on touch too. An unclassed `<a>` has no underline (`a { color: inherit; text-decoration: none }` in `base.css`). `code, kbd, samp, pre` take `--font-code` in an unlayered rule.
* **Visited:** `.ledger a:visited` and `.ledger a:visited .ledger-title` drop to `--ink-2`. Give the title element `.ledger-title`.
* **Buttons:** `.btn` plus one of `.btn-secondary` (default look), `.btn-primary` (Subscribe only, once per page), `.btn-text`. 40px high, 44px under `(pointer: coarse)`.
* `.visually-hidden`, `.container` (max `--container`, `padding-inline: var(--gutter)`), `.skip-link`.
* Focus: 2px `--accent` outline, offset 2px. `html { scroll-padding-top: 24px }`. The header is not pinned.
* Layer reset: `p, h1..h6, small { font: inherit; color: inherit }` in `@layer reset`. Every paragraph and heading outside `.prose` needs its own class rule for size and face.

### Layout and type utilities (`components.css`)

* `.page`: the vertical frame. Every page except home wraps its content in `.container.page`. It has no bottom padding; the footer's own top margin gives the gap. `.title-display + .lead` has a 24px top margin on every page.
* `.register-grid`: from 1160px a 13rem column plus the main column; children sit on the main column unless they carry `.register-side`. One column below 1160px.
* `.register-offset`: moves a lone block onto the main column from 1160px, without a grid. It is declared after the type utilities, so it may share an element with `.lead`, `.text-small` and the titles (their `margin: 0` no longer resets it).
* `.title-display`: the page title. `.title-display.is-long` on a title longer than 60 characters (28px at 320px to 32px from about 390px, via `--fs-display-long`). `.title-section`: an h2 outside prose. `.title-sub`: a card title or box heading. `.title-label`: "Contents" and "Key facts" headings.
* `.lead`: the standfirst, the hero sentence and the category sentence. `.text-small`: excerpts and summaries, capped at `--measure-small`.
* `.inline-list`: a list that reads as a sentence, commas drawn between items. It is `display: inline`; set `display: block` on the list when it must behave as a block.
* Overflow guard: `.title-display`, `.breadcrumb li` and `.ledger-title` use `overflow-wrap: break-word`, so one very long word wraps at 320px.
* `.field`: a native text field (the home archive filter). 40px high, 44px on touch.
* `img.is-diagram`: svg covers and figures; inverted to a light drawing in the light theme.

Rules: packages never redefine these classes. A page title is always `.title-display`. Section headings (h2 outside prose) are always `.title-section`. Card titles and box headings are `.title-sub`. "Contents" and "Key facts" headings are `.title-label`. The standfirst, the hero sentence and the category sentence are `.lead`. Excerpts and summaries are `.text-small`. Every page except home uses `.container.page` and, from 1160px, puts its text on the main column with `.register-grid` or `.register-offset`. Svg covers and figures carry `is-diagram`.

## 3. Shared components (`src/components/`, styles in `components.css`)

| Component | Props | Renders |
|---|---|---|
| `LabelRows.astro` | `rows?: {label, lines?: string[], href?, datetime?}[]`, `width?: 'register' \| 'label'` (13rem or 6.5rem, default label), `layout?: 'side' \| 'stacked'` (default side), `class?`. Default slot takes extra `<div class="label-row"><dt>..</dt><dd>..</dd></div>` rows. | `<dl class="label-rows label-rows-{layout} label-rows-{width}">` with `.label-row`, `dt`, `dd`, `.label-line` (one per line). Side layout puts the value in Charis `--fs-small`; stacked puts the label above a Sofia Sans value (the facts). Side layout goes two columns from 720px with a 24px gap. `width="register"` is a 6.5rem label column from 720px to 1159px, and from 1160px it is `--register` (13rem) with `--register-gap` (3.5rem), so values start at the same x as the register grid's main column and the `ul.ledger-register` titles. |
| `LedgerRow.astro` | `post: {slug, title, date, excerpt?, readTime?}`, `dateStyle?: 'day' \| 'short'` (default day, "Dec 1"), `summary?: boolean` (default true), `lines?: 1 | 2` (summary clamp, default 2; 1 adds `ledger-row-brief`, for Continue reading), `meta?: string` (text before the reading time). | `<li class="ledger-row"><a class="ledger-link" href="/post/slug"><time class="ledger-date"><span class="ledger-body"><span class="ledger-title"> <span class="ledger-summary"> <span class="ledger-meta">`. One link per row. Put it in `<ul class="ledger">`; add `ledger-register` to the `<ul>` on category and tag pages so dates sit in the 13rem register column from 1160px. Title is 28px from 640px and 21px below; the brief variant (`lines={1}`) is 21px at every width, so related rows do not outrank their section heading. The title goes through `displayText`; the summary goes through `smartPunctuation` (no no break spaces around the multiplication sign in running text), then `summaryText(text, max)`: cut at the last word boundary at or before 140 characters (72 for `lines={1}`) with a real ellipsis, never inside a word, never punctuation before the ellipsis. The CSS clamp stays as a guard and allows one more line under 720px (three, or two for the brief variant). The title is capped at `--measure` (so it wraps at the same width on every page) and balanced; the summary is capped at `--measure-small`. |
| `TextTabs.astro` | `tabs: {href, label, count?, current?}[]`, `label: string` (nav aria-label), `unit?: string` (hidden text after a count, default "posts"), `unitOne?: string` (for a count of 1, default "post"). | `<nav class="text-tabs"><ul><li><a aria-current="page"><span class="text-tab-label">Label</span> <span class="text-tab-count">9<span class="visually-hidden"> posts</span></span>`. A real space sits between the label and the count span, so the accessible name reads "All 10 posts". A count of 0 or undefined prints nothing. |
| `MetaLine.astro` | `parts: (string \| {text, datetime?, strong?} \| falsy)[]`, `class?`. | `<p class="meta-line">` of spans, `<time>` or `<strong class="meta-strong">` (full ink, 600, for a lead fact), joined by a printed ", ". A part whose text is 24 characters or fewer carries `meta-part-short` (`white-space: nowrap`), so a date or a reading time never splits across lines; longer parts wrap between words. Renders nothing when empty. |
| `Breadcrumb.astro` | `items: {label, href?}[]`. An item with an href is a link; a last item without one is the current page (span, aria-current=page). | `<nav aria-label="Breadcrumb"><ol class="breadcrumb"><li>` with a drawn "/" between items. |
| `EmptyNote.astro` | `class?`; sentence in the slot. | `<p class="empty-note">`. |

Shell classes (owned by Foundation, not for packages to restyle): `.consent`, `.site-header`, `.site-name`, `.main-nav`, `.nav-list`, `.nav-link`, `.menu-extras`, `.header-actions`, `.icon-btn`, `.site-footer`, `.footer-*`. The search island's trigger must keep the classes `.cmd-trigger`, `.cmd-trigger-label` and `.kbd-hint`; the header CSS shows the word from 1100px and the key hint from 1280px on fine pointers, and the trigger is a 44px icon button below that.

## 4. Helpers (`src/lib/`, all tolerate a post with only title, date, category, slug and tags)

* `format.ts`: `summaryText(text, max)` (see LedgerRow), `dateShort(d) -> "Dec 1, 2026"`, `dateLong(d) -> "December 1, 2026"`, `dateDay(d) -> "Dec 1"`, `dateYear(d) -> "2026"`, `dateIso(d) -> "2026-12-01"` (all UTC; a bad date gives `''`), `readingMinutes(post) -> number`, `readingTime(post, 'short' \| 'long') -> "5 min" \| "5 minutes"`.
* `facts.ts`: `postFacts(post) -> Fact[]` where `Fact = {label, lines: string[], href?, datetime?}` in spec section 6 order; `splitLines(value)` (splits on " · "); `isResultBadge(badge)`; `isStatusBadge(badge)`; `splitHighlight(text) -> {key: string \| null, lines: string[]}` (first colon only when before character 40). Feed `postFacts` to `<LabelRows layout="stacked" rows={...}>`.
* `selected-work.ts`: `SELECTED_WORK` (four rows `{label, slug, name, rest}`: `name` is the bold link, `rest` is plain text after it), `resolveSelectedWork(posts, rows?) -> (row & {href})[]` skips rows whose slug is not in `posts`.
* `topics.ts`: `topicName(tag)` (map, else hyphens to spaces), `topicTitle(tag)` (capital first letter), `orderTopics(counts) -> string[]` (count descending, then alphabetical), `TOPIC_NAME_MAP`.
* `punctuation.ts`: `smartPunctuation(text)` (quotes and ellipses only, real characters, skips code), `noBreakSymbols(text)` (no break spaces around "×" and before a dash), `displayText(text)` (both). `displayText` is for titles; `smartPunctuation` is for sentences (standfirsts, excerpts, summaries, highlights, table cells). After a bound dash, `noBreakSymbols` also binds a following word of one or two letters to the next word, so a title never ends a line with a lone "A". Display time only; never for `<title>`, meta, JSON-LD, feeds or the search index.
* `site.ts` additions: `HOSTING_NOTE`, `COLOPHON_FONTS`, `COLOPHON_POST`, `SOCIAL`, `HOME_DESCRIPTION` (use it as the home meta description), `RSS_DESCRIPTION`, `ABOUT_LEDGER` (the exact About rows: `{label, items: {parts: (string \| {text, href? \| slug?, external?})[]}[]}[]`, one item per line, strings and links in reading order; a `slug` link goes to `/post/{slug}`), `TAGLINE` (sentence case), `SITE_NAME`. The old `fmtShort`, `fmtFull`, `CATEGORY_ICON`, `isWinner` and numeric `readingTime` were removed; use `format.ts`.
* `server/lib/posts.ts`: `CATEGORY_META[id]` has `name` ("Engineering", "Hackathons", "Open source") with `label`, `shortLabel` and `title` as aliases of it; `sentence` (with "{n}") and `describeCategory(id, count)` for the page sentence and meta description (open source makes no claim: "Nothing here yet." for 0, "1 post about open source work.", "{n} posts about open source work."); `description` is the sentence with "{n}" replaced by "The" (old callers only); `kicker` is `''`. `Post.updated?` is an ISO date from frontmatter.

## 5. Consent global

`window.__analyticsConsent = { get(): 'accepted' | 'declined' | null, set(value: 'accepted' | 'declined') }`, defined by the inline script directly after the consent strip. Key `cookieConsent`; ids `cookie-consent`, `cookie-accept`, `cookie-decline`. `set('accepted')` writes the key and reloads. `set('declined')` after an earlier `'accepted'` writes the key, removes `blog_user_id` (localStorage) and `blog_session_id` (sessionStorage), expires the `_ga` cookies, sets `window['ga-disable-G-F2C1BRDZDW'] = true` and reloads; with no earlier acceptance it only writes the key. Google Analytics and the in house log load only after Allow; the Cloudflare page counter is added by the network and is not controlled here. A `storage` event from another tab that withdraws consent stops analytics in every running tab (flag set, queue emptied, reload). The strip follows a choice made elsewhere: the same `storage` listener and a `pageshow` listener (persisted pages) set the strip's `hidden` from the stored value. The About page's Privacy section calls this and shows the state from `get()`.

## 6. Header, footer and other fixed behaviour

* Header nav marks: `/` Writing; `/engineering` and `/category/engineering` and an engineering post mark Engineering; the same for Hackathons; `/about` marks About. Under 960px the links, RSS and the theme toggle live in `#main-nav` (opened by `#mobile-menu-btn`); a second theme button `#theme-toggle-menu` sits in the panel. Both toggles are named "Dark theme" and carry `aria-pressed`, true when the dark theme is on; `site.ts` keeps it in step on load, on every click and on a system theme change (the boot script fires `blog-theme`). `Base.astro` uses `/og-2026-12.png` (with `og:image:width` 1200 and `og:image:height` 630) for `og:image` and `twitter:image` when a page has no `ogImage` or an svg one; a raster cover is used as given. The Blog JSON-LD always uses `SITE_NAME` and `HOME_DESCRIPTION`.
* Footer: one column under 480px, two from 480px (the colophon spans both), three from 900px; `HOSTING_NOTE` in the colophon paragraph, which is not printed on `/about` (the About page prints the full colophon in its body; the link "How the cluster was built (2025)" stays); sections hidden when they have no posts; the Privacy link goes to `/about#privacy`. The page is a flex column, so the footer sits at the bottom of short pages.
* `src/scripts/site.ts` counts rule: a like or comment stat of 0 is hidden (the element with class `.eng-stat` around `.eng-likes` or `.eng-comments`), and `[data-engagement-slug]` stays hidden when both are 0.
* `public/assets/images/author-portrait-400.jpg` is the 400 by 400 portrait derivative (home and About).
* `/about` has `id="privacy"`. Canonical, `og:url` and `DC.identifier` are built through `new URL`, so a requested path is percent encoded. `server.mjs` serves the 404 page for a path with a malformed percent sequence.

## 7. Package ownership (spec section 14)

* **Home:** `src/pages/index.astro`, `FeaturedPost.astro`, `PostCard.astro`, `Engagement.astro`, `home.css`, `tests/home.test.ts`.
* **Post:** `src/pages/post/[slug].astro`, `RelatedPosts.astro`, `src/scripts/post.ts`, `server/lib/markdown.ts`, `post.css`, `prose.css`, `tests/post.test.ts`; deletes `CategoryBadge.astro`.
* **Playgrounds:** `server/templates/interactive-widgets.ts`, `labs.css`.
* **Listing:** `CategoryPage.astro`, `src/pages/category/`, `src/pages/tag/`, `404.astro`, `about.astro`, `engineering.astro`, `hackathons.astro`, `open-source.astro`, `listing.css`, `tests/listing.test.ts`; deletes `PostRow.astro`, `HackathonCard.astro`, `OssCard.astro`.
* **Islands:** everything in `src/components/react/`, `islands.css`, `tests/islands.test.ts`.
* **Pictures and checks:** the two BabbleScribe posts (image references and alt text only), `public/assets/images/babblescribe/`, `scripts/visual-check.mjs`.
* **Nobody but Foundation edits:** `tests/featured-home.test.ts`, `src/layouts/Base.astro`, `src/lib/`, `server/lib/posts.ts`, `src/scripts/site.ts`, `tokens.css`, `base.css`, `shell.css`, `components.css`, `package.json`, `bun.lock`. A needed change is reported, not made.
* Never import a stylesheet from a page file (all partials load from `Base.astro`; `labs.css` on the post page is the one exception). `archive-rows` and `feature-story` are test hooks: keep them in markup, never select on them.

## 8. Test helper (`tests/helpers.ts`)

Page tests need a prior `bun run build`; the helper spawns `dist/server/entry.mjs` with `DATABASE_URL` empty and no network.

* `type FixturePost = {slug: string; body?: string; [frontmatterKey: string]: unknown}`: every key except `slug` and `body` is written as front matter with `JSON.stringify`. Defaults: `title` is the slug, `category` is `engineering`, `date` is `2026-11-10`, `body` is `A build note.`. The file is `<slug>.md`; `slug` is not written to front matter unless you pass `frontmatterSlug`.
* `type Page = {status: number; html: string; headers: Record<string, string>}`.
* `renderPages(posts, paths) -> Record<path, Page>` and `renderPage(posts, path) -> Page`: write the posts to a temp `content/posts`, serve, fetch each path exactly as given (no normalising, no redirect following), clean up.
* `REAL_POSTS_DIR` and `renderRealPages(paths)`: the same against the repo's real `content/posts`.

```ts
import {renderPage} from './helpers';
const page = await renderPage([{slug: 'a', category: 'hackathon', badge: 'Winner'}], '/post/a');
expect(page.status).toBe(200);
```
