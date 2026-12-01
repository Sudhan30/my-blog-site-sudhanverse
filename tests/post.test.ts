import {expect, test} from 'bun:test';
import {renderMarkdown} from '../server/lib/markdown';
import {renderRealPages} from './helpers';

const render = async (md: string) => (await renderMarkdown(md)).html;

test('renderMarkdown keeps its return shape', async () => {
  const out = await renderMarkdown('## Title\n\nText.');
  expect(typeof out.html).toBe('string');
  expect(out.headings).toEqual([{id: 'title', label: 'Title', level: 2}]);
});

test('one captioned figure is not numbered', async () => {
  const html = await render('![A single diagram](/assets/images/a.png)');
  expect(html).toContain('<figure class="prose-figure"><img');
  expect(html).toContain('<figcaption>A single diagram</figcaption>');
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
  expect(html).not.toContain('id="fig-');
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
  expect(html).toContain('<div class="code-block-head"><span class="code-block-lang">SQL</span><button type="button" class="code-copy btn btn-text">Copy</button></div>');
  expect(html).not.toMatch(/window|dots|traffic/i);
  expect(html).toContain('--shiki-light:var(--ink)');
  expect(html).not.toMatch(/#[0-9a-f]{6}/i);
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
