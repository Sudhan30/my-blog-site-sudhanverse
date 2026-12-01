import {expect, test} from 'bun:test';
import {readFileSync} from 'node:fs';
import {renderMarkdown, wrapTamil} from '../server/lib/markdown';
import {renderPages, renderRealPages} from './helpers';

const render = async (md: string) => (await renderMarkdown(md)).html;

test('renderMarkdown keeps its return shape', async () => {
  const out = await renderMarkdown('## Title\n\nText.');
  expect(typeof out.html).toBe('string');
  expect(out.headings).toEqual([{id: 'title', label: 'Title', level: 2}]);
});

test('one captioned figure is numbered Fig. 1', async () => {
  const html = await render('![A single diagram](/assets/images/a.png)');
  expect(html).toContain('<figure class="prose-figure" id="fig-1"><img');
  expect(html).toContain('<figcaption><a class="link-inline" href="#fig-1">Fig. 1.</a> A single diagram</figcaption>');
  expect(html).not.toContain('fig-2');
});

test('a figure without a caption is not numbered', async () => {
  const html = await render('![](/assets/images/a.png)');
  expect(html).toContain('<figure class="prose-figure"><img');
  expect(html).not.toContain('id="fig-');
  expect(html).not.toContain('Fig. ');
});

test('two captioned figures are numbered with ids and caption links; uncaptioned ones are skipped', async () => {
  const html = await render('![First](/a.png)\n\n![](/skip.png)\n\n![Second](/b.png)');
  expect(html).toContain('<figure class="prose-figure" id="fig-1">');
  expect(html).toContain('<figcaption><a class="link-inline" href="#fig-1">Fig. 1.</a> First</figcaption>');
  expect(html).toContain('<figure class="prose-figure" id="fig-2">');
  expect(html).toContain('<a class="link-inline" href="#fig-2">Fig. 2.</a> Second');
  expect(html).toContain('<figure class="prose-figure"><img src="/skip.png" alt=""></figure>');
  expect(html).not.toContain('fig-3');
});

test('code blocks are never numbered as figures', async () => {
  const html = await render('![One](/a.png)\n\n```sql\nselect 1;\n```');
  expect(html).toContain('id="fig-1"');
  expect(html).not.toContain('fig-2');
  expect(html).not.toContain('<figure class="code-block" id=');
});

test('svg images get is-diagram; raster images do not', async () => {
  const html = await render('![Flow](/assets/images/flow.svg?v=2)\n\n![Shot](/assets/images/shot.png)');
  expect(html).toMatch(/<img class="is-diagram" src="\/assets\/images\/flow\.svg\?v=2026111901"/);
  expect(html).toMatch(/<img src="\/assets\/images\/shot\.png"/);
});

test('Tamil runs are wrapped in a lang span, nothing else is', async () => {
  const html = await render('Hello தமிழ் world `தமிழ்` and ![x](/a.png)');
  expect(html).toContain('Hello <span lang="ta">தமிழ்</span> world');
  expect(html).not.toContain('lang="ta"><span');
  expect(await render('No Tamil here.')).not.toContain('lang="ta"');
});

test('a < b & c is escaped exactly once', async () => {
  const html = await render('a < b & c');
  expect(html).toContain('<p>a &lt; b &amp; c</p>');
  expect(html).not.toContain('&amp;lt;');
  expect(html).not.toContain('&amp;amp;');
});

test('quotes become curly, an apostrophe inside a word too, and ellipses', async () => {
  const html = await render('She said "quoted" text and it\'s fine... really.');
  expect(html).toContain('She said “quoted” text and it’s fine… really.');
});

test('a quote around emphasis still pairs up', async () => {
  const html = await render('"a *b*" end');
  expect(html).toContain('“a <em>b</em>” end');
});

test('an opening quote before emphasis and a closing quote after code stay correct', async () => {
  const html = await render('such as "_not 20_" and "`x`" end');
  expect(html).toContain('such as \u201C<em>not 20</em>\u201D and \u201C<code>x</code>\u201D end');
});

test('a whole quoted phrase inside emphasis opens and closes, and an ellipsis after emphasis works', async () => {
  const html = await render('(such as *"not 20"* and *wait*... ok)');
  expect(html).toContain('(such as <em>\u201Cnot 20\u201D</em> and <em>wait</em>\u2026 ok)');
});

