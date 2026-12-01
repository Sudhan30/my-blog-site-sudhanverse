#!/usr/bin/env bun
// Local visual and behaviour check for the Register redesign. Not part of CI.
//
// Usage: bun scripts/visual-check.mjs [baseUrl] [--only <group>]
//   baseUrl  defaults to http://127.0.0.1:3000 (a built site, for example `bun server.mjs`)
//   --only   one of: prose overflow mono axe playgrounds focus tokens edges meta shell islands
//   CHROME   path to a Chromium binary (default: the ms-playwright chromium-1248 build)
//
// It prints one PASS or FAIL line per check and exits non zero when any check fails.
// Every network call to /api is mocked. The script never posts real data.

import {readdirSync, readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import matter from 'gray-matter';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const onlyAt = args.indexOf('--only');
const only = onlyAt >= 0 ? args[onlyAt + 1] : null;
const positional = args.filter((a, i) => !a.startsWith('--') && (onlyAt < 0 || i !== onlyAt + 1));
const base = (positional[0] || 'http://127.0.0.1:3000').replace(/\/$/, '');
const chromePath = process.env.CHROME || join(homedir(), '.cache/ms-playwright/chromium-1248/chrome-linux64/chrome');
const axeSource = join(root, 'node_modules/axe-core/axe.min.js');

// ---------- Results ----------

let passed = 0;
let failed = 0;
const failures = [];
const record = (group, name, ok, evidence = '') => {
  if (ok) passed++;
  else {
    failed++;
    failures.push(`${group} ${name}`);
  }
  console.log(`${ok ? 'PASS' : 'FAIL'} [${group}] ${name}${evidence ? ' :: ' + evidence : ''}`);
};
const info = (group, text) => console.log(`INFO [${group}] ${text}`);

// ---------- Content ----------

// Read the real posts from front matter. Never hard code a slug.
const posts = readdirSync(join(root, 'content/posts'))
  .filter(f => f.endsWith('.md'))
  .map(f => {
    const {data} = matter(readFileSync(join(root, 'content/posts', f), 'utf8'));
    return {slug: data.slug || f.replace(/\.md$/, ''), category: data.category, tags: data.tags || [], title: data.title};
  });
if (posts.length === 0) throw new Error('no posts found in content/posts');

// The four playground posts are the ones the widget template names.
const widgetSource = readFileSync(join(root, 'server/templates/interactive-widgets.ts'), 'utf8');
const playgroundSlugs = [...widgetSource.matchAll(/slug === "([^"]+)"/g)].map(m => m[1]).filter(s => posts.some(p => p.slug === s));

const categories = [...new Set(posts.map(p => p.category).filter(Boolean))];
const onePerCategory = categories.map(c => posts.find(p => p.category === c));
const tagPage = posts[0].tags[0];

// The pages every group walks: home, a post per category, Engineering, Hackathons, a tag page, About, a 404.
const corePages = [
  {id: 'home', path: '/', type: 'home'},
  ...onePerCategory.map(p => ({id: `post:${p.slug}`, path: `/post/${p.slug}`, type: 'post'})),
  {id: 'engineering', path: '/engineering', type: 'listing'},
  {id: 'hackathons', path: '/hackathons', type: 'listing'},
  {id: `tag:${tagPage}`, path: `/tag/${encodeURIComponent(tagPage)}`, type: 'listing'},
  {id: 'about', path: '/about', type: 'about'},
  {id: '404', path: '/no-such-page-for-the-check', type: '404'},
];
// The wider set adds every post, so playgrounds and the transcript are covered.
const allPages = [...corePages];
for (const p of posts) {
  if (!allPages.some(x => x.path === `/post/${p.slug}`)) allPages.push({id: `post:${p.slug}`, path: `/post/${p.slug}`, type: 'post'});
}

// ---------- Browser plumbing ----------

const browser = await chromium.launch({executablePath: chromePath, args: ['--no-sandbox']});

const jsonBody = (route, body, status = 200) =>
  route.fulfill({status, contentType: 'application/json', body: JSON.stringify(body)});

// Mock every /api call so nothing real is read or written. Options tune the likes and comments.
async function mockApi(page, {likes = 0, comments = []} = {}) {
  await page.route('**/api/**', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() !== 'GET') return jsonBody(route, {success: true, count: likes, liked: false, ok: true});
    if (/\/comments$/.test(url.pathname))
      return jsonBody(route, {comments, pagination: {page: 1, total: comments.length, totalPages: comments.length ? 1 : 0}});
    if (/\/summary$/.test(url.pathname)) return jsonBody(route, {summary: null});
    if (/\/likes$/.test(url.pathname)) return jsonBody(route, {count: likes, liked: false});
    return jsonBody(route, {});
  });
}

