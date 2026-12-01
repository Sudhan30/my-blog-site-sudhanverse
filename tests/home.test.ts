import {expect, test} from 'bun:test';
import {readFileSync} from 'node:fs';
import {renderPage, renderPages, renderRealPages, type FixturePost} from './helpers';
import {SELECTED_WORK} from '../src/lib/selected-work';
import {HOME_DESCRIPTION, SOCIAL, TAGLINE} from '../src/lib/site';

// Needs a prior `bun run build`. Fixture posts carry only what the test needs.

const slugOf = (html: string) => [...html.matchAll(/href="\/post\/([^"#]+)"/g)].map(m => m[1]);
const cards = (html: string) => {
  const start = html.indexOf('archive-rows');
  return html.slice(start, html.indexOf('</ul>', start));
};

const SELECTED_FIXTURES: FixturePost[] = SELECTED_WORK.map((row, i) => ({
  slug: row.slug, date: `2026-11-0${i + 1}`, category: i === 0 ? 'hackathon' : 'engineering',
}));

test('Selected work links the right posts, label and name, and the foot line links to the archive', async () => {
  const {html} = await renderPage(SELECTED_FIXTURES, '/');
  const box = html.match(/<aside class="hero-box"[\s\S]*?<\/aside>/)?.[0] ?? '';
  expect(box).toContain('class="title-sub hero-box-title"');
  expect(box).toContain('Selected work');
  expect((box.match(/class="label-row"/g) || []).length).toBe(4);
  for (const row of SELECTED_WORK) {
    expect(box).toContain(`<dt>${row.label}</dt>`);
    expect(box).toContain(`<a class="link-action in-text" href="/post/${row.slug}">${row.name}</a>`);
  }
  expect(box).toContain('Anthropic\u00a0×\u00a0Snowflake');
  expect(box).toContain('All 4 posts');
  expect(box).toContain('href="/#latest"');
  expect(box.replace(/href="[^"]*"/g, '')).not.toMatch(/#\w/);
});

test('Selected work skips rows that do not resolve, keeps the heading, and is absent with no posts', async () => {
  const some = await renderPage([SELECTED_FIXTURES[1], {slug: 'other'}], '/');
  const box = some.html.match(/<aside class="hero-box"[\s\S]*?<\/aside>/)?.[0] ?? '';
  expect((box.match(/class="label-row"/g) || []).length).toBe(1);
  expect(box).toContain('BabbleScribe');

  const none = await renderPage([{slug: 'plain'}], '/');
  const bare = none.html.match(/<aside class="hero-box"[\s\S]*?<\/aside>/)?.[0] ?? '';
  expect(bare).toContain('Selected work');
  expect(bare).not.toContain('label-row');
  expect(bare).toContain('<a class="link-action" href="/#latest">1 post</a>');

  const empty = await renderPage([], '/');
  expect(empty.status).toBe(200);
  expect(empty.html).not.toContain('class="hero-box"');
  expect(empty.html).toContain('class="hero is-solo"');
  expect(empty.html).toContain('There are no posts yet.');
});

test('the hero: meta description, one h1, the tagline, a secondary button and two external links, no post link', async () => {
  const {html} = await renderPage([{slug: 'a-post', featured: true}], '/');
  expect(html).toContain(`name="description" content="${HOME_DESCRIPTION}"`);
  expect((html.match(/<h1[ >]/g) || []).length).toBe(1);
  expect(html).toContain(`<h1 class="title-display hero-title" id="hero-title">${TAGLINE}</h1>`);
  const hero = html.match(/<section class="hero"[\s\S]*?<\/section>/)?.[0] ?? '';
  expect(hero).toContain("I’m Sudharsana Rajasekaran, a Staff Data Engineer. I build data platforms for a living. On my own time I build things and write up how they went: AI agents with hackathon teams, an Android voice typing app, and the cluster behind this site.");
  expect(hero).toContain('<a class="btn btn-secondary" href="/about">About me</a>');
  expect(hero).toContain(`<a class="link-action" href="${SOCIAL.portfolio}" target="_blank" rel="noopener">Portfolio</a>`);
  expect(hero).toContain(`<a class="link-action" href="${SOCIAL.github}" target="_blank" rel="noopener">GitHub</a>`);
  expect(hero).not.toContain('/post/');
  expect(hero.indexOf('<h1')).toBeLessThan(hero.indexOf('class="lead'));
});

test('the featured box: title, meta line, excerpt, highlights, actions in order, one link per control', async () => {
  const html = (await renderPage([
    {slug: 'new', date: '2026-11-20'},
    {slug: 'feat', date: '2026-11-18', featured: true, title: "Don't stop", category: 'hackathon', badge: 'Squad 7', excerpt: 'The excerpt.',
      cover: '/assets/images/k3s-gitops-flow.svg', video: '/assets/video/x.mp4', highlights: ['One', 'Two', 'Three', 'Four'], readTime: 6},
  ], '/')).html;
  const box = html.match(/<section class="feature-story"[\s\S]*?<\/section>/)?.[0] ?? '';
  const order = ['<h2 class="feature-title"', 'class="meta-line', 'class="text-small feature-excerpt"', '<ul class="feature-highlights"', '>Read the post<', '>Watch the demo<', '<a class="feature-media'];
  const at = order.map(token => box.indexOf(token));
  expect(at.every(i => i >= 0)).toBe(true);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
  expect(box).toContain('Hackathons');
  expect(box).toContain('Nov 18, 2026');
  expect(box).toContain('6 min');
  expect(box).toContain('Squad 7');
  expect(box).toContain('Don’t stop');
  expect((box.match(/<li>/g) || []).length).toBe(3);
  expect(box).not.toContain('Four');
  expect(box).toContain('href="/post/feat#recording">Watch the demo</a>');
  expect(box).toContain('tabindex="-1" aria-hidden="true"');
  expect(box).toContain('is-diagram');
  expect(box).not.toMatch(/[·→↗↓▶]/);
  // The post link appears once as the title, once as the action, and once on the hidden picture.
  expect(slugOf(box).filter(s => s === 'feat').length).toBe(3);
});

test('a featured post without a video has no demo link, and a screenshot is not marked as a diagram', async () => {
  const html = (await renderPage([{slug: 'feat', featured: true, cover: '/assets/images/babblescribe/x.png'}], '/')).html;
  const box = html.match(/<section class="feature-story"[\s\S]*?<\/section>/)?.[0] ?? '';
  expect(box).not.toContain('Watch the demo');
  expect(box).not.toContain('#recording');
  expect(box).not.toContain('is-diagram');
  expect(box).toContain('Read the post');
});

test('a card meta line reads category, date and time, and a result badge leads it', async () => {
  const {html} = await renderPage([
    {slug: 'win', date: '2026-10-23', category: 'hackathon', badge: '1st Place Winner', readTime: 9, excerpt: 'Won it.', video: '/v.mp4'},
    {slug: 'plain', date: '2026-12-01', readTime: 5, badge: 'Squad 7 · BigQuery'},
  ], '/');
  const list = cards(html);
  expect(list).toContain('<strong class="meta-strong meta-part-short">1st Place Winner</strong>, <span class="meta-part-short">Hackathons</span>, <time datetime="2026-10-23" class="meta-part-short">Oct 23, 2026</time>, <span class="meta-part-short">9 min</span>');
  expect(list).toContain('<span class="meta-part-short">Engineering</span>, <time datetime="2026-12-01" class="meta-part-short">Dec 1, 2026</time>, <span class="meta-part-short">5 min</span>');
  // A badge that is not a result never appears on a card.
  expect(list).not.toContain('Squad 7');
  expect(list).toContain('Demo video');
  expect(list).toContain('data-engagement-slug="win"');
  expect(list).toContain('class="eng-likes"');
  expect(list).toContain('class="eng-comments"');
  expect(list).not.toMatch(/[→▶·↗]/);
});

test('each card is one link, with no hashtag, chip or pill, and the first non engineering card keeps its anchor', async () => {
  const {html} = await renderPage([
    {slug: 'one', date: '2026-11-12', tags: ['alpha', 'beta']},
    {slug: 'hack', date: '2026-11-11', category: 'hackathon', tags: ['gamma']},
  ], '/');
  const list = cards(html);
  expect((list.match(/<li class="card"/g) || []).length).toBe(2);
  expect((list.match(/href="\/post\//g) || []).length).toBe(2);
  expect(list).toContain('<li class="card" id="hackathons">');
  expect(list).not.toContain('id="engineering"');
  expect(list).not.toContain('cat-pill');
  expect(list).not.toContain('chips');
  const text = html.slice(html.indexOf('class="container home"'), html.indexOf('<footer')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  expect(text).not.toMatch(/#\w/);
  expect(html).not.toContain('Open source archive');
});

test('category tabs show the total and each category with posts; a category with no posts is linked nowhere', async () => {
  const {html} = await renderPage([{slug: 'one'}, {slug: 'two'}, {slug: 'three', category: 'hackathon'}], '/');
  const tabs = html.match(/<nav class="text-tabs" aria-label="Filter writing">[\s\S]*?<\/nav>/)?.[0] ?? '';
  expect(tabs).toContain('href="/#latest" aria-current="page"');
  expect(tabs).toContain('<span class="text-tab-label">All</span>');
  expect(tabs).toContain('<span class="text-tab-label">All</span> <span class="text-tab-count">');
  expect(tabs).toContain('3<span class="visually-hidden"> posts</span>');
  expect(tabs.indexOf('Engineering')).toBeLessThan(tabs.indexOf('Hackathons'));
  expect(tabs).toContain('href="/?category=engineering#latest"');
  expect(tabs).toContain('href="/?category=hackathon#latest"');
  expect(tabs).not.toContain('open-source');
  expect(html).not.toContain('/category/open-source');
  expect(html).not.toContain('href="/open-source');
  expect(html).not.toContain('Open source');

  const filtered = (await renderPage([{slug: 'one'}], '/?category=hackathon')).html;
  expect(filtered).toContain('<span class="text-tab-label">All</span>');
  expect(filtered).not.toContain('Hackathons');
});

test('a selected category tab is current and the filter form keeps the hidden category and the query field', async () => {
  const {html} = await renderPage([{slug: 'one'}, {slug: 'hack', category: 'hackathon'}], '/?category=hackathon');
  expect(html).toContain('href="/?category=hackathon#latest" aria-current="page"');
  const form = html.match(/<form class="archive-filter"[\s\S]*?<\/form>/)?.[0] ?? '';
  expect(form).toContain('method="get"');
  expect(form).toContain('<input type="hidden" name="category" value="hackathon"');
  expect(form).toContain('name="q"');
  expect(form).toContain('maxlength="160"');
  expect(form).toContain('type="search"');
  expect(form).toContain('<label class="visually-hidden" for="archive-search">Search titles and topics</label>');
  expect(form).toContain('placeholder="Search titles and topics"');
  expect(form).toContain('>Filter</button>');
  expect(html).toContain('<section class="archive" id="latest" aria-labelledby="archive-title">');
  expect(html).toContain('<h2 class="title-section" id="archive-title">Writing</h2>');
});

test('result lines keep the pinned strings and the query is escaped', async () => {
  const posts: FixturePost[] = [{slug: 'agent-notes', title: 'Agent notes'}, {slug: 'other', title: 'Other'}];
  const pages = await renderPages(posts, ['/?q=agent', '/?q=nothing', '/?category=engineering&q=agent', '/?q=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E', '/?q=%E0%A4%A']);
  expect(pages['/?q=agent'].html).toContain('1 article matching');
  expect(pages['/?q=agent'].html).toContain('name="robots" content="noindex, follow"');
  expect(pages['/?q=agent'].html).toContain('<a class="link-action in-text" href="/#latest">Clear search</a>');
  expect(pages['/?category=engineering&q=agent'].html).toContain('href="/?category=engineering#latest">Clear search');
  expect(pages['/?q=nothing'].html).toContain('No articles matching');
  expect(pages['/?q=nothing'].html).toMatch(/<p class="empty-note[^"]*">Try fewer words or another category\.<\/p>/);
  expect(pages['/?q=nothing'].html).not.toContain('class="card"');
  const hostile = pages['/?q=%22%3E%3Cscript%3Ealert(1)%3C%2Fscript%3E'];
  expect(hostile.status).toBe(200);
  expect(hostile.html).not.toContain('value=""><script>');
  expect(hostile.html).toContain('value="&quot;');
  expect(hostile.html).toContain('matching “&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;”');
  expect(pages['/?q=%E0%A4%A'].status).toBe(200);
});

test('the home page has no noindex without a query, and has it with one', async () => {
  const pages = await renderPages([{slug: 'a'}], ['/', '/?q=a']);
  expect(pages['/'].html).not.toContain('name="robots" content="noindex');
  expect(pages['/?q=a'].html).toContain('name="robots" content="noindex, follow"');
});

test('the closing band: about box, portrait, exact paragraph, links, and the email box', async () => {
  const {html} = await renderPage([{slug: 'a', tags: ['k3s']}], '/');
  const about = html.match(/<section class="closing-box" aria-labelledby="about-title">[\s\S]*?<\/section>/)?.[0] ?? '';
  expect(about).toContain('<h2 class="title-sub closing-title" id="about-title">About me</h2>');
  expect(about).toContain('src="/assets/images/author-portrait-400.jpg" alt="" width="112" height="112"');
  expect(about).toContain('<p class="title-label">Sudharsana Rajasekaran</p>');
  expect(about).toContain('<p class="closing-role">Staff Data Engineer</p>');
  expect(about).toMatch(/<dt>Writes<\/dt>\s*<dd>Every post here is a first hand build log\. If it describes a system, I built it, on my own or with a hackathon team, and it ran\.<\/dd>/);
  expect(about).toMatch(/<dt>Elsewhere<\/dt>/);
  for (const name of ['Portfolio', 'GitHub', 'LinkedIn']) expect(about).toContain(`>${name}</a>`);
  expect(about).toContain('<a class="link-action" href="/about">More about me</a>');
  expect(about).toContain('<dl class="label-rows label-rows-side label-rows-label closing-rows"');
  expect(about).not.toContain('float');
  const email = html.match(/<section class="closing-box" aria-labelledby="email-title">[\s\S]*?<\/section>/)?.[0] ?? '';
  expect(email).toContain('New posts by email');
  expect(email).toContain('A short email when a new post is published.');
  expect(email).toContain('<h2 class="title-sub closing-title" id="email-title">');
  expect(email).not.toContain('Browse by topic:');
  expect(email).toMatch(/<dt>Topics<\/dt>\s*<dd>\s*<ul class="inline-list topics-line">/);
  expect(email).toContain('<dl class="label-rows label-rows-side label-rows-label closing-rows closing-rows-end"');
});

test('topics: eight most used by count then name, display names, raw tags in the URL, the rest in a disclosure', async () => {
  const posts: FixturePost[] = [
    {slug: 'p1', tags: ['ai-agents', 'k3s', 'zeta', 'google-cloud', 'plain-tag', 'sql', 'llm', 'gcp', 'mid', 'rare-a', 'rare-b']},
    {slug: 'p2', tags: ['ai-agents', 'k3s', 'zeta', 'mid']},
    {slug: 'p3', tags: ['ai-agents', 'k3s']},
    {slug: 'p4', tags: ['ai-agents']},
  ];
  const {html} = await renderPage(posts, '/');
  const line = html.match(/<ul class="inline-list topics-line">[\s\S]*?<\/ul>/)?.[0] ?? '';
  const names = [...line.matchAll(/<a class="link-inline" href="\/tag\/([^"]+)">([^<]+)<\/a>/g)].map(m => [m[1], m[2]]);
  expect(names.length).toBe(8);
  // Count descending, then alphabetical by tag.
  expect(names.map(n => n[0])).toEqual(['ai-agents', 'k3s', 'mid', 'zeta', 'gcp', 'google-cloud', 'llm', 'plain-tag']);
  expect(names[0][1]).toBe('AI agents');
  expect(names[1][1]).toBe('K3s');
  expect(names[4][1]).toBe('GCP');
  expect(names[5][1]).toBe('Google Cloud');
  expect(names[7][1]).toBe('plain tag');
  const more = html.match(/<details class="topics-more">[\s\S]*?<\/details>/)?.[0] ?? '';
  expect(more).toContain('All 11 topics');
  // The disclosure is the foot of the email box, after the Topics row.
  expect(html.indexOf('<dt>Topics</dt>')).toBeLessThan(html.indexOf('<details class="topics-more">'));
  expect(more).toContain('href="/tag/rare-a">rare a</a>');
  expect(more).toContain('href="/tag/sql">SQL</a>');
  expect(line).not.toContain('rare-a');
});

test('no disclosure when eight topics or fewer exist, and no topic block when there are none', async () => {
  const few = (await renderPage([{slug: 'a', tags: ['x', 'y']}], '/')).html;
  expect(few).toContain('<dt>Topics</dt>');
  expect(few).not.toContain('topics-more');
  const none = (await renderPage([{slug: 'a'}], '/')).html;
  expect(none).not.toContain('<dt>Topics</dt>');
  expect(none).not.toContain('Browse by topic:');
});

test('every link on the home page has a link role, and no retired phrase or separator glyph appears in the home markup', async () => {
  const {html} = await renderPage([...SELECTED_FIXTURES, {slug: 'feat', featured: true, video: '/v.mp4', highlights: ['a', 'b']}], '/');
  const main = html.slice(html.indexOf('class="container home"'), html.indexOf('<footer'));
  // The tab links are styled by their component; every other link carries a role class.
  const anchors = [...main.replace(/<nav class="text-tabs"[\s\S]*?<\/nav>/g, '').matchAll(/<a ([^>]*)>/g)].map(m => m[1]);
  expect(anchors.length).toBeGreaterThan(10);
  for (const attrs of anchors) {
    expect(attrs).toMatch(/class="[^"]*\b(link-inline|link-action|link-list|btn)\b|^class="feature-media/);
  }
  for (const phrase of ['deep dive', 'Explore', 'Stay Updated', 'No noise', 'Next up', 'Reader Pulse', 'System Specs', 'At a Glance', 'Applause ·']) {
    expect(main).not.toContain(phrase);
  }
  expect(main).not.toMatch(/[→↗↓▶]/);
  expect(main).not.toMatch(/ · /);
  expect(main).not.toContain('<style');
});

test('the real home page shows the four Selected work rows and links no empty category', async () => {
  const {'/': home} = await renderRealPages(['/']);
  expect(home.status).toBe(200);
  const box = home.html.match(/<aside class="hero-box"[\s\S]*?<\/aside>/)?.[0] ?? '';
  for (const row of SELECTED_WORK) expect(box).toContain(`href="/post/${row.slug}"`);
  expect((box.match(/class="label-row"/g) || []).length).toBe(4);
  expect(home.html).not.toContain('Open source archive');
  expect(home.html).not.toContain('href="/category/open-source"');
  expect(home.html).not.toContain('class="card-engagement" data-engagement-slug="" ');
});

test('nothing sits above the hero h1 or the featured title, and frontmatter separators are never printed', async () => {
  const {html} = await renderPage([{slug: 'feat', featured: true, badge: 'Squad 7 · BigQuery', highlights: ['Scale: 1 · 2 · 3']}], '/');
  expect(html).toMatch(/<section class="hero" aria-labelledby="hero-title">\s*<div class="hero-copy">\s*<h1 /);
  const box = html.match(/<section class="feature-story"[\s\S]*?<\/section>/)?.[0] ?? '';
  expect(box).toMatch(/^<section class="feature-story" aria-labelledby="feature-title">\s*<div class="feature-box">\s*<div class="feature-copy">\s*<h2 class="feature-title"/);
  expect(box).not.toContain('·');
  expect(box).toContain('<span class="meta-part-short">Squad 7</span>, <span class="meta-part-short">BigQuery</span>');
  expect(box).toContain('<li>Scale: 1, 2, 3</li>');
});

test('cards: an h3 title through displayText, hidden counts, diagram covers, demo text only with a video', async () => {
  const {html} = await renderPage([
    {slug: 'vid', date: '2026-11-12', title: "Don't", video: '/v.mp4', cover: '/assets/images/k3s-gitops-flow.svg'},
    {slug: 'pic', date: '2026-11-11', cover: '/assets/video/hearth-poster.jpg'},
  ], '/');
  const list = cards(html);
  expect(list).toContain('<h3 class="title-sub card-heading"><a class="link-list card-link" href="/post/vid">Don’t</a></h3>');
  expect((list.match(/Demo video/g) || []).length).toBe(1);
  expect((list.match(/class="is-diagram"/g) || []).length).toBe(1);
  expect((list.match(/is-contained/g) || []).length).toBe(1);
  expect((list.match(/data-engagement-slug="[^"]+" hidden/g) || []).length).toBe(2);
  expect((list.match(/<span class="eng-stat" hidden>/g) || []).length).toBe(4);
});

test('the plural result line, tabs that keep the query, the form target, and external links', async () => {
  const {html} = await renderPage([{slug: 'agent-one'}, {slug: 'agent-two'}, {slug: 'hack', category: 'hackathon'}], '/?q=agent');
  expect(html).toContain('2 articles matching');
  expect(html).toContain('href="/?category=engineering&amp;q=agent#latest"');
  expect(html).toContain('href="/?category=hackathon&amp;q=agent#latest"');
  expect(html).toContain('<form class="archive-filter" action="/#latest" method="get"');
  const about = html.match(/<section class="closing-box" aria-labelledby="about-title">[\s\S]*?<\/section>/)?.[0] ?? '';
  expect((about.match(/target="_blank" rel="noopener"/g) || []).length).toBe(3);
});

test('the Selected work foot link goes to the unfiltered archive on a filtered page, with a singular label', async () => {
  const filtered = await renderPage(SELECTED_FIXTURES, '/?category=hackathon&q=a');
  expect(filtered.html.match(/<aside class="hero-box"[\s\S]*?<\/aside>/)?.[0]).toContain('<a class="link-action" href="/#latest">All 4 posts</a>');
  const one = await renderPage([{slug: 'solo'}], '/?q=zzzz');
  expect(one.html.match(/<aside class="hero-box"[\s\S]*?<\/aside>/)?.[0]).toContain('<a class="link-action" href="/#latest">1 post</a>');
});

test('the hero lead has a typographic apostrophe', async () => {
  const {html} = await renderPage([{slug: 'a'}], '/');
  expect(html).toContain('I’m Sudharsana Rajasekaran');
});

test('with a query the tab counts follow the matches and a category hides only at an unfiltered zero', async () => {
  const {html} = await renderPage([
    {slug: 'agent-one'}, {slug: 'agent-two'}, {slug: 'plain'}, {slug: 'hack', category: 'hackathon'},
  ], '/?q=agent');
  const tabs = html.match(/<nav[\s\S]*?<\/nav>/g)?.find(nav => nav.includes('Filter writing')) ?? '';
  expect(tabs.replace(/<[^>]+>/g, '')).toMatch(/All 2 postsEngineering 2 postsHackathons$/);
  const plain = await renderPage([{slug: 'agent-one'}, {slug: 'plain'}], '/?q=agent');
  expect(plain.html).not.toContain('category=hackathon');
});

test('the closing about box has the Elsewhere row as an inline list and More about me as the foot line', async () => {
  const {html} = await renderPage([{slug: 'a'}], '/');
  const about = html.match(/<section class="closing-box" aria-labelledby="about-title">[\s\S]*?<\/section>/)?.[0] ?? '';
  expect(about).not.toContain('<span>Elsewhere:</span>');
  expect(about).toMatch(/<dt>Elsewhere<\/dt>\s*<dd>\s*<ul class="inline-list">\s*<li><a class="link-inline" href="[^"]+" target="_blank" rel="noopener">Portfolio<\/a><\/li>/);
  expect(about).not.toContain('link-list');
  expect(about).toContain('<p class="closing-more"><a class="link-action" href="/about">More about me</a></p>');
});

test('the topics disclosure marker is themed in the quiet ink', () => {
  const css = readFileSync(new URL('../src/styles/home.css', import.meta.url), 'utf8');
  expect(css).toMatch(/\.topics-summary::marker,\s*\.topics-summary::-webkit-details-marker\s*\{\s*color: var\(--ink-3\)/);
});