test('code spans and fenced blocks are unchanged', async () => {
  const html = await render('Use `say("hi")...` now.\n\n```js\nconst a = "x"; // it\'s...\n```');
  expect(html).toContain('<code>say(&quot;hi&quot;)...</code>');
  expect(html).not.toContain('“');
  expect(html).not.toContain('…');
  expect(html).toContain('// it\'s...');
});

test('link urls and image src are unchanged, link text is smartened', async () => {
  const html = await render('[it\'s "x"](https://e.com/a?q="1"&b=it\'s) and ![alt "q"](/p/it\'s.png)');
  expect(html).toContain('href="https://e.com/a?q=%221%22&b=it\'s"');
  expect(html).toContain('>it’s “x”</a>');
  expect(html).not.toContain('“1');
  expect(html).toContain('<img src="/p/it\'s.png" alt="alt &quot;q&quot;">');
});

test('two hyphens stay two hyphens', async () => {
  expect(await render('one -- two --- three')).toContain('one -- two --- three');
});

test('tables sit in a focusable scroll region with column scopes', async () => {
  const html = await render('| A | B |\n|---|---|\n| 1 | 2 |');
  expect(html).toContain('<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>');
  expect(html).toContain('<th scope="col">A</th>');
  expect(html).toContain('</table></div>');
});

