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

test('an empty known category is 200, noindex and not linked from the tabs', async () => {
  const page = await renderPage(posts, '/category/open-source');
  expect(page.status).toBe(200);
  expect(page.html).toContain('Nothing here yet.');
  expect(page.html).toContain('noindex');
  expect(page.html).not.toContain('href="/category/open-source"');
});

test('the category sentence handles one and many', async () => {
  const many = await renderPage(posts, '/category/engineering');
  expect(many.html).toContain('3 build logs: apps, AI systems and the infrastructure behind my sites.');
  const one = await renderPage([posts[0]], '/category/engineering');
  expect(one.html).toContain('1 build log: apps, AI systems and the infrastructure behind my sites.');
  expect(many.html).toContain('aria-label="Browse writing"');
});

test('rows are grouped by year, newest first', async () => {
  const {html} = await renderPage(posts, '/category/engineering');
  const y2026 = html.indexOf('id="year-2026"');
  const y2025 = html.indexOf('id="year-2025"');
  expect(y2026).toBeGreaterThan(-1);
  expect(y2025).toBeGreaterThan(y2026);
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
  const single = await renderPage([posts[0]], '/tag/android');
  expect(single.html).toContain('1 post on this topic.');
});
