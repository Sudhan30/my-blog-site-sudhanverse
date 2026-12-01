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
  EMPTY_COMMENT,
  EMPTY_LINE,
  LOAD_ERROR,
  SUMMARY_TITLE,
  pageLabel,
  postError,
  showThreadControls,
  summaryMeta,
} from '../src/components/react/thread';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import Comments from '../src/components/react/Comments';
import Feedback from '../src/components/react/Feedback';
import Newsletter from '../src/components/react/Newsletter';
import PostActions from '../src/components/react/PostActions';
import {isApplePlatform} from '../src/components/react/search';
import {getClientId, peekClientId, peekDisplayName, resolveDisplayName} from '../src/components/react/client';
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
  expect(html).toMatch(/<label[^>]*>Email address<\/label>/);
  expect(html).toMatch(/<button[^>]*data-variant="primary"[^>]*>[\s\S]*?Subscribe/);
  expect(html).toContain('class="newsletter newsletter-stack"');
  expect(html).toMatch(/class="link-btn"[^>]*>Send feedback<\/button>/);
});

test('the island stylesheet uses Register tokens only', async () => {
  const css = await readFile('src/styles/islands.css', 'utf8');
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  expect(code).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  expect(code).not.toMatch(/\b(rgb|rgba|hsl|oklch)\(/);
  expect(code).not.toMatch(/gradient|text-transform|letter-spacing|box-shadow: [^v]/);
  for (const match of code.matchAll(/font-size:\s*([^;]+);/g)) expect(match[1]).toMatch(/^var\(--fs-[a-z0-9-]+\)$|^inherit$/);
  const fonts = [...code.matchAll(/(?<![-\w])font:\s*([^;}]+)[;}]/g)];
  expect(fonts.length).toBeGreaterThan(5);
  for (const match of fonts) expect(match[1].trim()).toMatch(/^(400|600|700) var\(--fs-[a-z0-9-]+\)\/var\(--lh-[a-z0-9-]+\) var\(--font-(ui|text|head)\)$/);
  const tokens = await readFile('src/styles/tokens.css', 'utf8');
  const defined = new Set([...tokens.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map(match => match[1]));
  // --scrim is the Foundation's scrim token, not added yet: the rule carries a fallback.
  for (const match of code.matchAll(/var\((--[a-z0-9-]+)/g)) expect(defined.has(match[1]) || match[1] === '--scrim').toBe(true);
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
  for (const text of ['aria-label="AI summary of the comments"', 'placeholder="Write a comment"', 'Loading comments', 'Post comment', "behavior: 'auto'"])
    expect(source).toContain(text);
  expect(source).not.toMatch(/avatar|Icon/i);
});

test('a post page ships the comments section id before hydration', async () => {
  const {html} = (await renderRealPages(['/post/text-to-sql-agent']))['/post/text-to-sql-agent'];
  expect(html).toContain('id="comments-section"');
  expect(html).toMatch(/<h2 class="title-section"[^>]*>Comments/);
});

test('the quick links use the canonical category URLs and the portfolio constant', () => {
  const hrefs = Object.fromEntries(QUICK_LINKS.map(link => [link.title, link.href]));
  expect(hrefs.Engineering).toBe('/category/engineering');
  expect(hrefs.Hackathons).toBe('/category/hackathons');
  expect(hrefs.Portfolio).toBe('https://sudharsana.dev');
});

test('a curly apostrophe matches a straight one and the other way round', () => {
  const items = [entry({slug: 'a', title: 'Why it doesn’t work'}), entry({slug: 'b', title: "What it doesn't do"})];
  expect(searchResults(items, 'doesn’t').map(result => result.key)).toEqual(['a', 'b']);
  expect(searchResults(items, "doesn't").map(result => result.key)).toEqual(['a', 'b']);
  const parts = highlightParts('Why it doesn’t work', searchTerms('doesn\'t'));
  expect(parts.filter(part => part.hit).map(part => part.text)).toEqual(['doesn’t']);
  expect(parts.map(part => part.text).join('')).toBe('Why it doesn’t work');
});

test('Applaud shows a count only above zero and starts unpressed', () => {
  const zero = renderToStaticMarkup(createElement(PostActions, {slug: 'a', likes: 0}));
  expect(zero).not.toContain('post-actions-count');
  expect(zero).toContain('aria-pressed="false"');
  expect(zero).toContain('data-variant="ghost"');
  expect(zero).toMatch(/class="post-actions"/);
  expect(zero).toContain('post-actions-copy');
  const three = renderToStaticMarkup(createElement(PostActions, {slug: 'a', likes: 3}));
  expect(three).toMatch(/<span class="btn-word">Applaud<\/span> <span class="post-actions-count">3<\/span>/);
  expect(three).toContain('aria-label="Applaud 3"');
});

test('Newsletter: stack hides the label, row shows the given label, one primary button', () => {
  const stack = renderToStaticMarkup(createElement(Newsletter));
  expect(stack).toContain('class="newsletter newsletter-stack"');
  expect(stack).toMatch(/<label[^>]*>Email address<\/label>/);
  const row = renderToStaticMarkup(createElement(Newsletter, {layout: 'row', label: 'Get the next post by email'}));
  expect(row).toContain('class="newsletter newsletter-row"');
  expect(row).toMatch(/<label[^>]*>Get the next post by email<\/label>/);
  expect(row.match(/data-variant="primary"/g)).toHaveLength(1);
  expect(row).toMatch(/role="status"/);
  expect(row).toContain('Subscribing needs JavaScript.');
  expect(row).toContain('href="/rss.xml"');
});

test('Comments before load: no count below two, secondary submit, loading line, no script note', () => {
  const one = renderToStaticMarkup(createElement(Comments, {slug: 'a', initialCount: 1}));
  expect(one).not.toContain('comments-count');
  expect(one).not.toContain('comments-sort');
  expect(one).toMatch(/<button[^>]*data-variant="secondary"[^>]*>/);
  expect(one).toContain('comment-submit');
  expect(one).not.toContain('data-variant="primary"');
  expect(one).toContain('Loading comments');
  expect(one).toContain('Comments need JavaScript.');
  const two = renderToStaticMarkup(createElement(Comments, {slug: 'a', initialCount: 2}));
  expect(two).toContain('comments-count');
  expect(two).toContain('aria-label="Sort comments"');
});

test('Feedback trigger is a link-btn', () => {
  expect(renderToStaticMarkup(createElement(Feedback))).toMatch(/<button type="button" class="link-btn"[^>]*>Send feedback<\/button>/);
});

test('quick links follow posts, and the Apple check reads the platform', () => {
  const items = [entry({slug: 'p', title: 'My portfolio move'})];
  expect(searchResults(items, 'portfolio').map(result => result.title)).toEqual(['My portfolio move', 'Portfolio']);
  expect(resultsAnnouncement(6, '')).toBe('6 quick links.');
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {value: {platform: 'MacIntel'}, configurable: true});
  expect(isApplePlatform()).toBe(true);
  Object.defineProperty(globalThis, 'navigator', {value: {platform: 'Linux x86_64'}, configurable: true});
  expect(isApplePlatform()).toBe(false);
  if (saved) Object.defineProperty(globalThis, 'navigator', saved);
});