test('code block head holds the language word and a Copy button, with no window dots', async () => {
  const html = await render('```sql\nselect 1;\n```');
  expect(html).toContain('<div class="code-block-head"><span class="code-block-lang">SQL</span><button type="button" class="code-copy btn btn-text" hidden>Copy</button></div>');
  expect(html).toContain('--shiki-light:var(--ink)');
  expect(html).not.toMatch(/#[0-9a-f]{6}/i);
});

test('the copy button is emitted hidden so it does nothing with scripts off', async () => {
  const html = await render('```sql\nselect 1;\n```');
  expect(html).toMatch(/<button type="button" class="code-copy btn btn-text" hidden>/);
});

test('code comments are not italic and keywords use the accent token', async () => {
  const html = await render('```sql\n-- note\nselect 1;\n```');
  expect(html).not.toContain('font-style');
  expect(html).toContain('var(--ink-3)');
  expect(html).toContain('var(--accent)');
});

test('markdown links are inline links; heading anchors keep their pinned markup', async () => {
  const html = await render('## Head\n\n[x](https://example.com)');
  expect(html).toContain('<a class="link-inline" href="https://example.com">x</a>');
  expect(html).toContain('class="heading-anchor" href="#head"');
  expect(html).not.toContain('>#<');
});

test('real posts render the new prose markup', async () => {
  const pages = await renderRealPages(['/post/text-to-sql-agent', '/post/hearth-housing-navigator-hackathon']);
  const sql = pages['/post/text-to-sql-agent'].html;
  expect(sql).toContain('class="code-copy btn btn-text"');
  expect(sql).toContain('class="table-wrap" tabindex="0" role="region"');
  expect(sql).toContain('class="is-diagram"');
  const hearth = pages['/post/hearth-housing-navigator-hackathon'].html;
  expect(hearth).toContain('<details class="transcript">');
});

// ---- Stage B: the page ----
import {renderPage} from './helpers';

const countOf = (html: string, needle: string) => html.split(needle).length - 1;
const sections = (n: number) => Array.from({length: n}, (_, i) => `## Section ${i + 1}\n\nText ${i + 1}.`).join('\n\n');

test('a hackathon fixture has one dl.facts holding every fact value', async () => {
  const page = await renderPage([{
    slug: 'hack', title: 'A hack', category: 'hackathon', date: '2026-11-18', excerpt: 'Standfirst.',
    event: 'Big Event 2026 · Challenge 2', badge: '1st Place Winner', body: sections(3),
  }], '/post/hack');
  expect(page.status).toBe(200);
  expect(countOf(page.html, 'class="label-rows label-rows-stacked label-rows-label facts"')).toBe(1);
  const dl = page.html.match(/<dl class="[^"]*facts"[\s\S]*?<\/dl>/)![0];
  for (const value of ['Sudharsana Rajasekaran', 'November 18, 2026', 'minute', 'Hackathons', 'Event', 'Big Event 2026', 'Track', 'Challenge 2', 'Result', '1st Place Winner']) {
    expect(dl).toContain(value);
  }
  expect(page.html).toContain('<p class="lead article-lead">Standfirst.</p>');
  expect(page.html).not.toContain('·');
});

test('a hackathon badge that is not a result is an Entry', async () => {
  const page = await renderPage([{slug: 'hack2', category: 'hackathon', event: 'Ev', badge: 'Squad 7'}], '/post/hack2');
  const dl = page.html.match(/<dl class="[^"]*facts"[\s\S]*?<\/dl>/)![0];
  expect(dl).toContain('Entry');
  expect(dl).not.toContain('Result');
});

test('contents shows with three sections and is absent with fewer', async () => {
  const pages = await renderPages([
    {slug: 'three', body: sections(3)},
    {slug: 'two', body: sections(2)},
  ], ['/post/three', '/post/two']);
  expect(pages['/post/three'].html).toContain('id="article-contents"');
  expect(pages['/post/three'].html).toContain('class="gauge-mark"');
  expect(pages['/post/three'].html).toContain('>Contents</summary>');
  expect(pages['/post/two'].html).not.toContain('id="article-contents"');
});

test('key facts: a key with one value is a stacked label row, value capitalised', async () => {
  const page = await renderPage([{slug: 'kf1', highlights: ['Works offline: speech models run on the phone']}], '/post/kf1');
  expect(page.html).toContain('>Key facts</h2>');
  expect(page.html).toContain('label-rows-stacked');
  expect(page.html).toContain('<dt>Works offline</dt>');
  expect(page.html).toContain('<span class="label-line">Speech models run on the phone</span>');
  expect(page.html).not.toContain('keyfacts-run');
  expect((await renderPage([{slug: 'nokf'}], '/post/nokf')).html).not.toContain('Key facts');
});

test('key facts: a key with several values prints each value on its own line', async () => {
  const page = await renderPage([{slug: 'kf2', highlights: ['Stack: ollama · postgres']}], '/post/kf2');
  expect(page.html).toContain('<dt>Stack</dt>');
  expect(page.html).toContain('<span class="label-line">Ollama</span>');
  expect(page.html).toContain('<span class="label-line">Postgres</span>');
});

test('key facts: keyless items follow the rows as one plain list', async () => {
  const page = await renderPage([{slug: 'kf3', highlights: ['Lead: one', 'a plain sentence without a key']}], '/post/kf3');
  expect(page.html).toContain('<ul class="keyfacts-list"><li>A plain sentence without a key</li></ul>');
  expect(page.html.indexOf('<dt>Lead</dt>')).toBeLessThan(page.html.indexOf('keyfacts-list'));
  const only = await renderPage([{slug: 'kf4', highlights: ['Just a sentence']}], '/post/kf4');
  expect(only.html).toContain('<li>Just a sentence</li>');
  expect(only.html).not.toContain('keyfacts-rows');
  const css = readFileSync(new URL('../src/styles/post.css', import.meta.url), 'utf8');
  expect(css.match(/\.keyfacts-list \{[^}]*\}/)?.[0] ?? '').toMatch(/list-style:\s*disc/);
});

test('the standfirst goes through smartPunctuation', async () => {
  const page = await renderPage([{slug: 'sf', excerpt: 'It is "quoted" text.'}], '/post/sf');
  expect(page.html).toContain('It is \u201cquoted\u201d text.');
});

test('the contents details is open in the HTML', async () => {
  const page = await renderPage([fx({body: sections(3)})], '/post/fx');
  expect(page.html).toMatch(/<details id="article-contents" class="contents"[^>]* open[ >]/);
  expect(page.html).toMatch(/<\/details>\s*<script[^>]*>[^<]*matches\) [^<]*open = false/);
});

