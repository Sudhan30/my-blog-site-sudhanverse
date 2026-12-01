import {expect, test} from 'bun:test';
import {renderPage, renderPages, renderRealPages, type FixturePost} from './helpers';

const hostile = encodeURIComponent('"><script>alert(1)</script>');

const posts: FixturePost[] = [
  {slug: 'one', title: 'One', date: '2026-11-10', tags: ['android']},
  {slug: 'two', title: 'Two', date: '2025-03-02', tags: ['android', 'ai-agents']},
  {slug: 'three', title: 'Three', date: '2026-01-05', tags: ['ai-agents']},
];

const hacks: FixturePost[] = [
  {slug: 'win', title: 'HealthForce: One agent', category: 'hackathon', date: '2026-10-23', event: 'Big Hack · Main stage', badge: '1st Place Winner', video: '/v/a.mp4', excerpt: 'A win.'},
  {slug: 'track', title: 'Storm: Long run', category: 'hackathon', date: '2026-10-25', event: 'Gemini Hack · Track 1: Tokens', badge: 'Million Token Track', video: '/v/b.mp4', excerpt: 'A run.'},
];

test('a hostile tag is a 404 and never echoed', async () => {
  const page = await renderPage(posts, `/tag/${hostile}`);
  expect(page.status).toBe(404);
  expect(page.html).not.toContain('"><script>');
  expect(page.html).not.toContain('<script>alert(1)</script>');
});

test('bad percent sequences are 404, not 500', async () => {
  const pages = await renderPages(posts, ['/tag/100%25', '/category/%25', '/tag/nothing-here']);
  expect(pages['/tag/100%25'].status).toBe(404);
  expect(pages['/category/%25'].status).toBe(404);
  expect(pages['/tag/nothing-here'].status).toBe(404);
});

test('a tag with a reserved character resolves at its encoded URL', async () => {
  const pages = await renderPages([{slug: 'cpp', title: 'Cpp', date: '2026-02-01', tags: ['c++']}], ['/tag/c%2B%2B', '/tag/%25', '/tag/%252B']);
  expect(pages['/tag/c%2B%2B'].status).toBe(200);
  expect(pages['/tag/c%2B%2B'].html).toContain('<link rel="canonical" href="https://blog.sudharsana.dev/tag/c%2B%2B">');
  expect(pages['/tag/%25'].status).toBe(404);
  expect(pages['/tag/%252B'].status).toBe(404);
});

test('an empty known category is 200, noindex and not linked from the tabs', async () => {
  const page = await renderPage(posts, '/category/open-source');
  expect(page.status).toBe(200);
  expect(page.html).toContain('Nothing here yet.');
  expect(page.html).toContain('noindex');
  expect(page.html).not.toContain('href="/category/open-source"');
  expect(page.html).not.toContain('permissive licenses');
  expect(page.html).toContain('<meta name="description" content="Nothing here yet.">');
  expect(page.html).not.toContain('listing-lead');
  expect(page.html).toContain('<a class="link-action listing-all" href="/#latest">All writing</a>');
});

test('the category sentence handles one and many', async () => {
  const many = await renderPage(posts, '/category/engineering');
  expect(many.html).toContain('3 build logs: apps, AI systems and the infrastructure behind my sites.');
  const one = await renderPage([posts[0]], '/category/engineering');
  expect(one.html).toContain('1 build log: apps, AI systems and the infrastructure behind my sites.');
  expect(many.html).toContain('aria-label="Browse writing"');
  expect(many.html).toContain('<a href="/category/engineering" aria-current="page">');
});

test('rows are grouped by year, newest first', async () => {
  const {html} = await renderPage(posts, '/category/engineering');
  const y2026 = html.indexOf('id="year-2026"');
  const y2025 = html.indexOf('id="year-2025"');
  expect(y2026).toBeGreaterThan(-1);
  expect(y2025).toBeGreaterThan(y2026);
  const groups = html.split('<section class="listing-group"').slice(1);
  expect(groups.length).toBe(2);
  expect(groups[0]).toContain('id="year-2026"');
  expect(groups[0]).toContain('/post/one');
  expect(groups[0]).toContain('/post/three');
  expect(groups[0]).not.toContain('/post/two');
  expect(groups[1]).toContain('id="year-2025"');
  expect(groups[1]).toContain('/post/two');
  expect(html.indexOf('/post/one')).toBeLessThan(html.indexOf('/post/three'));
  expect(html.indexOf('/post/three')).toBeLessThan(html.indexOf('/post/two'));
});

