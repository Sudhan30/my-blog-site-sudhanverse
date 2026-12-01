import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Needs a prior `bun run build`: it spawns dist/server/entry.mjs, like featured-home.test.ts.
const entry = pathToFileURL(resolve('dist/server/entry.mjs')).href;

/** The repo's real posts, for tests that need the ten real ones. */
export const REAL_POSTS_DIR = resolve('content/posts');

/** Every key except `slug` and `body` becomes front matter (JSON, which is valid YAML). `frontmatterSlug` is written as `slug:`. */
export type FixturePost = {slug: string; body?: string; [frontmatterKey: string]: unknown};

export type Page = {status: number; html: string; headers: Record<string, string>};

function postFile(post: FixturePost): string {
  const {slug, body, frontmatterSlug, ...rest} = post;
  const data: Record<string, unknown> = {title: slug, category: 'engineering', date: '2026-11-10', ...rest};
  if (frontmatterSlug !== undefined) data.slug = frontmatterSlug;
  const lines = Object.entries(data).map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return ['---', ...lines, '---', body ?? 'A build note.'].join('\n');
}

async function serve(cwd: string, paths: string[]): Promise<Record<string, Page>> {
  // Paths are fetched exactly as given, with no redirect following. A `POST ` prefix sends a POST.
  const run = `import {createServer} from 'node:http'; import {handler} from ${JSON.stringify(entry)};
    const server=createServer(handler); server.listen(0,'127.0.0.1',async()=>{
      try {const out={}; for (const path of ${JSON.stringify(paths)}) {
        const post=path.startsWith('POST '); const target=post?path.slice(5):path;
        const res=await fetch('http://127.0.0.1:'+server.address().port+target,{redirect:'manual',method:post?'POST':'GET'}); const html=await res.text();
        out[path]={status: res.status, html, headers: Object.fromEntries(res.headers)};}
        process.stdout.write('\\n@@RESULT@@' + JSON.stringify(out));}
      finally {server.closeAllConnections(); server.close();}
    });`;
  const child = Bun.spawn([process.execPath, '-e', run], {
    cwd, env: {...process.env, DATABASE_URL: '', BLOG_SCHEMA_MANAGED_EXTERNALLY: ''},
    stdout: 'pipe', stderr: 'inherit',
  });
  try {
    const out = await new Response(child.stdout).text();
    if ((await child.exited) !== 0) throw new Error('the page server exited with an error');
    return JSON.parse(out.slice(out.lastIndexOf('@@RESULT@@') + '@@RESULT@@'.length));
  } finally {
    child.kill();
  }
}

/** Render pages from fixture posts written to a temp `content/posts`. Always cleans up. */
export async function renderPages(posts: FixturePost[], paths: string[]): Promise<Record<string, Page>> {
  const directory = await mkdtemp(join(tmpdir(), 'blog-page-test-'));
  try {
    const dir = join(directory, 'content', 'posts');
    await mkdir(dir, {recursive: true});
    for (const post of posts) await writeFile(join(dir, `${post.slug}.md`), postFile(post));
    return await serve(directory, paths);
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
}

export async function renderPage(posts: FixturePost[], path: string): Promise<Page> {
  return (await renderPages(posts, [path]))[path];
}

/** Render pages against the real `content/posts` (cwd is the repo root). */
export async function renderRealPages(paths: string[]): Promise<Record<string, Page>> {
  return serve(resolve('.'), paths);
}