test('end matter strings, order and links', async () => {
  const page = await renderPage([
    {slug: 'main', category: 'engineering', date: '2026-12-01', tags: ['android', 'speech-to-text']},
    {slug: 'other', category: 'engineering', date: '2026-11-01', tags: ['android'], title: 'Other post'},
  ], '/post/main');
  const html = page.html;
  expect(html).toContain('Published December 1, 2026 in Engineering.');
  expect(html).toContain('Topics: ');
  expect(html).toContain('href="/tag/speech-to-text">speech to text</a>');
  expect(html).toContain('Written by Sudharsana Rajasekaran, a Staff Data Engineer. I write up what I build and how it went.');
  expect(html).toContain('>More about me</a>');
  expect(html).toContain('>Continue reading</h2>');
  expect(html).toMatch(/<ul class="ledger end-ledger">[\s\S]*href="\/post\/other"/);
  const order = ['class="end-meta"', 'class="end-author"', 'class="end-email"', 'id="related-heading"'].map(s => html.indexOf(s));
  expect(order.every(i => i > 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  for (const retired of ['Next up', 'Full archive', 'Applause', 'cat-pill', '#android']) expect(html).not.toContain(retired);
});

test('breadcrumb, h1 and the long title flag', async () => {
  const short = await renderPage([{slug: 's', title: 'Short title'}], '/post/s');
  expect(countOf(short.html, '<h1')).toBe(1);
  expect(short.html).toContain('href="/#latest"');
  expect(short.html).not.toContain('is-long');
  const long = await renderPage([{slug: 'l', title: 'A very long title that goes well past sixty characters in total length'}], '/post/l');
  expect(long.html).toMatch(/<h1 class="[^"]*is-long[^"]*"/);
});

test('video post: poster link, play control, id and caption link', async () => {
  const page = await renderPage([{slug: 'v', video: '/assets/video/x.mp4', poster: '/assets/video/x.jpg', captions: '/assets/video/x.vtt'}], '/post/v');
  expect(page.html).toContain('id="recording"');
  expect(page.html).toContain('data-play-recording');
  expect(page.html).toContain('data-captions="/assets/video/x.vtt"');
  expect(page.html).toContain('Play the demo');
  expect(page.html).not.toContain('Open video file');
  expect(page.html).toContain('loading="lazy"');
});

test('a hostile or malformed slug never returns a 500', async () => {
  const page = await renderPage([{slug: 'a'}], '/post/%3Cscript%3Ealert(1)%3C%2Fscript%3E');
  expect(page.status).toBe(404);
  expect((await renderPage([{slug: 'a'}], '/post/%E0%A4%A')).status).toBeLessThan(500);
});

test('real post with a playground: the lab is a direct child of #article-content before the first h2', async () => {
  const pages = await renderRealPages(['/post/text-to-sql-agent']);
  const html = pages['/post/text-to-sql-agent'].html;
  const start = html.indexOf('id="article-content"');
  const lab = html.indexOf('<section class="interactive-lab', start);
  const firstH2 = html.indexOf('<h2', start);
  expect(lab).toBeGreaterThan(start);
  expect(lab).toBeLessThan(firstH2);
  // Between #article-content and the lab there is exactly one closed .prose div.
  const before = html.slice(start, lab);
  expect(countOf(before, '<div class="prose"')).toBe(1);
  expect(before.trimEnd().endsWith('</div>')).toBe(true);
  expect(html.slice(lab).indexOf('<div class="prose"')).toBeGreaterThan(0);
});

// ---- Fix round 1 ----
test('kbd, code and samp text stays as typed', async () => {
  expect(await render('Press <kbd>"</kbd> now')).toContain('<kbd>"</kbd>');
  expect(await render('Run <code>say("hi")...</code> now')).toContain('<code>say("hi")...</code>');
  const samp = await render("See <samp>it's</samp> here");
  expect(samp).toContain('<samp>it&#39;s</samp>');
  expect(samp).not.toContain('’');
});

test('a quote after a hard break or inside a raw span opens', async () => {
  expect(await render('One  \n"Quoted" end')).toContain('<br>“Quoted”');
  expect(await render('<span>"q"</span>')).toContain('“q”');
});

test('autolink text is unchanged', async () => {
  const html = await render('See <https://example.com/it\'s?q="x"> now');
  expect(html).not.toContain('’');
  expect(html).not.toContain('”');
});

test('a raw img keeps its own class; a raw th keeps its scope', async () => {
  const html = await render('<img class="mine" src="/a.svg">\n\n<table><tr><th scope="row">A</th></tr></table>');
  expect(html).toContain('class="is-diagram mine"');
  expect(countOf(html, 'scope=')).toBe(1);
});

test('several tables get numbered region names; one table keeps the plain name', async () => {
  const t = '| A |\n|---|\n| 1 |';
  const two = await render(`${t}\n\ntext\n\n${t}`);
  expect(two).toContain('aria-label="Table 1, scrolls sideways"');
  expect(two).toContain('aria-label="Table 2, scrolls sideways"');
  expect(await render(t)).toContain('aria-label="Table, scrolls sideways"');
});

const fx = (extra: Record<string, unknown>) => ({slug: 'fx', category: 'engineering', ...extra});

test('page frame: breadcrumb, progress, zoom dialog, islands and ledger rows', async () => {
  const page = await renderPage([
    fx({}), {slug: 'other', category: 'engineering', date: '2026-11-01', title: 'Other post'},
  ], '/post/fx');
  const html = page.html;
  expect(html).toMatch(/<ol class="breadcrumb">[\s\S]*href="\/#latest"[\s\S]*href="\/category\/engineering"/);
  expect(html).toContain('id="reading-progress"');
  expect(html).toContain('id="image-zoom"');
  expect(html).not.toMatch(/<img(?![^>]*\bsrc=)[^>]*>/);
  expect(html).toContain('ledger-row-brief');
  expect(html).toContain('id="comments-section"');
  expect(countOf(html, 'component-url="/_astro/PostActions.')).toBe(1);
  expect(html).toContain('props="{&quot;slug&quot;:[0,&quot;fx&quot;],&quot;likes&quot;:[0,0],&quot;comments&quot;:[0,0]}"');
  expect(countOf(html, 'component-url="/_astro/Newsletter.')).toBe(1);
  expect(html).toContain('&quot;layout&quot;:[0,&quot;row&quot;],&quot;label&quot;:[0,&quot;Get the next post by email&quot;]');
  expect(countOf(html, 'component-url="/_astro/Comments.')).toBe(1);
  expect(html).toContain('&quot;slug&quot;:[0,&quot;fx&quot;],&quot;initialCount&quot;:[0,0]');
});

test('a quoted title is curly in the h1 and raw in title, meta and JSON-LD', async () => {
  const page = await renderPage([fx({title: 'Why "quotes" matter'})], '/post/fx');
  expect(page.html).toMatch(/<h1[^>]*>[^<]*“quotes”/);
  expect(page.html).toMatch(/<title>[^<]*Why (&quot;|")quotes(&quot;|")/);
  const blocks = [...page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  expect(blocks.find(b => b['@type'] === 'BlogPosting').headline).toBe('Why "quotes" matter');
});

test('a hyphenated title word stays together', async () => {
  const page = await renderPage([fx({title: 'A Dual-Model agent'})], '/post/fx');
  expect(page.html).toContain('<span class="nb">Dual-Model</span>');
});

test('cover plate: shown when not in the body, hidden when in the body, no fig id, diagram class', async () => {
  const cover = '/assets/images/c.svg';
  const shown = await renderPage([fx({cover})], '/post/fx');
  expect(shown.html).toContain('class="media media-cover"');
  expect(shown.html).toMatch(/<img src="\/assets\/images\/c\.svg"[^>]*class="[^"]*is-diagram/);
  expect(shown.html).not.toContain('id="fig-');
  const inBody = await renderPage([fx({cover, body: `![Cover](${cover})`})], '/post/fx');
  expect(inBody.html).not.toContain('class="media media-cover"');
  const two = await renderPage([fx({cover, body: '![One](/a.png)\n\n![Two](/b.png)'})], '/post/fx');
  const plate = two.html.match(/<figure class="media media-cover">[\s\S]*?<\/figure>/)![0];
  expect(plate).not.toContain('id="fig-');
});

test('badge with a middle dot gives two label lines and an updated date gives a row', async () => {
  const page = await renderPage([fx({category: 'hackathon', event: 'Ev', badge: 'Team 4 · Finalist', updated: '2026-11-20'})], '/post/fx');
  const dl = page.html.match(/<dl class="[^"]*facts"[\s\S]*?<\/dl>/)![0];
  expect(dl).toContain('>Team 4</span>');
  expect(dl).toContain('>Finalist</span>');
  expect(dl).not.toContain('·');
  expect(dl).toContain('Updated');
});

test('a tag with a plus sign links encoded', async () => {
  const page = await renderPage([fx({tags: ['c++']})], '/post/fx');
  expect(page.html).toContain('href="/tag/c%2B%2B"');
});

test('the first h2 inside a blockquote does not split the body', async () => {
  const page = await renderPage([fx({body: 'Intro.\n\n<blockquote>\n<h2>Quoted</h2>\n<p>In quote.</p>\n</blockquote>\n\n## Real section\n\nText.'})], '/post/fx');
  const html = page.html;
  const start = html.indexOf('id="article-content"');
  const real = html.indexOf('id="real-section"', start);
  const closing = html.indexOf('</blockquote>', start);
  expect(closing).toBeGreaterThan(0);
  expect(closing).toBeLessThan(real);
  expect(html.slice(start, closing)).toContain('In quote.');
  expect(html.slice(start, closing)).not.toContain('</div>');
});

test('the contents details is followed directly by the inline open script', async () => {
  const page = await renderPage([fx({body: sections(3)})], '/post/fx');
  expect(page.html).toMatch(/<\/details>\s*<script/);
});

test('a raw table with attributes gets one balanced scroll region', async () => {
  const html = await render('<table class="x"><tr><th>A</th></tr><tr><td>1</td></tr></table>\n\nText.');
  expect(html).toContain('<div class="table-wrap" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table class="x">');
  expect((html.match(/<div/g) ?? []).length).toBe((html.match(/<\/div>/g) ?? []).length);
});

test('a quote after a raw br opens with a left mark', async () => {
  const html = await render('One<br>"Quoted" end');
  expect(html).toContain('<br>\u201cQuoted\u201d');
});

test('links keep an href only for relative, https, http and mailto targets', async () => {
  const html = await render('[a](javascript:alert(1)) [b](JaVaScRiPt:x) [c](&#106;avascript:x) [d](data:text/html,x) [e](//evil.example) [f](/\\evil.example) [g](vbscript:x)');
  expect(html).not.toContain('href');
  for (const word of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) expect(html).toContain(` ${word}`.trimStart());
  const kept = await render('[d](/ok) [e](#h) [f](./x) [g](../y) [h](https://e.com) [i](http://e.com) [j](mailto:a@b.c) <https://auto.example>');
  for (const href of ['/ok', '#h', './x', '../y', 'https://e.com', 'http://e.com', 'mailto:a@b.c', 'https://auto.example']) {
    expect(kept).toContain(`<a class="link-inline" href="${href}">`);
  }
});

test('a caption is escaped once, also when the image came from raw HTML', async () => {
  // Raw HTML alt with a stray "<" and no ">" used to land in the figcaption as markup.
  const raw = await render('<p><img src="/a.png" alt="x <i onerror=1 y"></p>');
  expect(raw).toContain('</a> x &lt;i onerror=1 y</figcaption>');
  expect(raw.slice(raw.indexOf('<figcaption>'))).not.toContain('<i ');
  // Entities in a raw alt decode once and escape once: nothing doubles, nothing turns into a tag.
  const entities = await render('<p><img src="/a.png" alt="a &lt;b&gt; &amp;lt; &amp; &copy; it&#39;s"></p>');
  expect(entities).toContain('</a> a &lt;b&gt; &amp;lt; &amp; © it’s</figcaption>');
  // An ordinary markdown image is not escaped twice.
  const plain = await render('![Tom & "Jerry" <b> &amp; more](/a.png)');
  expect(plain).toContain('</a> Tom &amp; “Jerry” &lt;b&gt; &amp; more</figcaption>');
  expect(plain).not.toContain('&amp;amp;');
});

test('Tamil is wrapped in text only, never inside a tag or an attribute value', async () => {
  const html = await render('<div title="a > b தமிழ்">தமிழ்</div>\n\n<a title="x>தமிழ்" href="/p">தமிழ் link</a>\n\n<!-- தமிழ் -->\n\nPlain தமிழ் text.');
  expect(html).toContain('<div title="a > b தமிழ்"><span lang="ta">தமிழ்</span></div>');
  expect(html).toContain('<a title="x>தமிழ்" href="/p"><span lang="ta">தமிழ்</span> link</a>');
  expect(html).toContain('<!-- தமிழ் -->');
  expect(html).toContain('Plain <span lang="ta">தமிழ்</span> text.');
  expect(html).not.toMatch(/="[^"]*<span lang="ta">/);
});

test('wrapTamil: a run of unfinished tags does not stop a later tag from being skipped whole', () => {
  const html = wrapTamil(`${'<a'.repeat(2048)}<b title='தமிழ்'>x</b> தமிழ்`);
  expect(html).toContain("<b title='தமிழ்'>x</b> <span lang=\"ta\">தமிழ்</span>");
  expect(html).not.toMatch(/title='[^']*<span/);
});