/** Open a page in a fresh context, run fn(page), then close the context. */
async function withPage(path, opts, fn) {
  const {width = 1440, height = 900, theme = 'light', js = true, reducedMotion = 'no-preference', mock = {}} = opts;
  const context = await browser.newContext({
    viewport: {width, height},
    colorScheme: theme,
    javaScriptEnabled: js,
    reducedMotion,
    bypassCSP: true,
  });
  // Set the theme the way the site's own toggle persists it. The boot script reads this key.
  await context.addInitScript(t => {
    try {
      localStorage.setItem('blog-theme-manual', t);
    } catch {}
  }, theme);
  const page = await context.newPage();
  if (js) await mockApi(page, mock);
  try {
    await page.goto(base + path, {waitUntil: 'load'});
    if (js) {
      await page.waitForLoadState('networkidle', {timeout: 5000}).catch(() => {});
      await page.waitForTimeout(250);
      await page.evaluate(() => document.fonts.ready);
    }
    return await fn(page);
  } finally {
    await context.close();
  }
}

const wants = group => !only || only === group;
const widthsAll = [320, 390, 820, 960, 1160];

// ---------- 1. prose ----------

async function groupProse() {
  const measure = () => {
    // Callouts are a labelled aside with their own smaller type by design, so body checks skip them.
    const $$ = s => [...document.querySelectorAll(s)].filter(e => !e.closest('.callout'));
    const out = {};
    const families = sel => [...new Set($$(sel).map(e => getComputedStyle(e).fontFamily))];
    const sizes = sel => [...new Set($$(sel).map(e => getComputedStyle(e).fontSize))];
    out.pFamilies = families('.prose p');
    out.liFamilies = families('.prose li');
    out.bqFamilies = families('.prose blockquote p');
    out.pSizes = sizes('.prose p');
    out.liSizes = sizes('.prose li');
    out.charisLoaded = document.fonts.check('16px "Charis SIL"');
    // Median rendered line length of body paragraphs (direct children of .prose).
    const lens = [];
    for (const p of $$('.prose > p')) {
      // Words come in reading order, so a word that starts left of the one before it begins a new line.
      const lines = [];
      let prevLeft = Infinity;
      const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const text = node.textContent;
        const re = /\S+\s*/g;
        let m;
        while ((m = re.exec(text))) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].trimEnd().length);
          const rect = range.getClientRects()[0];
          if (!rect) continue;
          if (lines.length === 0 || rect.left < prevLeft - 1) lines.push(0);
          lines[lines.length - 1] += m[0].length;
          prevLeft = rect.left;
        }
      }
      // A one line paragraph is not a measure of the column.
      if (lines.length > 1) lens.push(...lines);
    }
    lens.sort((a, b) => a - b);
    out.median = lens.length ? lens[Math.floor(lens.length / 2)] : null;
    out.lineCount = lens.length;
    const h1 = document.querySelector('h1');
    if (h1) {
      // Height over line height. A mixed font glyph such as a dash must not add a phantom line.
      const cs = getComputedStyle(h1);
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      out.titleLines = Math.round(h1.getBoundingClientRect().height / lh);
      out.title = h1.textContent.trim().slice(0, 50);
    }
    return out;
  };
  const startsCharis = list => list.length > 0 && list.every(f => /^"?Charis SIL/i.test(f));
  for (const post of posts) {
    const path = `/post/${post.slug}`;
    const wide = await withPage(path, {width: 1440}, p => p.evaluate(measure));
    const narrow = await withPage(path, {width: 390}, p => p.evaluate(measure));
    const tag = `${post.slug}`;
    for (const [label, key] of [['.prose p', 'pFamilies'], ['.prose li', 'liFamilies'], ['.prose blockquote p', 'bqFamilies']]) {
      if (wide[key].length === 0) {
        info('prose', `${tag} has no ${label}`);
        continue;
      }
      record('prose', `${tag} ${label} font-family starts with Charis SIL`, startsCharis(wide[key]) && wide.charisLoaded, wide[key].join(' | ') + ` loaded=${wide.charisLoaded}`);
    }
    const px = s => parseFloat(s);
    const pMin = Math.min(...wide.pSizes.map(px));
    record('prose', `${tag} paragraph size at least 17px`, pMin >= 17, `p sizes ${wide.pSizes.join(',')}`);
    if (wide.liSizes.length) {
      const equal = wide.liSizes.length === 1 && wide.pSizes.length === 1 && wide.liSizes[0] === wide.pSizes[0];
      record('prose', `${tag} list item size equals paragraph size and is at least 17px`, equal && px(wide.liSizes[0]) >= 17, `p ${wide.pSizes.join(',')} li ${wide.liSizes.join(',')}`);
    }
    record('prose', `${tag} median body line under 80 characters at 1440`, wide.median !== null && wide.median < 80, `median ${wide.median} over ${wide.lineCount} lines`);
    record('prose', `${tag} title at most 3 lines at 1440`, wide.titleLines <= 3, `${wide.titleLines} lines`);
    record('prose', `${tag} title at most 4 lines at 390`, narrow.titleLines <= 4, `${narrow.titleLines} lines`);
  }
}

