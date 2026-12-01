import {expect, test} from 'bun:test';
import {readdir, readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {getAllPosts} from '../server/lib/posts';
import {renderPage, renderPages, renderRealPages, type FixturePost} from './helpers';

type Page = {status: number; html: string; csp: string};

// The base fixture: one engineering post with an unreadable updated date, plus optional odd ones.
async function fetchPages(paths: string[], odd = false, extra: FixturePost[] = []): Promise<Record<string, Page>> {
  const posts: FixturePost[] = [{slug: 'note', updated: 'soon'}];
  if (odd) posts.push({slug: 'odd', date: 'soon', tags: 'android', body: 'Odd front matter.'});
  const rendered = await renderPages([...posts, ...extra], paths);
  return Object.fromEntries(Object.entries(rendered).map(([path, page]) => [path, {status: page.status, html: page.html, csp: page.headers['content-security-policy'] || ''}]));
}

async function fetchHome(): Promise<Page> {
  return (await fetchPages(['/']))['/'];
}

test('the CSP no longer allows the Google Fonts hosts', async () => {
  const {csp} = await fetchHome();
  expect(csp).toContain("font-src 'self'");
  expect(csp).not.toContain('fonts.googleapis.com');
  expect(csp).not.toContain('fonts.gstatic.com');
});

test('the response headers: no cdnjs, object-src none, X-XSS-Protection 0', async () => {
  const page = await renderPage([{slug: 'note'}], '/');
  const csp = page.headers['content-security-policy'];
  expect(csp).not.toContain('cdnjs');
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com");
  expect(page.headers['x-xss-protection']).toBe('0');
});

test('a broken post is skipped and the site still answers', async () => {
  const pages = await renderPages([{slug: 'fine'}, {slug: 'bad', title: {toString: 1}}], ['/', '/post/fine', '/post/bad']);
  expect(pages['/'].status).toBe(200);
  expect(pages['/post/fine'].status).toBe(200);
  expect(pages['/post/bad'].status).toBe(404);
});

// A tiny well formedness check: tags balance, CDATA closes, no raw script outside CDATA.
function assertWellFormed(source: string) {
  const outside = source.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
  expect(outside).not.toContain('<![CDATA[');
  expect(outside).not.toContain(']]>');
  expect(outside).not.toContain('<script');
  expect(outside).not.toMatch(/&(?!(amp|lt|gt|quot|apos);)/);
  const stack: string[] = [];
  for (const [, closing, name, selfClosing] of outside.matchAll(/<(\/?)([A-Za-z][\w:-]*)\b[^>]*?(\/?)>/g)) {
    if (selfClosing) continue;
    if (closing) expect(stack.pop()).toBe(name);
    else stack.push(name);
  }
  expect(stack).toEqual([]);
}

test('feeds stay well formed with hostile titles, excerpts and slugs', async () => {
  const hostile: FixturePost = {slug: 'a-b', frontmatterSlug: 'x&y<z', title: 'Bad ]]> <script>alert(1)</script>', excerpt: 'Fish & chips ]]> done', tags: ['t]]>x']};
  const pages = await renderPages([hostile, {slug: 'fine'}], ['/rss.xml', '/feed.xml', '/sitemap.xml']);
  for (const path of ['/rss.xml', '/feed.xml', '/sitemap.xml']) {
    expect(pages[path].status).toBe(200);
    assertWellFormed(pages[path].html);
  }
  expect(pages['/rss.xml'].html).toContain('/post/x%26y%3Cz');
  expect(pages['/sitemap.xml'].html).toContain('/post/x%26y%3Cz');
});

test('feeds drop XML forbidden characters and percent encode the slug in every URL', async () => {
  const odd: FixturePost = {slug: 'odd', frontmatterSlug: 'a b', title: 'T\u0001itle\u000B here', excerpt: 'Ex\u0001cerpt\u000B', tags: ['t\u0001ag\u000B']};
  const pages = await renderPages([odd, {slug: 'fine'}], ['/rss.xml', '/feed.xml', '/sitemap.xml']);
  for (const path of ['/rss.xml', '/feed.xml', '/sitemap.xml']) {
    expect(pages[path].status).toBe(200);
    assertWellFormed(pages[path].html);
    expect(pages[path].html).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
    expect(pages[path].html).toContain('/post/a%20b');
    expect(pages[path].html).not.toContain('/post/a b');
  }
  expect(pages['/rss.xml'].html).toContain('<![CDATA[Title here]]>');
});

test('the real feeds list all ten posts', async () => {
  const pages = await renderRealPages(['/rss.xml', '/sitemap.xml']);
  expect((pages['/rss.xml'].html.match(/<item>/g) || []).length).toBe(10);
  assertWellFormed(pages['/rss.xml'].html);
  assertWellFormed(pages['/sitemap.xml'].html);
  const slugs = (await getAllPosts()).map(post => post.slug);
  expect(slugs.length).toBe(10);
  for (const path of ['/rss.xml', '/sitemap.xml']) {
    for (const slug of slugs) expect(pages[path].html, `${path} ${slug}`).toContain(`https://blog.sudharsana.dev/post/${slug}<`);
  }
});

test('the post share image resolves an https cover and a root relative cover', async () => {
  const pages = await fetchPages(['/post/remote', '/post/local', '/post/remotesvg'], false, [
    {slug: 'remote', cover: 'https://example.com/c.png'},
    {slug: 'local', cover: '/assets/x.png'},
    {slug: 'remotesvg', cover: 'https://example.com/c.svg'},
  ]);
  const ld = (html: string) => JSON.parse([...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => m[1]).find(block => JSON.parse(block)['@type'] === 'BlogPosting')!).image;
  const remote = pages['/post/remote'].html;
  expect(metaOf(remote, 'property', 'og:image')).toBe('https://example.com/c.png');
  expect(metaOf(remote, 'name', 'twitter:image')).toBe('https://example.com/c.png');
  expect(ld(remote)).toBe('https://example.com/c.png');
  const local = pages['/post/local'].html;
  expect(metaOf(local, 'property', 'og:image')).toBe('https://blog.sudharsana.dev/assets/x.png');
  expect(metaOf(local, 'name', 'twitter:image')).toBe('https://blog.sudharsana.dev/assets/x.png');
  expect(ld(local)).toBe('https://blog.sudharsana.dev/assets/x.png');
  expect(metaOf(pages['/post/remotesvg'].html, 'property', 'og:image')).toBe(DEFAULT_CARD);
});

test('a cover URL that cannot be parsed renders the post with the default share card', async () => {
  const pages = await fetchPages(['/post/broken'], false, [{slug: 'broken', cover: 'https://ex<ample.com/x.png'}]);
  expect(pages['/post/broken'].status).toBe(200);
  expect(metaOf(pages['/post/broken'].html, 'property', 'og:image')).toBe(DEFAULT_CARD);
});

test('health checks: GET answers 200, other methods carry the security headers', async () => {
  const pages = await renderPages([{slug: 'note'}], ['/health', 'POST /health', 'POST /healthz']);
  expect(pages['/health'].status).toBe(200);
  expect(pages['POST /health'].headers['content-security-policy']).toContain("object-src 'none'");
  expect(pages['POST /healthz'].headers['content-security-policy']).toContain("object-src 'none'");
});

test('the home page does not link to Google Fonts and preloads three self hosted fonts', async () => {
  const {html} = await fetchHome();
  expect(html).not.toContain('fonts.googleapis.com');
  expect(html).not.toContain('fonts.gstatic.com');
  const preloads = [...html.matchAll(/<link[^>]*rel="preload"[^>]*>/g)].map((m) => m[0]).filter((tag) => tag.includes('as="font"'));
  expect(preloads.length).toBe(3);
  for (const tag of preloads) {
    expect(tag).toMatch(/href="\/_astro\/[^"]+\.woff2"/);
    expect(tag).toContain('crossorigin');
  }
});

test('a post with an unreadable updated date does not take the site down', async () => {
  const {html, status} = await fetchHome();
  expect(status).toBe(200);
  expect(html).toContain('note');
});

test('the consent strip, colophon and footer say what the spec says', async () => {
  const {html} = await fetchHome();
  expect(html).toContain("Allow Google Analytics and this site’s own log? Both stay off unless you say yes.");
  expect(html).toContain('id="cookie-accept">Allow</button>');
  expect(html).toContain('id="cookie-decline">No thanks</button>');
  expect(html).toContain('Set in Charis SIL and Sofia Sans. Built with Astro. Requests come in through a K3s cluster at home, which also holds the database. The app runs on an ARM server in the cloud.');
  expect(html).toMatch(/<a href="\/post\/k3s-blog-architecture"[^>]*>How the cluster was built \(2025\)<\/a>/);
  const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
  expect(footer).toContain('Engineering');
  expect(footer).not.toContain('/category/hackathons');
  // The header nav drops a category with no posts too.
  expect(html).not.toContain('/category/hackathons');
});

test('/about omits the footer colophon paragraph but keeps the cluster link', async () => {
  const pages = await fetchPages(['/about', '/']);
  const footer = (html: string) => html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
  const about = footer(pages['/about'].html);
  expect(about).not.toContain('Set in Charis SIL');
  expect(about).not.toContain('Requests come in through a K3s cluster');
  expect(about).toMatch(/<a href="\/post\/k3s-blog-architecture"[^>]*>How the cluster was built \(2025\)<\/a>/);
  expect(footer(pages['/'].html)).toContain('Set in Charis SIL and Sofia Sans.');
});

test('a hostile 404 path never reaches the canonical, og:url or DC.identifier', async () => {
  const path = `/x%3Cscript%3E%22%27%3E%3Cb`;
  const page = await renderPage([{slug: 'note'}], path);
  expect(page.status).toBe(404);
  for (const name of ['link rel="canonical" href', 'meta property="og:url" content', 'meta name="DC.identifier" content']) {
    const value = page.html.match(new RegExp(`<${name}="([^"]*)"`))?.[1] ?? '';
    expect(value, name).toStartWith('https://blog.sudharsana.dev/x');
    expect(value, name).not.toMatch(/[<>"']/);
  }
  // A protocol relative request cannot move the host.
  const slashes = await renderPage([{slug: 'note'}], '//evil.example/x');
  expect(slashes.html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]).toStartWith('https://blog.sudharsana.dev/');
});

test('a count of one reads as "post" to a screen reader', async () => {
  const {html} = await fetchHome();
  expect(html).toContain('<span class="visually-hidden"> post</span>');
  expect(html).not.toContain('<span class="visually-hidden"> posts</span>');
});

test('/about returns 200 with About marked current', async () => {
  const pages = await fetchPages(['/about', '/sitemap.xml']);
  expect(pages['/about'].status).toBe(200);
  expect(pages['/about'].html).toMatch(/<a href="\/about"[^>]*aria-current="page"/);
  expect(pages['/sitemap.xml'].html).toContain('https://blog.sudharsana.dev/about');
  expect(pages['/sitemap.xml'].html).not.toContain('/category/open-source');
});

test('consent ids, storage key, privacy links and the copyright line are served', async () => {
  const {html} = await fetchHome();
  expect(html).toContain('id="cookie-consent"');
  expect(html).toContain('id="cookie-accept"');
  expect(html).toContain('id="cookie-decline"');
  expect(html).toContain("var KEY = 'cookieConsent'");
  expect(html).toContain('aria-label="Analytics consent"');
  expect(html).toContain('<a href="/about#privacy" class="link-inline">What is collected</a>');
  expect(html).toContain('<a href="/about#privacy" class="link-inline">Privacy</a>');
  expect(html).toContain(`&copy; 2025 to ${new Date().getFullYear()} Sudharsana Rajasekaran `);
});

const header = (html: string) => html.slice(html.indexOf('<header'), html.indexOf('</header>'));
const hackathon: FixturePost = {slug: 'hack', category: 'hackathon', date: '2026-11-11', body: 'A hackathon build.'};

test('aria-current marks the right header link on each kind of page', async () => {
  const pages = await fetchPages(['/', '/category/engineering', '/category/hackathons', '/post/note', '/post/hack'], false, [hackathon]);
  const nav = (path: string) => header(pages[path].html);
  const current = (path: string) => [...nav(path).matchAll(/<a href="([^"]+)"[^>]*aria-current="page"/g)].map((m) => m[1]);
  expect(current('/')).toEqual(['/#latest']);
  expect(current('/category/engineering')).toEqual(['/category/engineering']);
  expect(current('/category/hackathons')).toEqual(['/category/hackathons']);
  expect(current('/post/note')).toEqual(['/category/engineering']);
  expect(current('/post/hack')).toEqual(['/category/hackathons']);
});

test('built stylesheets never inline a font as a data URL', async () => {
  const directory = resolve('dist/client/_astro');
  const files = (await readdir(directory)).filter((f) => f.endsWith('.css'));
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const css = await readFile(join(directory, file), 'utf-8');
    expect(css).not.toContain('url(data:font');
    expect(css).not.toContain('url("data:font');
  }
});

test('the home page ships the skip link, theme colours, icons, menu theme button and footer links', async () => {
  const {html} = await fetchHome();
  expect(html).toContain('<a href="#main" class="skip-link">Skip to content</a>');
  expect(html).toMatch(/<meta name="theme-color" content="#f8fafd"/);
  expect(html).toMatch(/<meta name="theme-color" content="#1a1f29"/);
  expect(html).toMatch(/<link rel="icon" type="image\/png" sizes="32x32"/);
  expect(html).toMatch(/<link rel="icon" type="image\/png" sizes="192x192"/);
  expect(html).toMatch(/<link rel="apple-touch-icon"/);
  expect(html).toContain('id="theme-toggle-menu"');
  const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
  expect(footer).toContain('<a href="/about" class="link-list">About</a>');
  expect(footer).toContain('Send feedback');
  expect(html).toMatch(/<section id="cookie-consent"[^>]*\shidden>/);
  expect(html).toContain('class="btn btn-secondary" id="cookie-accept"');
  expect(html).toContain('class="btn btn-secondary" id="cookie-decline"');
});

test('the consent script gates analytics on the stored choice', async () => {
  const {html} = await fetchHome();
  const marker = html.indexOf("var KEY = 'cookieConsent'");
  const start = html.lastIndexOf('<script', marker);
  const source = html.slice(html.indexOf('>', start) + 1, html.indexOf('</script>', marker));

  function run(stored: string | null) {
    const local = new Map<string, string>(stored ? [['cookieConsent', stored]] : []);
    const session = new Map<string, string>();
    const store = (m: Map<string, string>) => ({
      getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
      setItem: (k: string, v: string) => void m.set(k, String(v)),
      removeItem: (k: string) => void m.delete(k),
    });
    const handlers: Record<string, () => void> = {};
    const element = (id: string) => ({id, hidden: false, addEventListener: (_t: string, fn: () => void) => void (handlers[id] = fn)});
    const elements: Record<string, ReturnType<typeof element>> = {};
    const appended: any[] = [];
    let reloads = 0;
    const doc: any = {
      cookie: '', title: 't', referrer: '',
      getElementById: (id: string) => (elements[id] ??= element(id)),
      createElement: () => ({}),
      head: {appendChild: (node: any) => void appended.push(node)},
      addEventListener() {}, querySelectorAll: () => [],
    };
    const winHandlers: Record<string, (e: any) => void> = {};
    const win: any = {
      addEventListener: (type: string, fn: (e: any) => void) => void (winHandlers[type] = fn), dataLayer: [], innerWidth: 1024, innerHeight: 768, scrollY: 0,
      location: {hostname: 'blog.example.dev', pathname: '/', reload: () => void reloads++},
    };
    win.window = win;
    const fn = new Function('window', 'document', 'localStorage', 'sessionStorage', 'navigator', `with (window) { ${source.replace('(function () {', '(function () { var location = window.location;')} }`);
    fn(win, doc, store(local), store(session), {userAgent: 'test'});
    return {win, local, session, appended, elements, handlers, winHandlers, reloads: () => reloads};
  }

  // No choice: the strip shows, nothing loads, nothing is stored.
  const none = run(null);
  expect(none.elements['cookie-consent'].hidden).toBe(false);
  expect(none.appended.length).toBe(0);
  expect(none.local.size).toBe(0);
  expect(none.session.size).toBe(0);
  expect(none.win.telemetry).toBeUndefined();

  // Accepted earlier: the analytics script loads and the ids are stored.
  const yes = run('accepted');
  expect(yes.elements['cookie-consent'].hidden).toBe(false);
  expect(yes.appended.length).toBe(1);
  expect(yes.appended[0].src).toContain('googletagmanager.com/gtag/js?id=G-F2C1BRDZDW');
  expect(yes.local.has('blog_user_id')).toBe(true);
  expect(yes.session.has('blog_session_id')).toBe(true);

  // Declined earlier: nothing loads, no ids.
  const no = run('declined');
  expect(no.appended.length).toBe(0);
  expect(no.local.has('blog_user_id')).toBe(false);
  expect(no.win.telemetry).toBeUndefined();

  // Choosing Allow on the strip starts analytics at once.
  const click = run(null);
  click.handlers['cookie-accept']();
  expect(click.local.get('cookieConsent')).toBe('accepted');
  expect(click.appended.length).toBe(1);

  // Declining after accepting removes the ids, sets the disable flag and reloads.
  expect(yes.win['ga-disable-G-F2C1BRDZDW']).toBeUndefined();
  yes.win.__analyticsConsent.set('declined');
  expect(yes.local.get('cookieConsent')).toBe('declined');
  expect(yes.local.has('blog_user_id')).toBe(false);
  expect(yes.session.has('blog_session_id')).toBe(false);
  expect(yes.win['ga-disable-G-F2C1BRDZDW']).toBe(true);
  expect(yes.reloads()).toBe(1);

  // Another tab declines: a running tab stops, empties its queue and reloads.
  const other = run('accepted');
  other.win.telemetry.events.push({name: 'x'});
  other.local.set('cookieConsent', 'declined');
  other.winHandlers.storage({key: 'cookieConsent'});
  expect(other.win['ga-disable-G-F2C1BRDZDW']).toBe(true);
  expect(other.win.telemetry.events).toEqual([]);
  expect(other.reloads()).toBe(1);

  // A storage event while analytics is not running does nothing.
  const idle = run('declined');
  idle.winHandlers.storage({key: 'cookieConsent'});
  expect(idle.win['ga-disable-G-F2C1BRDZDW']).toBeUndefined();
  expect(idle.reloads()).toBe(0);
  const unrelated = run('accepted');
  unrelated.local.set('cookieConsent', 'declined');
  unrelated.winHandlers.storage({key: 'something-else'});
  expect(unrelated.reloads()).toBe(0);

  // The strip follows a choice made in another tab, and a restored page re-reads it.
  const follow = run(null);
  expect(follow.elements['cookie-consent'].hidden).toBe(false);
  follow.local.set('cookieConsent', 'declined');
  follow.winHandlers.storage({key: 'cookieConsent'});
  expect(follow.elements['cookie-consent'].hidden).toBe(true);
  expect(follow.reloads()).toBe(0);
  follow.local.delete('cookieConsent');
  follow.winHandlers.storage({key: 'cookieConsent'});
  expect(follow.elements['cookie-consent'].hidden).toBe(false);
  follow.local.set('cookieConsent', 'accepted');
  follow.winHandlers.pageshow({persisted: false});
  expect(follow.elements['cookie-consent'].hidden).toBe(false);
  follow.winHandlers.pageshow({persisted: true});
  expect(follow.elements['cookie-consent'].hidden).toBe(true);
  // A restored page that is running analytics stops when the choice was withdrawn meanwhile.
  const restored = run('accepted');
  restored.win.telemetry.events.push({name: 'x'});
  restored.winHandlers.pageshow({persisted: true});
  expect(restored.reloads()).toBe(0);
  expect(restored.win['ga-disable-G-F2C1BRDZDW']).toBeUndefined();
  restored.local.set('cookieConsent', 'declined');
  restored.winHandlers.pageshow({persisted: false});
  expect(restored.reloads()).toBe(0);
  restored.winHandlers.pageshow({persisted: true});
  expect(restored.win['ga-disable-G-F2C1BRDZDW']).toBe(true);
  expect(restored.win.telemetry.events).toEqual([]);
  expect(restored.reloads()).toBe(1);
  restored.local.delete('cookieConsent');
  const clearedAfter = run('accepted');
  clearedAfter.local.delete('cookieConsent');
  clearedAfter.winHandlers.pageshow({persisted: true});
  expect(clearedAfter.reloads()).toBe(1);
  // A restored page that never ran analytics only re-reads the strip.
  const never = run('declined');
  never.winHandlers.pageshow({persisted: true});
  expect(never.reloads()).toBe(0);
  // An unrelated key leaves the strip alone.
  const keep = run(null);
  keep.local.set('cookieConsent', 'declined');
  keep.winHandlers.storage({key: 'other'});
  expect(keep.elements['cookie-consent'].hidden).toBe(false);

  // Declining with no earlier acceptance only records the choice.
  const fresh = run(null);
  fresh.win.__analyticsConsent.set('declined');
  expect(fresh.local.get('cookieConsent')).toBe('declined');
  expect(fresh.reloads()).toBe(0);
});

test('the RSS channel carries the title and description', async () => {
  const {html} = (await fetchPages(['/rss.xml']))['/rss.xml'];
  expect(html).toContain('<title>Sudharsana Rajasekaran, Engineering Blog</title>');
  expect(html).toContain('<description>First hand build logs by Sudharsana Rajasekaran.</description>');
});

test('a post with a bad date or a string tag does not break the site', async () => {
  const {html, status} = (await fetchPages(['/'], true))['/'];
  expect(status).toBe(200);
  expect(html).toContain('odd');
});

test('a post with numeric excerpt, event, badge and highlights does not break the site', async () => {
  const numbers: FixturePost = {slug: 'numbers', category: 'hackathon', date: '2026-11-09', excerpt: 42, event: 2026, badge: 7, highlights: [5], body: 'Numbers in front matter.'};
  const pages = await fetchPages(['/', '/post/numbers'], false, [numbers]);
  expect(pages['/'].status).toBe(200);
  expect(pages['/'].html).toContain('numbers');
  expect(pages['/post/numbers'].status).toBe(200);
});

test('the shared helper renders a fixture post page', async () => {
  const page = await renderPage([{slug: 'helper-check', title: 'Helper check title'}], '/post/helper-check');
  expect(page.status).toBe(200);
  expect(page.html).toContain('Helper check title');
  expect(page.headers['content-type']).toContain('text/html');
});

test('the shared helper renders the real posts', async () => {
  const pages = await renderRealPages(['/']);
  expect(pages['/'].status).toBe(200);
});

const DEFAULT_CARD = 'https://blog.sudharsana.dev/og-2026-12.png';
const metaOf = (html: string, attr: string, name: string) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`))?.[1];

test('pages without a raster cover use the default share card with its size', async () => {
  const pages = await fetchPages(['/', '/category/engineering', '/about', '/post/svgy', '/post/rastery'], false, [
    {slug: 'svgy', cover: '/assets/images/x.svg'},
    {slug: 'rastery', cover: '/assets/images/x.png'},
  ]);
  for (const path of ['/', '/category/engineering', '/about', '/post/svgy']) {
    const {html} = pages[path];
    expect(metaOf(html, 'property', 'og:image'), path).toBe(DEFAULT_CARD);
    expect(metaOf(html, 'name', 'twitter:image'), path).toBe(DEFAULT_CARD);
    expect(metaOf(html, 'property', 'og:image:width'), path).toBe('1200');
    expect(metaOf(html, 'property', 'og:image:height'), path).toBe('630');
  }
  const own = pages['/post/rastery'].html;
  expect(metaOf(own, 'property', 'og:image')).toBe('https://blog.sudharsana.dev/assets/images/x.png');
  expect(metaOf(own, 'name', 'twitter:image')).toBe('https://blog.sudharsana.dev/assets/images/x.png');
  expect(own).not.toContain('og:image:width');
});

test('the Blog structured data names the site and describes the home page on every page', async () => {
  const pages = await fetchPages(['/', '/about', '/post/note']);
  for (const [path, {html}] of Object.entries(pages)) {
    const blog = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
      .map(m => JSON.parse(m[1]))
      .find(block => block['@type'] === 'Blog');
    expect(blog.name, path).toBe('Sudharsana Rajasekaran, Engineering Blog');
    expect(blog.description, path).toStartWith('Build logs by Sudharsana Rajasekaran, Staff Data Engineer');
  }
});

test('both theme toggles are named Dark theme and carry aria-pressed', async () => {
  const {html} = await fetchHome();
  for (const id of ['theme-toggle', 'theme-toggle-menu']) {
    const tag = html.match(new RegExp(`<button[^>]*id="${id}"[^>]*>`))?.[0] ?? '';
    expect(tag, id).toContain('aria-label="Dark theme"');
    expect(tag, id).toContain('aria-pressed="false"');
  }
});