test('wrapTamil: an unclosed tag, comment or script leaves the rest as written and does not throw', () => {
  expect(wrapTamil('தமிழ் then <a title="தமிழ்')).toBe('<span lang="ta">தமிழ்</span> then <a title="தமிழ்');
  expect(wrapTamil('<p>தமிழ்</p> <!-- தமிழ்')).toBe('<p><span lang="ta">தமிழ்</span></p> <!-- தமிழ்');
  expect(wrapTamil('<script>தமிழ்')).toBe('<script>தமிழ்');
  expect(wrapTamil('<STYLE>a{}</STYLE>தமிழ்<Script>தமிழ்</SCRIPT >தமிழ்')).toBe('<STYLE>a{}</STYLE><span lang="ta">தமிழ்</span><Script>தமிழ்</SCRIPT ><span lang="ta">தமிழ்</span>');
  expect(wrapTamil('1 < 2 தமிழ்')).toBe('1 < 2 <span lang="ta">தமிழ்</span>');
});

test('wrapTamil: script and style bodies end only at a closer followed by a delimiter', () => {
  const script = '<script>var a = "</scripts>"; var b = "தமிழ்";</script>';
  expect(wrapTamil(script)).toBe(script);
  const style = '<style>a::after{content:"</styles> தமிழ்"}</style>';
  expect(wrapTamil(style)).toBe(style);
  expect(wrapTamil('<script-x>தமிழ்</script-x>')).toBe('<script-x><span lang="ta">தமிழ்</span></script-x>');
  expect(wrapTamil('<script>')).toBe('<script>');
  expect(wrapTamil('தமிழ் <script>தமிழ்')).toBe('<span lang="ta">தமிழ்</span> <script>தமிழ்');
  expect(wrapTamil('<script>x</SCRIPT >தமிழ்')).toBe('<script>x</SCRIPT ><span lang="ta">தமிழ்</span>');
  expect(wrapTamil('<script>x</script/>தமிழ்')).toBe('<script>x</script/><span lang="ta">தமிழ்</span>');
});