test('the scripts off rule hides the dead controls, and the gutter is kept only with a scrollbar', async () => {
  const css = await readFile('src/styles/islands.css', 'utf8');
  expect(css).toMatch(
    /@media \(scripting: none\)[^}]*\.post-actions, \.comment-form, \.comments-status, \.newsletter \.newsletter-form, button\.link-btn\[aria-haspopup='dialog'\] \{ display: none; \}/,
  );
  expect(css).toMatch(/:root:has\(\.cmd-dialog\[open\], \.feedback-dialog\[open\]\) \{ overflow: hidden; \}/);
  expect(css).toMatch(/:root\[data-scrollbar\]:has\(\.cmd-dialog\[open\], \.feedback-dialog\[open\]\) \{ scrollbar-gutter: stable; \}/);
  // the footer item stays so its one sentence fallback shows
  expect(renderToStaticMarkup(createElement(Feedback))).toContain('Sending feedback needs JavaScript.');
  for (const file of ['CommandSearch', 'Feedback']) {
    const source = await readFile(`src/components/react/${file}.tsx`, 'utf8');
    expect(source).toMatch(/markScrollbar\(\);\s+(restoreFocus\.current = rememberFocus\(\);\s+)?(setFocusName|setMounted)/);
  }
});

test('motion is off for the dialogs and the Astryx controls', async () => {
  const css = (await readFile('src/styles/islands.css', 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = css.match(/\.cmd-dialog,\s*\.feedback-dialog,[^{]*\{[^}]*\}/)?.[0] ?? '';
  for (const part of ['.cmd-dialog::backdrop', '.feedback-dialog::backdrop', '.astryx-button', '.astryx-text-input', '.astryx-text-area']) expect(rule).toContain(part);
  expect(rule).toContain('animation: none;');
  expect(rule).toContain('transition: none;');
  expect(css).toContain('var(--scrim);');
});

test('every live island imports from Astryx and renders inside Shell', async () => {
  for (const file of ['CommandSearch', 'Feedback', 'Newsletter', 'PostActions', 'Comments']) {
    const source = await readFile(`src/components/react/${file}.tsx`, 'utf8');
    expect(source).toMatch(/from '@astryxdesign\/core\/[A-Za-z]+'|from '\.\/TextButton'/);
    expect(source).toContain("from './Shell'");
    expect(source).toMatch(/<Shell>[\s\S]*<\/Shell>/);
  }
  const text = await readFile('src/components/react/TextButton.tsx', 'utf8');
  expect(text).toContain("from '@astryxdesign/core/Button'");
  expect(text).toContain('variant="ghost"');
  for (const [file, parts] of Object.entries({
    CommandSearch: ['Dialog'],
    Feedback: ['Dialog, DialogHeader', 'TextInput', 'TextArea', 'Button'],
    Newsletter: ['TextInput', 'Button'],
    Comments: ['TextInput', 'TextArea', 'Button'],
  }))
    for (const part of parts) expect(await readFile(`src/components/react/${file}.tsx`, 'utf8')).toContain(`import {${part}}`);
});

test('peekClientId never creates an id, getClientId does and keeps it', () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v)},
  });
  try {
    expect(peekClientId()).toBe('');
    expect(peekClientId()).toBe('');
    expect(store.has('blog-client-id')).toBe(false);
    const id = getClientId();
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(store.get('blog-client-id')).toBe(id);
    expect(peekClientId()).toBe(id);
    expect(getClientId()).toBe(id);
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
    else delete (globalThis as {localStorage?: unknown}).localStorage;
  }
});

