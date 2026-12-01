import {expect, test} from 'bun:test';
import {mkdtemp, mkdir, writeFile, rm, readdir, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Needs a prior `bun run build`: it spawns dist/server/entry.mjs, like featured-home.test.ts.
const entry = pathToFileURL(resolve('dist/server/entry.mjs')).href;

type Page = {status: number; html: string; csp: string};

async function fetchPages(paths: string[], odd = false, extra: Record<string, string> = {}): Promise<Record<string, Page>> {
  const directory = await mkdtemp(join(tmpdir(), 'blog-foundation-test-'));
  let processUnderTest;
  try {
    const posts = join(directory, 'content', 'posts');
    await mkdir(posts, {recursive: true});
    await writeFile(join(posts, 'note.md'), ['---', 'title: note', 'category: engineering', 'date: 2026-11-10', 'updated: soon', '---', 'A build note.'].join('\n'));
    if (odd) await writeFile(join(posts, 'odd.md'), ['---', 'title: odd', 'category: engineering', 'date: soon', 'tags: android', '---', 'Odd front matter.'].join('\n'));
    for (const [name, text] of Object.entries(extra)) await writeFile(join(posts, name), text);
    const run = `import {createServer} from 'node:http'; import {handler} from ${JSON.stringify(entry)};
      const server=createServer(handler); server.listen(0,'127.0.0.1',async()=>{
        try {const out={}; for (const path of ${JSON.stringify(paths)}) {const res=await fetch('http://127.0.0.1:'+server.address().port+path); const html=await res.text();
          out[path]={status: res.status, html, csp: res.headers.get('content-security-policy') || ''};}
          process.stdout.write('\\n@@RESULT@@' + JSON.stringify(out));}
        finally {server.closeAllConnections(); server.close();}
      });`;
    processUnderTest = Bun.spawn([process.execPath, '-e', run], {
      cwd: directory, env: {...process.env, DATABASE_URL: '', BLOG_SCHEMA_MANAGED_EXTERNALLY: ''},
      stdout: 'pipe', stderr: 'inherit',
    });
    const out = await new Response(processUnderTest.stdout).text();
    expect(await processUnderTest.exited).toBe(0);
    return JSON.parse(out.slice(out.lastIndexOf('@@RESULT@@') + '@@RESULT@@'.length));
  } finally {
    processUnderTest?.kill();
    await rm(directory, {recursive: true, force: true});
  }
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
  expect(html).toContain('Allow analytics on this site? It stays off unless you say yes.');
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
const hackathon = ['---', 'title: hack', 'category: hackathon', 'date: 2026-11-11', '---', 'A hackathon build.'].join('\n');

test('aria-current marks the right header link on each kind of page', async () => {
  const pages = await fetchPages(['/', '/category/engineering', '/category/hackathons', '/post/note', '/post/hack'], false, {'hack.md': hackathon});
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
    const win: any = {
      addEventListener() {}, dataLayer: [], innerWidth: 1024, innerHeight: 768, scrollY: 0,
      location: {hostname: 'blog.example.dev', pathname: '/', reload: () => void reloads++},
    };
    win.window = win;
    const fn = new Function('window', 'document', 'localStorage', 'sessionStorage', 'navigator', `with (window) { ${source.replace('(function () {', '(function () { var location = window.location;')} }`);
    fn(win, doc, store(local), store(session), {userAgent: 'test'});
    return {win, local, session, appended, elements, handlers, reloads: () => reloads};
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
  const numbers = ['---', 'title: numbers', 'category: hackathon', 'date: 2026-11-09', 'excerpt: 42', 'event: 2026', 'badge: 7', 'highlights:', '  - 5', '---', 'Numbers in front matter.'].join('\n');
  const pages = await fetchPages(['/', '/post/numbers'], false, {'numbers.md': numbers});
  expect(pages['/'].status).toBe(200);
  expect(pages['/'].html).toContain('numbers');
  expect(pages['/post/numbers'].status).toBe(200);
});