// ---------- 2. overflow ----------

const overflowProbe = () => {
  const vw = document.documentElement.clientWidth;
  const clipped = el => {
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const o = getComputedStyle(a);
      if (o.overflowX !== 'visible') return true;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) continue;
    if (r.right > vw + 0.5 && !clipped(el)) {
      offenders.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} right=${Math.round(r.right)}`);
    }
  }
  return {
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: vw,
    offenders: offenders.slice(0, 4),
    count: offenders.length,
  };
};

async function groupOverflow() {
  const targets = [...corePages, {id: 'home+160char-query', path: '/?q=' + 'a'.repeat(160), widths: [320]}];
  for (const t of targets) {
    for (const w of t.widths || widthsAll) {
      const r = await withPage(t.path, {width: w}, p => p.evaluate(overflowProbe));
      const ok = r.scrollWidth === r.clientWidth && r.count === 0;
      record('overflow', `${t.id} at ${w}px`, ok, `scrollWidth ${r.scrollWidth} clientWidth ${r.clientWidth}${r.count ? ' offenders ' + r.count + ': ' + r.offenders.join('; ') : ''}`);
    }
  }
}

// ---------- 3. mono ----------

const monoProbe = () => {
  document.querySelectorAll('details').forEach(d => (d.open = true));
  const mono = /commit mono|monospace|\bmono\b|courier|consolas|menlo|sfmono|ui-monospace/i;
  const bad = [];
  for (const el of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own || !el.checkVisibility()) continue;
    if (el.closest('code, pre, kbd, samp')) continue;
    const first = getComputedStyle(el).fontFamily.split(',')[0].trim();
    if (mono.test(first)) {
      bad.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} "${el.textContent.trim().slice(0, 24)}" ${first}`);
    }
  }
  return bad;
};

async function groupMono() {
  for (const t of allPages) {
    const bad = await withPage(t.path, {reducedMotion: 'reduce'}, p => p.evaluate(monoProbe));
    record('mono', t.id, bad.length === 0, bad.slice(0, 5).join('; ') + (bad.length > 5 ? ` (+${bad.length - 5} more)` : ''));
  }
}