test('peekClientId returns an empty string when storage throws', () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {configurable: true, get() { throw new Error('blocked'); }});
  try {
    expect(peekClientId()).toBe('');
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved);
    else delete (globalThis as {localStorage?: unknown}).localStorage;
  }
});

test('reads send the reader id only when one exists; only writes create it', async () => {
  const engagement = await readFile('src/components/react/engagement.ts', 'utf8');
  const comments = await readFile('src/components/react/Comments.tsx', 'utf8');
  expect(engagement).toContain('const reader = peekClientId();');
  expect(comments).toContain('const reader = peekClientId();');
  const loadBody = engagement.slice(engagement.indexOf('async function load()'), engagement.indexOf('export async function toggleLike'));
  expect(loadBody).not.toContain('getClientId');
  const commentsLoad = comments.slice(comments.indexOf('const load = useCallback'), comments.indexOf('const loadSummary'));
  expect(commentsLoad).not.toContain('getClientId');
  expect(engagement.match(/getClientId\(\)/g)).toHaveLength(1);
});

test('the comments errors name the problem and the fix and never echo the server text', async () => {
  expect(postError(409)).toEqual({text: 'That name is already used by another reader. Choose a different name.', field: 'name'});
  expect(postError(500)).toEqual({text: 'The comment was not posted. Check your connection and try again.', field: null});
  expect(postError(null).field).toBeNull();
  expect(EMPTY_COMMENT).toEqual({text: 'Write a comment before posting.', field: 'text'});
  const source = await readFile('src/components/react/Comments.tsx', 'utf8');
  expect(source).not.toMatch(/data\.error/);
  // a field error rides on the Astryx field status, which ties the message to the field
  expect(source).toContain("error?.field === 'name' ? {type: 'error' as const, message: error.text}");
  expect(source).toContain("error?.field === 'text' ? {type: 'error' as const, message: error.text}");
  expect(source).toContain('setError(postError(null))');
});

test('the stylesheet pins the layout rules of the review rounds', async () => {
  const css = await readFile('src/styles/islands.css', 'utf8');
  expect(css).toContain('.post-actions { display: grid; grid-template-columns: max-content;');
  expect(css).toContain('.post-actions-error { width: max-content; max-width: calc(100vw - 2 * var(--gutter));');
  expect(css).toContain(".astryx-text-input[data-status='error'], .astryx-text-area[data-status='error'] { border-color: var(--warn); }");
  expect(css).toMatch(/\[aria-pressed='true'\][^}]*text-decoration-thickness: 2px; text-underline-offset: 6px;/);
  // the hover underline sits on the word, never on the count beside it
  expect(css).toContain('.text-btn:hover .btn-word { text-decoration: underline;');
  expect(css).not.toMatch(/\.text-btn:hover \{[^}]*text-decoration/);
  for (const selector of ['.cmd-item-meta', '.comment-summary-meta', '.comment-date']) {
    const rule = css.split('\n').find(line => line.startsWith(`${selector} {`)) ?? '';
    expect(rule).toContain('var(--fs-meta)/var(--lh-meta)');
  }
});

test('a dotted capital I does not shift the highlight', () => {
  const parts = highlightParts('İstanbul agent notes', ['agent']);
  expect(parts.filter(part => part.hit).map(part => part.text)).toEqual(['agent']);
  expect(parts.map(part => part.text).join('')).toBe('İstanbul agent notes');
});

