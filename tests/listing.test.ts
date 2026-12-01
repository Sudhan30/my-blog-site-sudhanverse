import {expect, test} from 'bun:test';
import {renderPage, renderPages, type FixturePost} from './helpers';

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

test('the hackathons table has a caption, six scoped headers, the Result rule and named demo links', async () => {
  const {html} = await renderPage(hacks, '/category/hackathons');
  expect(html).toContain('<caption class="visually-hidden">Hackathon builds</caption>');
  for (const name of ['Date', 'Event', 'Build', 'Track or entry', 'Result', 'Demo']) expect(html).toContain(`<th scope="col">${name}</th>`);
  const rows = html.match(/<tbody>[\s\S]*?<\/tbody>/)![0].split('<tr>').slice(1);
  const win = rows.find(row => row.includes('/post/win'))!;
  const track = rows.find(row => row.includes('/post/track'))!;
  expect(win).toContain('<td class="hack-result"><span class="hack-line">1st Place Winner</span></td>');
  expect(track).toContain('<td class="hack-result"></td>');
  expect(track).toContain('Million Token Track');
  expect(track).toContain('Track 1: Tokens');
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
  expect(html).toContain('<dt>Cloudflare Web Analytics</dt>');
  expect(page.html).toContain('I’m Sudharsana Rajasekaran');
  expect(page.html).toContain('<dt>This site’s own log</dt>');
  expect(html).toContain('A page counter without cookies, added by the network in front of this site. It loads on every visit.');
  expect(html).toContain('A random ID and the name you choose are kept in this browser.');
  expect(html).toContain('Set in Charis SIL, Sofia Sans, Sofia Sans Condensed, Sofia Sans Semi Condensed, Commit Mono and Tiro Tamil, all under the SIL Open Font License 1.1.');
  expect(html).not.toContain('All five');
  expect(html).toContain('As of December 2026.');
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

test('404 echoes the path without a trailing slash and keeps the canonical a valid URL', async () => {
  const page = await renderPage(posts, '/post/missing');
  expect(page.html).toContain('<code class="missing-path">/post/missing</code>');
  const odd = await renderPage(posts, '/tag/100%25');
  expect(odd.html).not.toMatch(/<link rel="canonical" href="[^"]*%(?![0-9A-Fa-f]{2})/);
});

test('404 lists at most five posts, newest first', async () => {
  const many: FixturePost[] = Array.from({length: 7}, (_, i) => ({slug: `p${i}`, title: `Post ${i}`, date: `2026-0${i + 1}-10`}));
  const page = await renderPage(many, '/nope');
  const slugs = [...page.html.matchAll(/class="ledger-link" href="\/post\/(p\d)"/g)].map(m => m[1]);
  expect(slugs).toEqual(['p6', 'p5', 'p4', 'p3', 'p2']);
  expect(page.html).toContain('<section class="missing-newest register-offset"');
  expect(page.html).toContain('<ul class="ledger">');
});