// ---------- 4. axe ----------

async function groupAxe() {
  for (const t of allPages) {
    for (const theme of ['light', 'dark']) {
      for (const width of [1440, 390]) {
        const res = await withPage(t.path, {theme, width, reducedMotion: 'reduce'}, async p => {
          const actual = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
          await p.addScriptTag({path: axeSource});
          await p.waitForTimeout(150);
          const r = await p.evaluate(() => window.axe.run(document, {resultTypes: ['violations']}));
          return {actual, violations: r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')};
        });
        const themeOk = res.actual === theme;
        record('axe', `${t.id} ${theme} ${width}px`, res.violations.length === 0 && themeOk, themeOk ? `${res.violations.length} serious or critical` : `theme not applied: data-theme=${res.actual}`);
        for (const v of res.violations) {
          for (const n of v.nodes.slice(0, 4)) {
            console.log(`     ${v.impact} ${v.id}: ${n.target.join(' ')} :: ${(n.failureSummary || '').split('\n').slice(1, 2).join(' ').trim().slice(0, 160)}`);
          }
        }
      }
    }
  }
}

// ---------- 5. playgrounds ----------

async function groupPlaygrounds() {
  const snapshot = page =>
    page.evaluate(() => {
      const lab = document.querySelector('.interactive-lab');
      const pressed = [...lab.querySelectorAll('[aria-pressed],[aria-selected]')].map(e => e.getAttribute('aria-pressed') ?? e.getAttribute('aria-selected')).join(',');
      return `${lab.innerText}\n#${pressed}`;
    });
  // One unselected control per playground. Read from the template: the first control is selected, so take index 1.
  const controls = {
    'babblescribe-private-voice-typing': ['[data-bf-case="1"]', '[data-bf-tab="routing"]'],
    'healthforce-snowflake-anthropic-hackathon': ['[data-hf-role="1"]'],
    'recall-storm-gemini-hackathon': ['[data-rs-stage="1"]'],
    'text-to-sql-agent': ['[data-sql-q="1"]'],
  };
  for (const slug of playgroundSlugs) {
    const selectors = controls[slug];
    if (!selectors) {
      record('playgrounds', slug, false, 'no control known for this playground; update the script');
      continue;
    }
    await withPage(`/post/${slug}`, {}, async p => {
      for (const sel of selectors) {
        const el = p.locator(sel).first();
        await el.scrollIntoViewIfNeeded();
        const before = await snapshot(p);
        const pressedBefore = await el.getAttribute('aria-pressed').catch(() => null);
        await el.click();
        await p.waitForTimeout(700);
        const after = await snapshot(p);
        record('playgrounds', `${slug} click ${sel}`, before !== after, before === after ? 'no text or state change' : `changed (${before.length} to ${after.length} chars, pressed before ${pressedBefore})`);
      }
      if (slug === 'babblescribe-private-voice-typing') {
        // The routing tab holds a second choice.
        const sim = p.locator('[data-bf-sim="server-busy"]');
        const status = () => p.locator('#bf-route-status').innerText();
        const before = await status();
        await sim.click();
        await p.waitForTimeout(700);
        const after = await status();
        record('playgrounds', `${slug} click [data-bf-sim="server-busy"]`, before !== after, `status ${JSON.stringify(before.slice(0, 40))} to ${JSON.stringify(after.slice(0, 40))}`);
      }
    });
  }
  record('playgrounds', 'four playgrounds found', playgroundSlugs.length === 4, `found ${playgroundSlugs.length}`);
}

// ---------- 6. focus ----------

const focusProbe = () => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const visibleRing = s => s && ((s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0 && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(s.outlineColor)) || (s.boxShadow && s.boxShadow !== 'none'));
  let ok = visibleRing(getComputedStyle(el)) || visibleRing(getComputedStyle(el, '::after')) || visibleRing(getComputedStyle(el, '::before'));
  let via = 'self';
  if (!ok) {
    // A focus-within ring on a field wrapper counts as visible.
    for (let a = el.parentElement, i = 0; a && i < 4 && !ok; a = a.parentElement, i++) {
      if (a.matches(':focus-within') && visibleRing(getComputedStyle(a))) {
        ok = true;
        via = 'wrapper';
      }
    }
  }
  if (!ok) {
    // A ring drawn on a child of the focused element counts too (a poster link that rings its play badge).
    for (const child of el.querySelectorAll('*')) {
      const r = child.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && visibleRing(getComputedStyle(child))) {
        ok = true;
        via = 'child';
        break;
      }
    }
  }
  const r = el.getBoundingClientRect();
  const desc = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} "${(el.getAttribute('aria-label') || el.textContent || el.getAttribute('href') || '').trim().slice(0, 24)}"`;
  return {ok: !!ok, via, desc, box: r.width > 0 && r.height > 0, key: desc + '@' + Math.round(r.top + scrollY) + ',' + Math.round(r.left)};
};

async function groupFocus() {
  for (const t of allPages) {
    for (const width of [1440, 390]) {
      const res = await withPage(t.path, {width}, async p => {
        const seen = new Set();
        const bad = [];
        let stops = 0;
        for (let i = 0; i < 150; i++) {
          await p.keyboard.press('Tab');
          await p.waitForTimeout(50);
          const s = await p.evaluate(focusProbe);
          if (!s) break;
          if (seen.has(s.key)) break;
          seen.add(s.key);
          stops++;
          if (!s.ok) bad.push(`${s.desc}${s.box ? '' : ' (no box)'}`);
        }
        return {stops, bad};
      });
      record('focus', `${t.id} at ${width}px`, res.bad.length === 0 && res.stops > 0, `${res.stops} stops${res.bad.length ? ', no ring on: ' + res.bad.slice(0, 4).join('; ') : ''}`);
    }
  }
}

// ---------- 7. tokens ----------

const tokenProbe = () => {
  document.querySelectorAll('details').forEach(d => (d.open = true));
  const sizes = new Set();
  const radii = new Set();
  const upper = [];
  const allowed = new Set(['0px', '3px', '6px', '10px']);
  const badRadius = [];
  const name = el => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}`;
  for (const el of document.querySelectorAll('body, body *')) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    for (const pseudo of [null, '::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      if (pseudo && (s.content === 'none' || s.content === 'normal')) continue;
      if (pseudo === null && !el.checkVisibility()) continue;
      for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']) {
        for (const v of s[corner].split(' ')) {
          if (v.endsWith('%')) continue;
          radii.add(v);
          if (!allowed.has(v)) badRadius.push(`${name(el)}${pseudo || ''} ${corner} ${v}`);
        }
      }
    }
    if (!el.checkVisibility()) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const s = getComputedStyle(el);
    sizes.add(s.fontSize);
    if (s.textTransform === 'uppercase') upper.push(`${name(el)} "${el.textContent.trim().slice(0, 20)}"`);
  }
  return {sizes: [...sizes], radii: [...radii], badRadius, upper};
};

