import {expect, test} from 'bun:test';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Needs a prior `bun run build`: it spawns dist/server/entry.mjs, like featured-home.test.ts.
const entry = pathToFileURL(resolve('dist/server/entry.mjs')).href;

async function fetchHome(): Promise<{html: string; csp: string}> {
  const directory = await mkdtemp(join(tmpdir(), 'blog-foundation-test-'));
  let processUnderTest;
  try {
    const posts = join(directory, 'content', 'posts');
    await mkdir(posts, {recursive: true});
    await writeFile(join(posts, 'note.md'), ['---', 'title: note', 'category: engineering', 'date: 2026-11-10', '---', 'A build note.'].join('\n'));
    const run = `import {createServer} from 'node:http'; import {handler} from ${JSON.stringify(entry)};
      const server=createServer(handler); server.listen(0,'127.0.0.1',async()=>{
        try {const res=await fetch('http://127.0.0.1:'+server.address().port+'/'); const html=await res.text();
          process.stdout.write(JSON.stringify({html, csp: res.headers.get('content-security-policy') || ''}));}
        finally {server.closeAllConnections(); server.close();}
      });`;
    processUnderTest = Bun.spawn([process.execPath, '-e', run], {
      cwd: directory, env: {...process.env, DATABASE_URL: '', BLOG_SCHEMA_MANAGED_EXTERNALLY: ''},
      stdout: 'pipe', stderr: 'inherit',
    });
    const out = await new Response(processUnderTest.stdout).text();
    expect(await processUnderTest.exited).toBe(0);
    return JSON.parse(out);
  } finally {
    processUnderTest?.kill();
    await rm(directory, {recursive: true, force: true});
  }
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