test('the hackathons table has a caption, five scoped headers, the Entry rule and named demo links', async () => {
  const {html} = await renderPage(hacks, '/category/hackathons');
  expect(html).toContain('<caption class="visually-hidden">Hackathon builds</caption>');
  for (const name of ['Date', 'Event', 'Build', 'Entry', 'Demo']) expect(html).toContain(`<th scope="col">${name}</th>`);
  expect(html.match(/<th scope="col">/g)!.length).toBe(5);
  expect(html).not.toContain('Track or entry');
  expect(html).not.toContain('>Result<');
  const rows = html.match(/<tbody>[\s\S]*?<\/tbody>/)![0].split('<tr>').slice(1);
  const win = rows.find(row => row.includes('/post/win'))!;
  const track = rows.find(row => row.includes('/post/track'))!;
  expect(win).toContain('<td><span class="hack-line hack-result">1st Place Winner</span><span class="hack-line">Main stage</span></td>');
  expect(track).toContain('<td><span class="hack-line">Track 1: Tokens</span><span class="hack-line">Million Token Track</span></td>');
  expect(html).toContain('aria-label="Watch the HealthForce demo"');
  expect(html).not.toContain('·');
  const list = html.slice(html.indexOf('<ul class="ledger hack-list">'));
  expect(list).toContain('<strong class="meta-strong">1st Place Winner</strong>');
  expect(list).toContain('>Watch the demo</a>');
  expect(list).toContain('aria-label="Watch the demo of HealthForce"');
});

test('a tag page title uses the topic name and counts posts', async () => {
  const {status, html} = await renderPage(posts, '/tag/ai-agents');
  expect(status).toBe(200);
  expect(html).toContain('<title>AI agents |');
  expect(html).toContain('2 posts on this topic.');
  expect(html).toContain('<link rel="canonical" href="https://blog.sudharsana.dev/tag/ai-agents">');
  expect(html).toContain('All writing');
  const one = await renderPage(posts, '/tag/android');
  expect(one.html).toContain('2 posts on this topic.');
  const spaced = await renderPage([{slug: 'sp', title: 'Spaced', date: '2026-02-01', tags: ['a b']}], '/tag/a%20b');
  expect(spaced.html).toContain('href="https://blog.sudharsana.dev/tag/a%20b"');
  const single = await renderPage([posts[0]], '/tag/android');
  expect(single.html).toContain('1 post on this topic.');
});

// ---------- About and 404 ----------
import {ABOUT_LEDGER} from '../src/lib/site';

const INTRO = "I'm Sudharsana Rajasekaran, a Staff Data Engineer. I build data platforms for a living. Outside of work I build things and write them up here: AI agents with hackathon teams, an Android app for private voice typing, and the cluster this blog is served through.";
const FIRST_HAND = 'Everything on this site is a first hand build log. If a post describes a system, I built it, on my own or with a hackathon team, and it ran.';
const BIO = 'Sudharsana Rajasekaran is a Staff Data Engineer who builds data platforms, AI agents and self hosted infrastructure, and writes first hand build logs at blog.sudharsana.dev.';

