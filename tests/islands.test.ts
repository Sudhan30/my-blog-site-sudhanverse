import {expect, test} from 'bun:test';
import {readFile} from 'node:fs/promises';
import {
  QUICK_LINKS,
  highlightParts,
  matchesEntry,
  resultMeta,
  resultsAnnouncement,
  searchResults,
  searchTerms,
  type SearchEntry,
} from '../src/components/react/search';
import {
  EMPTY_LINE,
  LOAD_ERROR,
  SUMMARY_TITLE,
  countLabel,
  pageLabel,
  showThreadControls,
  summaryMeta,
} from '../src/components/react/thread';
import {renderRealPages} from './helpers';

const entry = (over: Partial<SearchEntry> & {slug: string}): SearchEntry => ({
  title: over.slug,
  excerpt: '',
  category: 'Engineering',
  date: '2026-11-10',
  readTime: 9,
  tags: [],
  ...over,
});

const ITEMS: SearchEntry[] = [
  entry({slug: 'k3s', title: 'A K3s cluster at home', excerpt: 'Why a text to SQL agent is not here.', tags: ['kubernetes']}),
  entry({slug: 'sql', title: 'A text to SQL agent', excerpt: 'Two local models.', category: 'Engineering', readTime: 9}),
  entry({slug: 'hearth', title: 'Hearth', excerpt: 'A hackathon build.', category: 'Hackathons', readTime: 8, tags: ['sql', 'bigquery']}),
];

test('searchTerms lower cases, splits on white space and drops empty words', () => {
  expect(searchTerms('  Text   SQL ')).toEqual(['text', 'sql']);
  expect(searchTerms('   ')).toEqual([]);
});

test('every term must match somewhere in title, excerpt, category or tags', () => {
  const sql = ITEMS[1];
  expect(matchesEntry(sql, searchTerms('text agent'))).toBe(true);
  expect(matchesEntry(sql, searchTerms('text models'))).toBe(true); // excerpt
  expect(matchesEntry(sql, searchTerms('engineering'))).toBe(true); // category
  expect(matchesEntry(sql, searchTerms('text kubernetes'))).toBe(false);
  expect(matchesEntry(ITEMS[2], searchTerms('bigquery'))).toBe(true); // tag
  expect(matchesEntry(sql, [])).toBe(false);
});

test('the meta string reads like "Engineering, 9 min"', () => {
  expect(resultMeta({category: 'Engineering', readTime: 9})).toBe('Engineering, 9 min');
  expect(resultMeta({category: 'Hackathons', readTime: 8})).toBe('Hackathons, 8 min');
  expect(resultMeta({category: '', readTime: 0})).toBe('1 min');
  expect(resultMeta({category: 'Engineering', readTime: 9})).not.toContain('·');
});

test('the quick links are the six named in the spec', () => {
  expect(QUICK_LINKS.map(link => link.title)).toEqual(['All writing', 'Engineering', 'Hackathons', 'About', 'RSS feed', 'Portfolio']);
  expect(QUICK_LINKS.find(link => link.title === 'Portfolio')?.external).toBe(true);
  expect(searchResults(ITEMS, '').map(result => result.title)).toEqual(QUICK_LINKS.map(link => link.title));
  expect(searchResults(ITEMS, '   ')).toHaveLength(QUICK_LINKS.length);
});

test('results put title matches before other matches, then quick links', () => {
  const results = searchResults(ITEMS, 'sql');
  // "A text to SQL agent" holds the word in its title; the K3s post only in its excerpt, Hearth only in a tag.
  expect(results.map(result => result.key)).toEqual(['sql', 'k3s', 'hearth']);
  expect(results[0].href).toBe('/post/sql');
  expect(results[0].meta).toBe('Engineering, 9 min');

  const withLink = searchResults(ITEMS, 'rss');
  expect(withLink.map(result => result.title)).toEqual(['RSS feed']);
  expect(withLink[0].href).toBe('/rss.xml');
});

test('a query with no match gives no results and the announcement says so', () => {
  expect(searchResults(ITEMS, 'zzzzqq')).toEqual([]);
  expect(resultsAnnouncement(0, 'zzzzqq')).toBe('No posts match.');
  expect(resultsAnnouncement(1, 'sql')).toBe('1 result.');
  expect(resultsAnnouncement(3, 'sql')).toBe('3 results.');
});

test('highlightParts wraps every term case insensitively and never loses text', () => {
  const parts = highlightParts('A text to SQL agent', ['sql', 'text']);
  expect(parts.map(part => part.text).join('')).toBe('A text to SQL agent');
  expect(parts.filter(part => part.hit).map(part => part.text)).toEqual(['text', 'SQL']);
  expect(highlightParts('plain', [])).toEqual([{text: 'plain', hit: false}]);
  // regular expression characters in a query are literal
  expect(highlightParts('a (b) c', ['(b)']).filter(part => part.hit).map(part => part.text)).toEqual(['(b)']);
});

