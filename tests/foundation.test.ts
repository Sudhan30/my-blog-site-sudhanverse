import {expect, test} from 'bun:test';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Needs a prior `bun run build`: it spawns dist/server/entry.mjs, like featured-home.test.ts.
const entry = pathToFileURL(resolve('dist/server/entry.mjs')).href;

type Page = {status: number; html: string; csp: string};

async function fetchPages(paths: string[], odd = false): Promise<Record<string, Page>> {
  const directory = await mkdtemp(join(tmpdir(), 'blog-foundation-test-'));
  let processUnderTest;
  try {
    const posts = join(directory, 'content', 'posts');
    await mkdir(posts, {recursive: true});
    await writeFile(join(posts, 'note.md'), ['---', 'title: note', 'category: engineering', 'date: 2026-11-10', 'updated: soon', '---', 'A build note.'].join('\n'));
    if (odd) await writeFile(join(posts, 'odd.md'), ['---', 'title: odd', 'category: engineering', 'date: soon', 'tags: android', '---', 'Odd front matter.'].join('\n'));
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

test('aria-current marks Writing on / and Engineering on its category page', async () => {
  const pages = await fetchPages(['/', '/category/engineering']);
  expect(pages['/'].html).toMatch(/<a href="\/#latest"[^>]*aria-current="page"/);
  expect(pages['/'].html).not.toMatch(/<a href="\/category\/engineering"[^>]*aria-current/);
  expect(pages['/category/engineering'].html).toMatch(/<a href="\/category\/engineering"[^>]*aria-current="page"/);
  expect(pages['/category/engineering'].html).not.toMatch(/<a href="\/#latest"[^>]*aria-current/);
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