test('about holds the exact copy, every ledger link and the privacy rows', async () => {
  const page = await renderPage(posts, '/about');
  expect(page.status).toBe(200);
  const norm = (text: string) => text.replace(/&#39;|’/g, "'");
  const full = norm(page.html);
  const html = full.slice(full.indexOf('<main'), full.indexOf('</main>'));
  expect(html).toContain(INTRO);
  expect(html).toContain(FIRST_HAND);
  expect(html).toContain(BIO);
  expect(html).toContain('Short bio');
  for (const row of ABOUT_LEDGER) {
    expect(html).toContain(`<dt>${norm(row.label)}</dt>`);
    for (const item of row.items) for (const part of item.parts) {
      if (typeof part === 'string') continue;
      const href = part.slug ? `/post/${part.slug}` : part.href!;
      expect(html).toContain(`href="${href}"`);
    }
  }
  expect(html).toContain('id="privacy"');
  for (const label of ['Google Analytics', "This site's own log", 'Likes and comments']) expect(html).toContain(`<dt>${label}</dt>`);
  expect(html).toContain('alt="Illustrated portrait of Sudharsana Rajasekaran"');
  expect(html).toContain('Analytics are off unless you allowed them. Turn on JavaScript to change this.');
  expect(html).toContain('Only with your OK. IP addresses are anonymised.');
  expect(html).toContain('Only with your OK. Pages viewed, the referring page, links clicked, scroll depth, time on page, browser and window size, under a random ID stored in this browser.');
  expect(html).toContain('<dt>Cloudflare</dt>');
  expect(html).not.toContain('Cloudflare Web Analytics');
  expect(page.html).toContain('I’m Sudharsana Rajasekaran');
  expect(page.html).toContain('<dt>This site’s own log</dt>');
  expect(html).toContain('The network in front of this site adds two things on every visit: a page counter without cookies and a short script that tells browsers from bots.');
  expect(html).toContain('A random ID and the name you choose are kept in this browser, and sent with a like or a comment.');
  expect(html).toContain('Set in Charis SIL, Sofia Sans, Sofia Sans Condensed, Sofia Sans Semi Condensed, Commit Mono and Tiro Tamil, all under the SIL Open Font License 1.1. Built with Astro.</p>');
  expect(html).not.toContain('All five');
  expect(html).toContain('As of December 2026, requests come in through a K3s cluster at home');
  expect((html.match(/target="_blank" rel="noopener"/g) || []).length).toBeGreaterThanOrEqual(3);
});

test('about never names an employer', async () => {
  const page = await renderPage(posts, '/about');
  expect(page.html).not.toMatch(/\b(works|working|employed) at\b/i);
  expect(page.html).not.toMatch(/ at Google\b/);
});

test('404 for a hostile path is escaped and keeps its pinned strings', async () => {
  const page = await renderPage(posts, '/%22%3E%3Cscript%3Ealert(1)%3C/script%3E');
  expect(page.status).toBe(404);
  expect(page.html).not.toContain('"><script>');
  expect(page.html).not.toContain('<script>alert(1)</script>');
  expect(page.html).toContain('Page not found');
  expect(page.html).toContain('This dependency did not resolve.');
  expect(page.html).toContain('href="/#latest"');
  expect(page.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(page.html).toContain('data-open-search hidden');
});

test('404 cuts a 300 character path to 96 characters and an ellipsis', async () => {
  const page = await renderPage(posts, `/${'a'.repeat(299)}`);
  const shown = page.html.match(/<code class="missing-path">([^<]*)<\/code>/)![1];
  expect(shown).toBe(`/${'a'.repeat(95)}\u2026`);
  expect(Array.from(shown).length).toBe(97);
  const short = await renderPage(posts, `/${'b'.repeat(95)}`);
  expect(short.html).toContain(`<code class="missing-path">/${'b'.repeat(95)}</code>`);
});

test('404 newest posts are brief rows with the category as meta', async () => {
  const page = await renderPage([{slug: 'a1', title: 'A one', date: '2026-02-01', readTime: 5, excerpt: 'Hidden'}, {slug: 'h1', title: 'H one', category: 'hackathon', date: '2026-01-01'}], '/nope');
  expect(page.html).toContain('ledger-row ledger-row-brief');
  expect(page.html).toMatch(/<span class="ledger-meta">Engineering, \d+ min/);
  expect(page.html).toMatch(/<span class="ledger-meta">Hackathons, \d+ min/);
});

test('category aliases and other letter case redirect with a 301 to the canonical address', async () => {
  const paths = ['/category/hackathon', '/category/Engineering', '/category/blog', '/category/OpenSource', '/category/hackathons', '/category/engineering', '/category/nothing'];
  const pages = await renderPages([...posts, ...hacks], paths);
  expect(pages['/category/hackathon'].status).toBe(301);
  expect(pages['/category/hackathon'].headers.location).toBe('/category/hackathons');
  expect(pages['/category/Engineering'].status).toBe(301);
  expect(pages['/category/Engineering'].headers.location).toBe('/category/engineering');
  expect(pages['/category/blog'].headers.location).toBe('/category/engineering');
  expect(pages['/category/OpenSource'].headers.location).toBe('/category/open-source');
  expect(pages['/category/hackathons'].status).toBe(200);
  expect(pages['/category/engineering'].status).toBe(200);
  expect(pages['/category/nothing'].status).toBe(404);
});

test('the short category addresses still render', async () => {
  const pages = await renderPages([...posts, ...hacks], ['/engineering', '/hackathons', '/open-source']);
  expect(pages['/engineering'].status).toBe(200);
  expect(pages['/hackathons'].status).toBe(200);
  expect(pages['/open-source'].status).toBe(200);
});

test('a double encoded tag is a 404, a plain one is 200', async () => {
  const pages = await renderPages(posts, ['/tag/android', '/tag/%2561ndroid', '/tag/100%25']);
  expect(pages['/tag/android'].status).toBe(200);
  expect(pages['/tag/%2561ndroid'].status).toBe(404);
  expect(pages['/tag/100%25'].status).toBe(404);
});

test('a tag page has no breadcrumb, only the title, the sentence and All writing', async () => {
  const {html} = await renderPage(posts, '/tag/android');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  expect(main).not.toContain('aria-label="Breadcrumb"');
  expect(main).toContain('All writing');
  const category = await renderPage(posts, '/category/engineering');
  expect(category.html).toContain('aria-label="Breadcrumb"');
});

test('the hackathons page has both renderings, a row header and no repeated track badge', async () => {
  const {html} = await renderPage([...hacks, {slug: 'storm', title: 'Recall Storm: Memory', category: 'hackathon', date: '2026-09-01', event: 'Gemini Hack · Track 1: Million Token Engineering', badge: 'Million Token Track'}], '/category/hackathons');
  expect(html).toContain('class="ledger hack-table-wrap"');
  expect(html).toContain('<ul class="ledger hack-list">');
  expect(html.match(/<th scope="row">/g)!.length).toBe(3);
  const storm = html.match(/<tr>(?:(?!<\/tr>)[\s\S])*\/post\/storm[\s\S]*?<\/tr>/)![0];
  expect(storm).toContain('Track 1: Million Token Engineering');
  expect(storm).not.toContain('Million Token Track');
});

test('404 echoes the path without a trailing slash and keeps the canonical a valid URL', async () => {
  const page = await renderPage(posts, '/post/missing');
  expect(page.html).toContain('<code class="missing-path">/post/missing</code>');
  const odd = await renderPage(posts, '/tag/100%25');
  expect(odd.html).not.toMatch(/<link rel="canonical" href="[^"]*%(?![0-9A-Fa-f]{2})/);
});

test('404 decodes the raw path once, so a double encoded tag shows its literal text', async () => {
  const page = await renderPage(posts, '/tag/%2561ndroid');
  expect(page.status).toBe(404);
  expect(page.html).toContain('<code class="missing-path">/tag/%61ndroid</code>');
  expect(page.html).not.toContain('<code class="missing-path">/tag/android</code>');
});

test('404 prints no path plate when the shown path is /404', async () => {
  const page = await renderPage(posts, '/404');
  expect(page.html).toContain('Page not found');
  expect(page.html).not.toContain('missing-path');
});

test('404 lists at most five posts, newest first', async () => {
  const many: FixturePost[] = Array.from({length: 7}, (_, i) => ({slug: `p${i}`, title: `Post ${i}`, date: `2026-0${i + 1}-10`}));
  const page = await renderPage(many, '/nope');
  const slugs = [...page.html.matchAll(/class="ledger-link" href="\/post\/(p\d)"/g)].map(m => m[1]);
  expect(slugs).toEqual(['p6', 'p5', 'p4', 'p3', 'p2']);
  expect(page.html).toContain('<section class="missing-newest register-offset"');
  expect(page.html).toContain('<ul class="ledger">');
});

test('the three real posts have these Entry cells', async () => {
  const html = (await renderRealPages(['/category/hackathons']))['/category/hackathons'].html;
  const rows = html.match(/<tbody>[\s\S]*?<\/tbody>/)![0].split('<tr>').slice(1);
  const entry = (slug: string) => {
    const row = rows.find(r => r.includes(`/post/${slug}"`))!;
    const cells = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(m => m[1]);
    return [...cells[1].matchAll(/<span class="hack-line[^"]*">([^<]*)<\/span>/g)].map(m => m[1]);
  };
  expect(entry('healthforce-snowflake-anthropic-hackathon')).toEqual(['1st Place Winner']);
  expect(entry('hearth-housing-navigator-hackathon')).toEqual(['Challenge 02: Housing Stability and Eviction Prevention', 'Squad 7', 'BigQuery Vector Search']);
  expect(entry('recall-storm-gemini-hackathon')).toEqual(['Track 1: Million Token Engineering']);
});