test('the home page ships the search trigger, the key hint and the newsletter form', async () => {
  const {html} = (await renderRealPages(['/']))['/'];
  const trigger = html.match(/<button[^>]*class="cmd-trigger"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? '';
  expect(trigger).toContain('cmd-trigger-label');
  expect(trigger).toContain('>Search<');
  expect(trigger).toMatch(/<kbd class="kbd-hint"[^>]*>Ctrl K<\/kbd>/);
  expect(html).not.toContain('⌘K');
  expect(html).toMatch(/<label class="visually-hidden"[^>]*>Email address<\/label>/);
  expect(html).toMatch(/class="btn btn-primary newsletter-submit"[^>]*>[\s\S]*?Subscribe/);
  expect(html).toContain('class="newsletter newsletter-stack"');
  expect(html).toMatch(/class="link-btn"[^>]*>Send feedback<\/button>/);
});

test('the island stylesheet uses Register tokens only', async () => {
  const css = await readFile('src/styles/islands.css', 'utf8');
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  expect(code).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(code).not.toMatch(/\b(rgb|rgba|hsl|oklch)\(/);
  expect(code).not.toMatch(/gradient|text-transform|letter-spacing|box-shadow: [^v]/);
  expect(code).not.toMatch(/--(muted|bg|text|text-secondary|text-muted|hairline|font-mono|emerald|ink-solid|code-bg|prose|font-family-display)\b/);
  for (const match of code.matchAll(/font-size:\s*([^;]+);/g)) expect(match[1]).toMatch(/^var\(--fs-[a-z0-9-]+\)$|^inherit$/);
  for (const match of code.matchAll(/border-radius:\s*([^;]+);/g))
    for (const part of match[1].trim().split(/\s+/)) expect(['0', 'var(--r)', 'var(--r-sm)', 'var(--r-lg)']).toContain(part);
});

test('the island copy matches the spec', async () => {
  const [feedback, newsletter, actions, search] = await Promise.all(
    ['Feedback', 'Newsletter', 'PostActions', 'CommandSearch'].map(name => readFile(`src/components/react/${name}.tsx`, 'utf8')),
  );
  for (const text of ['Write a message before sending.', 'The message was not sent. Check your connection and try again.', 'Thanks. Your feedback was sent.', 'Send feedback'])
    expect(feedback).toContain(text);
  for (const text of [
    'Subscribed. You will get an email when the next post is published.',
    'Enter an email address, for example you@example.com.',
    'The sign up did not go through. Check your connection and try again.',
  ])
    expect(newsletter).toContain(text);
  for (const text of ['Applaud', 'Applauded', 'Copy link', 'Copied', 'Link copied']) expect(actions).toContain(text);
  for (const text of ['Search posts', 'No posts match.', 'data-open-search', "role=\"combobox\"", 'aria-activedescendant', 'role="status"']) expect(search).toContain(text);
});

test('the count, sort control and summary wait for two comments', () => {
  expect(showThreadControls(0)).toBe(false);
  expect(showThreadControls(1)).toBe(false);
  expect(showThreadControls(2)).toBe(true);
  expect(countLabel(1)).toBe('');
  expect(countLabel(3)).toBe('3');
});

test('the summary meta line uses the short date in UTC', () => {
  expect(summaryMeta(3, '2026-12-01T03:00:00Z')).toBe('From 3 comments, updated Dec 1, 2026.');
  expect(summaryMeta(3, '2026-12-01T23:59:00-08:00')).toBe('From 3 comments, updated Dec 2, 2026.');
  expect(summaryMeta(5, 'not a date')).toBe('From 5 comments.');
  expect(pageLabel(2, 3)).toBe('Page 2 of 3');
});

test('the comments copy matches the spec', async () => {
  expect(SUMMARY_TITLE).toBe('Summary of the comments, written by a local AI model');
  expect(EMPTY_LINE).toBe('No comments yet. Leave the first one.');
  expect(LOAD_ERROR).toBe('Comments could not be loaded. Check your connection and reload the page.');
  const source = await readFile('src/components/react/Comments.tsx', 'utf8');
  for (const text of ['aria-label="AI summary of the comments"', 'placeholder="Write a comment"', 'Loading comments', 'Post comment', "scrollIntoView({behavior: 'auto'})"])
    expect(source).toContain(text);
  expect(source).not.toMatch(/avatar|Icon|astryx/i);
});

test('a post page ships the comments section id before hydration', async () => {
  const {html} = (await renderRealPages(['/post/text-to-sql-agent']))['/post/text-to-sql-agent'];
  expect(html).toContain('id="comments-section"');
  expect(html).toMatch(/<h2 class="title-section"[^>]*>Comments/);
});