async function groupTokens() {
  const allSizes = new Set();
  const allRadii = new Set();
  for (const t of allPages) {
    for (const width of [1440, 390]) {
      const r = await withPage(t.path, {width, reducedMotion: 'reduce'}, p => p.evaluate(tokenProbe));
      r.sizes.forEach(s => allSizes.add(s));
      r.radii.forEach(s => allRadii.add(s));
      const bad = [...new Set(r.badRadius)];
      record('tokens', `${t.id} at ${width}px radii and case`, bad.length === 0 && r.upper.length === 0, [bad.length ? 'bad radius: ' + bad.slice(0, 4).join('; ') : '', r.upper.length ? 'uppercase: ' + r.upper.slice(0, 4).join('; ') : ''].filter(Boolean).join(' | '));
    }
  }
  const num = s => parseFloat(s);
  info('tokens', 'font sizes in use: ' + [...allSizes].sort((a, b) => num(a) - num(b)).join(' '));
  info('tokens', 'border radii in use: ' + [...allRadii].sort((a, b) => num(a) - num(b)).join(' '));
}

// ---------- 8. edges ----------

async function groupEdges() {
  for (const t of allPages) {
    const widths = t.type === 'home' ? [1440] : [1440, 1160];
    for (const w of widths) {
      const want = t.type === 'home' ? 154 : w === 1440 ? 418 : 288;
      const got = await withPage(t.path, {width: w}, p => p.evaluate(() => {
        const h = document.querySelector('h1');
        return h ? h.getBoundingClientRect().left : null;
      }));
      record('edges', `${t.id} h1 x at ${w}px`, got !== null && Math.abs(got - want) <= 1, `want ${want} got ${got === null ? 'no h1' : got}`);
    }
  }
}