test('the search status is a visually hidden status marked for the check, and never silent', async () => {
  const source = await readFile('src/components/react/CommandSearch.tsx', 'utf8');
  // Astryx puts its own empty live region first in the dialog, so ours carries a marker.
  expect(source).toContain('<p className="visually-hidden" role="status" data-search-status="">{resultsAnnouncement(results.length, query)}</p>');
  expect(resultsAnnouncement(6, '')).toBe('6 quick links.');
  expect(resultsAnnouncement(1, 'sql')).toBe('1 result.');
  expect(resultsAnnouncement(4, 'sql')).toBe('4 results.');
  expect(resultsAnnouncement(0, 'zzzz')).toBe('No posts match.');
  expect(resultsAnnouncement(6, '   ')).toBe('6 quick links.');
});

test('both dialog backdrops paint the scrim token with no fallback', async () => {
  const css = await readFile('src/styles/islands.css', 'utf8');
  expect(css).toContain('background: var(--scrim);');
  expect(css).not.toContain('var(--scrim,');
});

test('a bad newsletter address moves focus to the field, and dialogs hand focus back', async () => {
  const newsletter = await readFile('src/components/react/Newsletter.tsx', 'utf8');
  expect(newsletter.match(/inputRef\.current\?\.focus\(\)/g)?.length).toBe(2);
  expect(newsletter).toContain('ref={inputRef}');
  for (const name of ['Feedback', 'CommandSearch']) {
    const source = await readFile(`src/components/react/${name}.tsx`, 'utf8');
    expect(source).toContain('rememberFocus()');
    expect(source).toContain('restoreFocus.current()');
  }
});

test('a display name is asked for only when a reader starts a comment', async () => {
  const savedStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const savedFetch = globalThis.fetch;
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v)},
  });
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    await new Promise(done => setTimeout(done, 10));
    return new Response(JSON.stringify({name: 'Quiet-Heron-00001'}));
  }) as typeof fetch;
  try {
    // Peeking never asks and never stores.
    expect(peekDisplayName()).toBe('');
    expect(calls).toBe(0);
    expect(store.has('blog-display-name')).toBe(false);
    // Focus and submit can overlap: one request, one stored name.
    const [a, b] = await Promise.all([resolveDisplayName(), resolveDisplayName()]);
    expect([a, b]).toEqual(['Quiet-Heron-00001', 'Quiet-Heron-00001']);
    expect(calls).toBe(1);
    expect(store.get('blog-display-name')).toBe('Quiet-Heron-00001');
    // A stored name needs no request.
    expect(peekDisplayName()).toBe('Quiet-Heron-00001');
    expect(await resolveDisplayName()).toBe('Quiet-Heron-00001');
    expect(calls).toBe(1);
  } finally {
    globalThis.fetch = savedFetch;
    if (savedStorage) Object.defineProperty(globalThis, 'localStorage', savedStorage);
    else delete (globalThis as {localStorage?: unknown}).localStorage;
  }
});

test('a resolved display name is kept in memory when storage blocks writes', async () => {
  const savedStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const savedFetch = globalThis.fetch;
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => null,
      setItem: () => {
        throw new Error('blocked');
      },
    },
  });
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    return new Response(JSON.stringify({name: 'Calm-Otter-00002'}));
  }) as typeof fetch;
  try {
    // A fresh copy of the module, so the name resolved by the test above is not in its memory.
    const client = await import('../src/components/react/client?blocked-storage');
    expect(client.peekDisplayName()).toBe('');
    expect(await client.resolveDisplayName()).toBe('Calm-Otter-00002');
    expect(await client.resolveDisplayName()).toBe('Calm-Otter-00002');
    expect(await client.resolveDisplayName()).toBe('Calm-Otter-00002');
    expect(client.peekDisplayName()).toBe('Calm-Otter-00002');
    expect(calls).toBe(1);
    // A name the reader chooses replaces it in memory too.
    client.saveDisplayName('Chosen');
    expect(client.peekDisplayName()).toBe('Chosen');
  } finally {
    globalThis.fetch = savedFetch;
    if (savedStorage) Object.defineProperty(globalThis, 'localStorage', savedStorage);
    else delete (globalThis as {localStorage?: unknown}).localStorage;
  }
});

test('the comment form starts with an empty Name field, a hint, and no name request in the markup', async () => {
  const html = renderToStaticMarkup(createElement(Comments, {slug: 'a', initialCount: 0}));
  expect(html).toContain('placeholder="Name"');
  expect(html).toContain('Leave it empty and a name is picked for you.');
  expect(html).not.toContain('Posting as');
  const source = await readFile('src/components/react/Comments.tsx', 'utf8');
  // Mounting only reads the stored name; the server is asked on focus or submit.
  const mount = source.slice(source.indexOf('useEffect(() => {'), source.indexOf('// The alias of a reader'));
  expect(mount).toContain('peekDisplayName()');
  expect(mount).not.toContain('resolveDisplayName');
  expect(source).toContain("field === 'name' || field === 'comment'");
  expect(source).toContain('await ensureName()');
});