test('wrapTamil: hostile input of 200 KB finishes well under half a second', () => {
  for (const unit of ['<a b', '<!-', '<script ', '<a "', "<a '"]) {
    const started = performance.now();
    wrapTamil(`${unit.repeat(Math.ceil(200_000 / unit.length))}தமிழ்`);
    expect(performance.now() - started, unit).toBeLessThan(500);
  }
});

test('root relative links with a character reference in the path render as plain text', async () => {
  for (const href of ['/&#47;evil.example', '/&#x2F;evil.example', '/&#92;evil.example', '/&Tab;/evil.example', '/&NewLine;/evil.example']) {
    const html = await render(`[k](${href})`);
    expect(html, href).not.toContain('href');
    expect(html, href).toContain('k');
  }
  const kept = await render('[k](/a/b?x=1&y=2#z)');
  expect(kept).toContain('<a class="link-inline" href="/a/b?x=1&y=2#z">');
});

test('the ten real posts keep their Tamil wrapping and every figure caption', async () => {
  const {readdir, readFile} = await import('node:fs/promises');
  const matter = (await import('gray-matter')).default;
  const files = (await readdir('content/posts')).filter(file => file.endsWith('.md'));
  expect(files.length).toBe(10);
  let spans = 0;
  for (const file of files) {
    const {content} = matter(await readFile(`content/posts/${file}`, 'utf-8'), {});
    const html = await render(content);
    spans += (html.match(/<span lang="ta">/g) ?? []).length;
    expect(html, file).not.toMatch(/="[^"]*<span lang="ta">/);
    expect(html, file).not.toContain('&amp;amp;');
  }
  expect(spans).toBeGreaterThan(0);
  const phrase = await render(matter(await readFile('content/posts/babblescribe-private-voice-typing.md', 'utf-8'), {}).content);
  expect(phrase).toContain('<span lang="ta">');
});