// ---------- 9. meta ----------

async function groupMeta() {
  for (const width of [1440, 820, 390]) {
    const r = await withPage('/', {width}, p => p.evaluate(() => {
      const splits = [];
      const tops = el => new Set([...el.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size;
      for (const line of document.querySelectorAll('.meta-line')) {
        for (const child of line.querySelectorAll('time, span')) {
          if (tops(child) > 1) splits.push(`"${child.textContent.trim()}" in ${line.className}`);
        }
      }
      // The title link must cover its card: probe the card box with the real hit test.
      const missing = [];
      let cards = 0;
      for (const card of document.querySelectorAll('.card')) {
        const link = card.querySelector('.card-link');
        cards++;
        if (!link) {
          missing.push('card without .card-link');
          continue;
        }
        card.scrollIntoView({block: 'center'});
        const r = card.getBoundingClientRect();
        const pts = [[0.1, 0.1], [0.9, 0.1], [0.5, 0.5], [0.1, 0.9], [0.9, 0.9]];
        const off = pts.filter(([fx, fy]) => {
          const hit = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
          return hit !== link && !(hit && link.contains(hit));
        });
        // Counts, a second link or a button may legitimately sit on top; count only plain misses.
        if (off.length === pts.length) missing.push(link.textContent.trim().slice(0, 30));
      }
      return {splits, missing, cards, lines: document.querySelectorAll('.meta-line').length};
    }));
    record('meta', `no split date or reading time at ${width}px`, r.splits.length === 0, `${r.lines} meta lines${r.splits.length ? ', split: ' + r.splits.slice(0, 4).join('; ') : ''}`);
    record('meta', `every card title link covers its card at ${width}px`, r.missing.length === 0 && r.cards > 0, `${r.cards} cards${r.missing.length ? ', not covered: ' + r.missing.slice(0, 4).join('; ') : ''}`);
  }
}

// ---------- shell ----------

async function groupShell() {
  // The visible toggle is the header one from 960px and the menu one below; each reports the dark theme with aria-pressed.
  for (const [width, id, open] of [[1440, 'theme-toggle', false], [390, 'theme-toggle-menu', true]]) {
    for (const theme of ['light', 'dark']) {
      const r = await withPage('/', {width, theme}, async p => {
        if (open) await p.click('#mobile-menu-btn');
        const button = p.locator('#' + id);
        const state = () => button.getAttribute('aria-pressed');
        const name = await button.getAttribute('aria-label');
        const start = await state();
        await button.click();
        const afterOne = await state();
        const attr = await p.evaluate(() => document.documentElement.getAttribute('data-theme'));
        await button.click();
        const afterTwo = await state();
        return {name, start, afterOne, attr, afterTwo};
      });
      const dark = theme === 'dark';
      record(
        'shell',
        `#${id} at ${width}px in ${theme}: named "Dark theme", aria-pressed matches the theme and flips on each click`,
        r.name === 'Dark theme' && r.start === String(dark) && r.afterOne === String(!dark) && r.attr === (dark ? 'light' : 'dark') && r.afterTwo === String(dark),
        JSON.stringify(r),
      );
    }
  }
}

// ---------- 10. islands ----------

async function groupIslands() {
  const postPath = `/post/${posts[0].slug}`;
  // JavaScript off: the island controls stay out of sight.
  for (const path of ['/', postPath]) {
    const r = await withPage(path, {js: false}, p => p.evaluate(() => {
      const vis = el => el.checkVisibility() && el.getBoundingClientRect().width > 0;
      const controls = [...document.querySelectorAll('.newsletter input, .newsletter button, .newsletter select, .newsletter textarea')].filter(vis);
      const feedback = [...document.querySelectorAll('button')].filter(b => /send feedback/i.test(b.textContent) && vis(b));
      return {
        controls: controls.map(c => c.tagName.toLowerCase() + (c.name ? '[' + c.name + ']' : '')),
        feedback: feedback.length,
        newsletters: document.querySelectorAll('.newsletter').length,
      };
    }));
    record('islands', `no JS ${path}: no form control visible in .newsletter`, r.controls.length === 0, `${r.newsletters} newsletter blocks, visible controls: ${r.controls.join(',') || 'none'}`);
    record('islands', `no JS ${path}: no "Send feedback" button`, r.feedback === 0, `${r.feedback} visible`);
  }

  // The 404 search opener.
  await withPage('/no-such-page-for-the-check', {}, async p => {
    const opener = p.locator('[data-open-search]').first();
    const hidden = await opener.evaluate(e => e.hasAttribute('hidden'));
    record('islands', '404 opener loses hidden after scripts run', !hidden, `hidden attribute ${hidden ? 'still present' : 'removed'}`);
    await opener.click({timeout: 3000}).catch(() => {});
    await p.waitForTimeout(400);
    const open = await p.evaluate(() => !!document.querySelector('dialog.cmd-dialog[open]'));
    record('islands', '404 opener opens the search dialog', open, open ? 'dialog open' : 'no open dialog');
    if (open) await searchChecks(p);
  });

  // Search dialog: opened from the header trigger on home. Also the .site-name shift check.
  await withPage('/', {}, async p => {
    const left = () => p.evaluate(() => document.querySelector('.site-name').getBoundingClientRect().left);
    const before = await left();
    await p.locator('.cmd-trigger').first().click();
    await p.waitForTimeout(400);
    const open = await p.evaluate(() => !!document.querySelector('dialog.cmd-dialog[open]'));
    const after = await left();
    record('islands', 'opening search does not move .site-name sideways (home, 1440)', open && Math.abs(before - after) < 0.5, `open=${open} before ${before} after ${after}`);
  });
  await withPage('/', {width: 390}, async p => {
    const left = () => p.evaluate(() => document.querySelector('.site-name').getBoundingClientRect().left);
    const before = await left();
    const trigger = p.locator('[data-open-search], .cmd-trigger').filter({visible: true}).first();
    if (await trigger.count()) {
      await trigger.click();
      await p.waitForTimeout(400);
      const after = await left();
      record('islands', 'opening search does not move .site-name sideways (home, 390)', Math.abs(before - after) < 0.5, `before ${before} after ${after}`);
    } else {
      info('islands', 'no visible search opener at 390px; shift check skipped there');
    }
  });

  // Comments and likes at zero.
  await withPage(postPath, {mock: {likes: 0, comments: []}}, async p => {
    await p.locator('#comments-section').scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => ({
      // Only text a reader can see counts, so a hidden node does not pass or fail the check.
      empty: [...document.querySelectorAll('.comments-empty')].filter(e => e.checkVisibility() && e.getBoundingClientRect().height > 0).map(e => e.textContent.trim()),
      likeCounts: [...document.querySelectorAll('.post-actions-count')].filter(e => e.checkVisibility()).map(e => e.textContent.trim()),
      applause: [...document.querySelectorAll('button')].filter(b => b.checkVisibility()).map(b => b.textContent.trim()).filter(t => /(applaud|applause|like).*\b0\b/i.test(t)),
    }));
    record('islands', 'zero comments shows "No comments yet. Leave the first one."', r.empty.includes('No comments yet. Leave the first one.'), `empty lines: ${JSON.stringify(r.empty)}`);
    record('islands', 'no like count shows at zero', r.likeCounts.length === 0 && r.applause.length === 0, `counts ${JSON.stringify(r.likeCounts)} buttons ${JSON.stringify(r.applause)}`);
  });

  // axe on a real post with the count buttons showing: 5 likes, and one comment with 2 likes.
  const counted = [{id: 1, display_name: 'Quiet Heron', content: 'A comment with two likes.', created_at: new Date(Date.now() - 3600e3).toISOString(), like_count: 2, user_liked: false}];
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const res = await withPage(postPath, {theme, width, reducedMotion: 'reduce', mock: {likes: 5, comments: counted}}, async p => {
        await p.locator('#comments-section').scrollIntoViewIfNeeded();
        await p.waitForTimeout(800);
        const buttons = await p.evaluate(() => ({
          applaud: document.querySelector('.post-actions-applaud')?.textContent.trim() ?? '',
          like: document.querySelector('.comment-like')?.textContent.trim() ?? '',
        }));
        await p.addScriptTag({path: axeSource});
        const r = await p.evaluate(() => window.axe.run(document, {resultTypes: ['violations']}));
        return {buttons, violations: r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')};
      });
      const shown = res.buttons.applaud === 'Applaud 5' && res.buttons.like === 'Like 2';
      record('islands', `axe with counts (5 likes, a comment with 2) ${theme} ${width}px`, shown && res.violations.length === 0, `buttons ${JSON.stringify(res.buttons)}, ${res.violations.length} serious or critical${res.violations.map(v => ' ' + v.id).join('')}`);
    }
  }
}

async function searchChecks(p) {
  for (const query of ['', 'sql']) {
    if (query) {
      await p.locator('dialog.cmd-dialog[open] input').fill(query);
      await p.waitForTimeout(300);
    }
    const r = await p.evaluate(() => {
      const input = document.querySelector('dialog.cmd-dialog[open] input');
      const id = input.getAttribute('aria-activedescendant');
      const options = [...document.querySelectorAll('dialog.cmd-dialog[open] [role=option]')];
      // The Astryx dialog adds its own empty live region, so read the one the search prints.
      const status = document.querySelector('dialog.cmd-dialog[open] p[role=status]')?.textContent.trim() || '';
      return {id, exists: !!id && !!document.getElementById(id) && options.some(o => o.id === id), count: options.length, status};
    });
    const named = r.count === 0 ? /no posts match/i.test(r.status) : new RegExp(`\\b${r.count}\\b`).test(r.status);
    record('islands', `search ${query ? `query "${query}"` : 'empty query'}: aria-activedescendant points at an existing option`, r.count === 0 ? !r.id : r.exists, `id ${r.id} options ${r.count}`);
    record('islands', `search ${query ? `query "${query}"` : 'empty query'}: status names the result count`, named, `status ${JSON.stringify(r.status)} options ${r.count}`);
  }
}

// ---------- Run ----------

const groups = {
  prose: groupProse,
  overflow: groupOverflow,
  mono: groupMono,
  axe: groupAxe,
  playgrounds: groupPlaygrounds,
  focus: groupFocus,
  tokens: groupTokens,
  edges: groupEdges,
  meta: groupMeta,
  shell: groupShell,
  islands: groupIslands,
};

if (only && !groups[only]) {
  console.error(`unknown group "${only}". Choose one of: ${Object.keys(groups).join(' ')}`);
  await browser.close();
  process.exit(2);
}

try {
  const probe = await fetch(base + '/healthz').catch(() => null);
  if (!probe) throw new Error(`cannot reach ${base}. Start the built site first.`);
  for (const [name, fn] of Object.entries(groups)) {
    if (!wants(name)) continue;
    console.log(`\n== ${name} ==`);
    try {
      await fn();
    } catch (err) {
      record(name, 'group ran without a script error', false, String(err?.message || err).split('\n')[0]);
    }
  }
} finally {
  await browser.close();
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed) {
  console.log('Failed checks:');
  for (const f of failures) console.log(`  ${f}`);
}
process.exit(failed ? 1 : 0);
