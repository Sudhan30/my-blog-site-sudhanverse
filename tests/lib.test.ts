import {describe, expect, test} from 'bun:test';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';

// Dates must not shift with the machine's zone: run everything as Los Angeles.
process.env.TZ = 'America/Los_Angeles';

import {dateYear, dateDay, dateLong, dateShort, readingMinutes, readingTime, summaryText} from '../src/lib/format';
import {isRedundantBadge, isResultBadge, isStatusBadge, postFacts, splitHighlight, splitLines} from '../src/lib/facts';
import {SELECTED_WORK, resolveSelectedWork} from '../src/lib/selected-work';
import {TOPIC_NAME_MAP, orderTopics, topicName, topicTitle} from '../src/lib/topics';
import {displayText, noBreakSymbols, smartPunctuation} from '../src/lib/punctuation';
import {HOME_DESCRIPTION, RSS_DESCRIPTION, TAGLINE, ABOUT_LEDGER, COLOPHON_POST, HOSTING_NOTE} from '../src/lib/site';
import {CATEGORY_META, describeCategory, getAllPosts} from '../server/lib/posts';

// A post with only the five fields every post is guaranteed to have.
const bare = {title: 'T', date: '2026-12-01T00:30:00.000Z', category: 'engineering' as const, slug: 't', tags: [] as string[]};

describe('format', () => {
  test('dates are UTC and ignore the machine zone', () => {
    expect(new Date(bare.date).getDate()).toBe(30); // local day is Nov 30 in Los Angeles
    expect(dateShort(bare.date)).toBe('Dec 1, 2026');
    expect(dateLong(bare.date)).toBe('December 1, 2026');
    expect(dateDay(bare.date)).toBe('Dec 1');
  });
  test('a bad date gives an empty string, not "Invalid Date"', () => {
    expect(dateShort('nope')).toBe('');
  });
  test('reading time labels', () => {
    expect(readingTime({readTime: 5})).toBe('5 min');
    expect(readingTime({readTime: 5}, 'long')).toBe('5 minutes');
    expect(readingTime({readTime: 1}, 'long')).toBe('1 minute');
    expect(readingTime({})).toBe('1 min');
  });
});

describe('isRedundantBadge', () => {
  test('the Recall Storm badge repeats its track', () => {
    expect(isRedundantBadge('Million Token Track', 'Track 1: Million Token Engineering')).toBe(true);
  });
  test('a badge with new words is kept', () => {
    expect(isRedundantBadge('Squad 7 \u00b7 BigQuery Vector Search', 'Challenge 02: Housing Stability and Eviction Prevention')).toBe(false);
  });
  test('an empty track text is never redundant', () => {
    expect(isRedundantBadge('Million Token Track', '')).toBe(false);
  });
  test('a result badge is never skipped by postFacts', () => {
    const rows = postFacts({date: '2026-01-02', category: 'hackathon', event: 'Event \u00b7 1st Place Winner', badge: '1st Place Winner'});
    expect(rows.map(f => f.label)).toContain('Result');
  });
  test('postFacts skips an Entry that repeats the Track', () => {
    const rows = postFacts({date: '2026-01-02', category: 'hackathon', event: 'Recall Storm \u00b7 Track 1: Million Token Engineering', badge: 'Million Token Track'});
    expect(rows.map(f => f.label)).not.toContain('Entry');
    expect(rows.map(f => f.label)).toContain('Track');
  });
});

describe('postFacts', () => {
  const labels = (post: Parameters<typeof postFacts>[0]) => postFacts(post).map(f => f.label);

  test('a bare post still gets its core rows in order', () => {
    expect(labels(bare)).toEqual(['Written by', 'Published', 'Reading time', 'Filed under']);
    const rows = postFacts(bare);
    expect(rows[0].href).toBe('/about');
    expect(rows[1].lines).toEqual(['December 1, 2026']);
    expect(rows[1].datetime).toBe('2026-12-01');
    expect(rows[3].href).toBe('/category/engineering');
  });
  test('Updated appears only with an updated date', () => {
    expect(labels({...bare, updated: '2026-12-05T00:00:00.000Z'})).toContain('Updated');
    expect(labels(bare)).not.toContain('Updated');
  });
  test('hackathon: Event, Track and Result for a winner', () => {
    const rows = postFacts({...bare, category: 'hackathon', event: 'Anthropic × Snowflake Hackathon · Track A · Health', badge: '1st Place Winner'});
    expect(rows.find(f => f.label === 'Event')!.lines).toEqual(['Anthropic × Snowflake Hackathon']);
    expect(rows.find(f => f.label === 'Track')!.lines).toEqual(['Track A', 'Health']);
    expect(rows.find(f => f.label === 'Result')!.lines).toEqual(['1st Place Winner']);
    expect(rows.find(f => f.label === 'Entry')).toBeUndefined();
  });
  test('hackathon: a badge that is not a result is an Entry, and a result is never inferred', () => {
    const rows = postFacts({...bare, category: 'hackathon', event: 'Google Cloud Agents for Impact 2026', badge: 'Squad 7 · BigQuery Vector Search'});
    expect(rows.find(f => f.label === 'Entry')!.lines).toEqual(['Squad 7', 'BigQuery Vector Search']);
    expect(rows.find(f => f.label === 'Result')).toBeUndefined();
    expect(rows.find(f => f.label === 'Track')).toBeUndefined();
    expect(labels({...bare, category: 'hackathon'})).not.toContain('Result');
  });
  test('other posts: Platform, and Status or Subject', () => {
    expect(labels({...bare, event: 'Android', badge: 'Coming soon'})).toEqual(['Written by', 'Published', 'Reading time', 'Filed under', 'Platform', 'Status']);
    expect(labels({...bare, badge: 'AI Agents & SQL'}).slice(-1)).toEqual(['Subject']);
  });
  test('values never print a middle dot', () => {
    for (const fact of postFacts({...bare, category: 'hackathon', event: 'A · B · C', badge: 'X · Y'})) {
      for (const line of fact.lines) expect(line).not.toContain('·');
    }
  });
  test('result and status badges', () => {
    expect(isResultBadge('1st Place Winner')).toBe(true);
    expect(isResultBadge('Finalist')).toBe(true);
    expect(isResultBadge('2nd place')).toBe(true);
    expect(isResultBadge('Squad 7 · BigQuery Vector Search')).toBe(false);
    expect(isResultBadge(undefined)).toBe(false);
    expect(isStatusBadge('Now on Google Play')).toBe(true);
    expect(isStatusBadge('Free and open source')).toBe(true);
    expect(isStatusBadge('AI Agents & SQL')).toBe(false);
  });
});

describe('splitHighlight', () => {
  test('splits on the first colon before character 40', () => {
    expect(splitHighlight('Data Scale: 1.42M patients · 64M visits')).toEqual({key: 'Data Scale', lines: ['1.42M patients', '64M visits']});
  });
  test('a colon at or after character 40 is not a key', () => {
    const text = 'A long opening sentence before the colon of it: and the rest';
    expect(text.indexOf(':')).toBeGreaterThanOrEqual(40);
    expect(splitHighlight(text).key).toBeNull();
    const edge = 'x'.repeat(39) + ': value';
    expect(splitHighlight(edge).key).toBe('x'.repeat(39));
    expect(splitHighlight('x'.repeat(40) + ': value').key).toBeNull();
  });
  test('a colon with no space after it is not a key', () => {
    expect(splitHighlight('Ratio 3:1 against the baseline').key).toBeNull();
    expect(splitHighlight('Runs at 10:30 every night').key).toBeNull();
    expect(splitHighlight('https://example.com/x').key).toBeNull();
  });
  test('only the first colon counts and a plain item stays whole', () => {
    expect(splitHighlight('Time: 10:30 start')).toEqual({key: 'Time', lines: ['10:30 start']});
    expect(splitHighlight('No key here')).toEqual({key: null, lines: ['No key here']});
  });
});

describe('selected work', () => {
  test('has the four rows from the spec', () => {
    expect(SELECTED_WORK.map(r => r.label)).toEqual(['Hackathon', 'Android', 'AI agents', 'Homelab']);
    expect(SELECTED_WORK[0].name).toBe('HealthForce');
  });
  test('a row whose slug does not resolve is skipped', () => {
    const rows = resolveSelectedWork([{slug: 'text-to-sql-agent'}, {slug: 'k3s-blog-architecture'}]);
    expect(rows.map(r => r.slug)).toEqual(['text-to-sql-agent', 'k3s-blog-architecture']);
    expect(rows[0].href).toBe('/post/text-to-sql-agent');
    expect(resolveSelectedWork([])).toEqual([]);
  });
});

describe('real content', () => {
  test('every slug named by Selected work, the footer colophon and the About ledger resolves', async () => {
    const slugs = new Set((await getAllPosts()).map(post => post.slug));
    const named = [
      ...SELECTED_WORK.map(row => row.slug),
      COLOPHON_POST.slug,
      ...ABOUT_LEDGER.flatMap(row => row.items.flatMap(item => item.parts.flatMap(part => (typeof part !== 'string' && part.slug ? [part.slug] : [])))),
    ];
    expect(named.length).toBeGreaterThan(10);
    const missing = named.filter(slug => !slugs.has(slug));
    expect(missing).toEqual([]);
  });
  test('the hosting note is one constant', () => {
    expect(HOSTING_NOTE).toContain('K3s cluster at home');
  });
});

describe('categories', () => {
  test('one display name per category, with the old fields as aliases', () => {
    expect(CATEGORY_META.engineering.name).toBe('Engineering');
    expect(CATEGORY_META.hackathon.name).toBe('Hackathons');
    expect(CATEGORY_META['open-source'].name).toBe('Open source');
    for (const meta of Object.values(CATEGORY_META)) {
      expect(meta.label).toBe(meta.name);
      expect(meta.shortLabel).toBe(meta.name);
      expect(meta.title).toBe(meta.name);
    }
  });
  test('the category sentences carry the count', () => {
    expect(describeCategory('engineering', 7)).toBe('7 build logs: apps, AI systems and the infrastructure behind my sites.');
    expect(describeCategory('hackathon', 3)).toBe('3 hackathon builds, written up with what worked and what broke.');
  });
  test('a count of one is grammatical, a count of zero or more keeps the plural', () => {
    expect(describeCategory('engineering', 1)).toBe('1 build log: apps, AI systems and the infrastructure behind my sites.');
    expect(describeCategory('hackathon', 1)).toBe('1 hackathon build, written up with what worked and what broke.');
    expect(describeCategory('engineering', 0)).toBe('0 build logs: apps, AI systems and the infrastructure behind my sites.');
    expect(describeCategory('hackathon', 2)).toBe('2 hackathon builds, written up with what worked and what broke.');
  });
  test('the open source sentence makes no claim', () => {
    expect(describeCategory('open-source', 0)).toBe('Nothing here yet.');
    expect(describeCategory('open-source', 1)).toBe('1 post about open source work.');
    expect(describeCategory('open-source', 4)).toBe('4 posts about open source work.');
  });
});

describe('topics', () => {
  test('the display map', () => {
    expect(topicName('ai')).toBe('AI');
    expect(topicName('ai-agents')).toBe('AI agents');
    expect(topicName('gcp')).toBe('GCP');
    expect(topicName('google-cloud')).toBe('Google Cloud');
    expect(topicName('k3s')).toBe('K3s');
    expect(topicName('Kubernetes')).toBe('Kubernetes');
  });
  test('any other tag turns hyphens into spaces; a title takes a capital first letter', () => {
    expect(topicName('speech-to-text')).toBe('speech to text');
    expect(topicTitle('speech-to-text')).toBe('Speech to text');
    expect(topicTitle('privacy')).toBe('Privacy');
    expect(topicTitle('gcp')).toBe('GCP');
    expect(topicName('constructor')).toBe('constructor'); // no prototype lookups
  });
  test('ordered by count, then alphabetically', () => {
    expect(orderTopics({b: 2, a: 2, c: 3, d: 1})).toEqual(['c', 'a', 'b', 'd']);
  });
});

describe('punctuation', () => {
  test('curly quotes, apostrophes and ellipses, as real characters', () => {
    expect(smartPunctuation("It's a \"quote\"...")).toBe('It’s a “quote”…');
  });
  test('dashes are left alone', () => {
    expect(smartPunctuation('a -- b')).toBe('a -- b');
  });
  test('code is untouched', () => {
    expect(smartPunctuation('Run <code>"x"</code> then "y"')).toBe('Run <code>"x"</code> then “y”');
  });
  test('no break spaces around a multiplication sign and before a dash', () => {
    expect(noBreakSymbols('Anthropic × Snowflake')).toBe('Anthropic × Snowflake');
    expect(noBreakSymbols('Queries — fast')).toBe('Queries — fast');
    expect(noBreakSymbols('a - b')).toBe('a\u00a0- b');
    expect(noBreakSymbols('plain words')).toBe('plain words');
  });
  test('a short word after a dash stays with the next word', () => {
    const out = noBreakSymbols('Query Databases \u2014 A Dual-Model Text-to-SQL Agent');
    expect(out).toBe('Query Databases\u00a0\u2014 A\u00a0Dual-Model Text-to-SQL Agent');
  });
  test('a title with no short word after the dash is unchanged beyond the dash', () => {
    expect(noBreakSymbols('Query Databases \u2014 Dual Models')).toBe('Query Databases\u00a0\u2014 Dual Models');
  });
});

describe('helper edge cases', () => {
  test('reading time is never below one minute', () => {
    expect(readingMinutes({readTime: 0.4})).toBe(1);
    expect(readingTime({readTime: 0.4})).toBe('1 min');
  });
  test('a null date formats as nothing', () => {
    expect(dateShort(null)).toBe('');
    expect(dateLong(undefined)).toBe('');
  });
  test('placed counts as a result', () => {
    expect(isResultBadge('Placed 2nd')).toBe(true);
  });
  test('splitLines drops stray dots', () => {
    expect(splitLines('A · · B')).toEqual(['A', 'B']);
    expect(splitLines('A ·B')).toEqual(['A', 'B']);
    expect(splitLines('·')).toEqual([]);
  });
  test('a bad date makes no Published or Updated row', () => {
    const labels = postFacts({date: 'nope', updated: 'also nope', category: 'engineering'}).map(f => f.label);
    expect(labels).not.toContain('Published');
    expect(labels).not.toContain('Updated');
  });
});

describe('pinned strings and maps', () => {
  test('dateYear uses UTC at a new year boundary', () => {
    expect(dateYear('2027-01-01T03:00:00.000Z')).toBe('2027');
    expect(dateYear('2026-01-01T00:30:00.000Z')).toBe('2026');
  });
  test('every topic name', () => {
    expect(TOPIC_NAME_MAP).toEqual({
      ai: 'AI', 'ai-agents': 'AI agents', llm: 'LLM', sql: 'SQL', gcp: 'GCP', k3s: 'K3s', gitops: 'GitOps',
      devops: 'DevOps', android: 'Android', typescript: 'TypeScript', bigquery: 'BigQuery',
      'google-cloud': 'Google Cloud', snowflake: 'Snowflake', claude: 'Claude', gemini: 'Gemini',
      kubernetes: 'Kubernetes', firebase: 'Firebase', ollama: 'Ollama',
    });
  });
  test('site copy is exact', () => {
    expect(TAGLINE).toBe('Resolving dependencies, one idea at a time.');
    expect(RSS_DESCRIPTION).toBe('First hand build logs by Sudharsana Rajasekaran.');
    expect(HOME_DESCRIPTION).toBe('Build logs by Sudharsana Rajasekaran, Staff Data Engineer: AI agents built with hackathon teams, an Android voice typing app, and self hosted infrastructure.');
    expect(SELECTED_WORK.map(r => [r.label, r.slug, r.name, r.rest])).toEqual([
      ['Hackathon', 'healthforce-snowflake-anthropic-hackathon', 'HealthForce', ', first place with a team of three at the Anthropic \u00d7 Snowflake Intelligence at Work Hackathon'],
      ['Android', 'babblescribe-private-voice-typing', 'BabbleScribe', ', private voice typing for Android'],
      ['AI agents', 'text-to-sql-agent', 'A text to SQL agent', ' for my chat app, built on two local models'],
      ['Homelab', 'k3s-blog-architecture', 'The K3s cluster', ' behind this site'],
    ]);
    expect(ABOUT_LEDGER.map(r => r.label)).toEqual(['Elsewhere', 'Hackathons', 'Android', 'AI systems', 'Infrastructure']);
    expect(ABOUT_LEDGER.some(r => r.label === 'Work')).toBe(false);
  });
});

describe('more helper cases', () => {
  test('displayText keeps a no break space on each side of a multiplication sign', () => {
    expect(displayText('A \u00d7 B')).toBe('A\u00a0\u00d7\u00a0B');
  });
  test('status and result badges', () => {
    expect(isStatusBadge('Released v1')).toBe(true);
    expect(isStatusBadge('Available on F-Droid')).toBe(true);
    expect(isStatusBadge('Unavailable')).toBe(false);
    expect(isResultBadge('Winner')).toBe(true);
    expect(isResultBadge('Workplace Safety Track')).toBe(false);
  });
  test('a hackathon post files under Hackathons and shows its reading time in words', () => {
    const rows = postFacts({...bare, category: 'hackathon', readTime: 9});
    const filed = rows.find(f => f.label === 'Filed under')!;
    expect(filed.href).toBe('/category/hackathons');
    expect(rows.find(f => f.label === 'Reading time')!.lines).toEqual(['9 minutes']);
  });
  test('a dash gets a no break space before it', () => {
    expect(noBreakSymbols('A \u2013 B')).toBe('A\u00a0\u2013 B');
  });
  test('tag lookup ignores case', () => {
    expect(topicName('K3S')).toBe('K3s');
    expect(topicTitle('k3s')).toBe('K3s');
  });
});

// The loader reads content/posts under the working directory, so run it in a throwaway one.
async function loadFixturePosts(files: Record<string, string>): Promise<any[]> {
  const directory = await mkdtemp(join(tmpdir(), 'blog-loader-test-'));
  try {
    await mkdir(join(directory, 'content', 'posts'), {recursive: true});
    for (const [name, text] of Object.entries(files)) await writeFile(join(directory, 'content', 'posts', name), text);
    const source = resolve('server/lib/posts.ts');
    const run = `import {getAllPosts} from ${JSON.stringify(source)}; process.stdout.write('@@' + JSON.stringify(await getAllPosts()));`;
    const child = Bun.spawn([process.execPath, '-e', run], {cwd: directory, stdout: 'pipe', stderr: 'inherit'});
    const out = await new Response(child.stdout).text();
    expect(await child.exited).toBe(0);
    return JSON.parse(out.slice(out.lastIndexOf('@@') + 2));
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
}

describe('splitLines linear and exact', () => {
  test('a 40,000 space value returns quickly', () => {
    const value = `a${' '.repeat(40000)}b`;
    const start = performance.now();
    expect(splitLines(value)).toEqual([value]);
    expect(performance.now() - start).toBeLessThan(200);
  });
  test('real values split as before', () => {
    expect(splitLines('Android 11+ · Free · No account')).toEqual(['Android 11+', 'Free', 'No account']);
    expect(splitLines('Gemini 4 Argon SF Hackathon · Track 1: Million Token Engineering')).toEqual(['Gemini 4 Argon SF Hackathon', 'Track 1: Million Token Engineering']);
  });
  test('no separator is one line and a dot inside a word is not split', () => {
    expect(splitLines('Just one line')).toEqual(['Just one line']);
    expect(splitLines('a·b')).toEqual(['a·b']);
  });
});

describe('post loader types', () => {
  test('numeric front matter values are coerced and never throw', async () => {
    const posts = await loadFixturePosts({
      'numbers.md': ['---', 'title: 42', 'slug: 7', 'excerpt: 42', 'event: 2026', 'badge: 1', 'highlights:', '  - 5', '  - "Key: value"', 'date: 2026-11-10', '---', 'Body text of the post.'].join('\n'),
    });
    const post = posts[0];
    expect(post.title).toBe('42');
    expect(post.slug).toBe('7');
    expect(post.excerpt).toBe('Body text of the post....');
    expect(post.event).toBe('2026');
    expect(post.badge).toBe('1');
    expect(post.highlights).toEqual(['5', 'Key: value']);
    expect(() => postFacts(post)).not.toThrow();
    expect(() => post.highlights.map(splitHighlight)).not.toThrow();
  });
  test('missing badge and event stay undefined, a string excerpt is kept, a valid updated date arrives', async () => {
    const posts = await loadFixturePosts({
      'plain.md': ['---', 'title: Plain', 'excerpt: A short one.', 'date: 2026-11-10', 'updated: 2026-11-12', '---', 'Body.'].join('\n'),
    });
    expect(posts[0].badge).toBeUndefined();
    expect(posts[0].event).toBeUndefined();
    expect(posts[0].excerpt).toBe('A short one.');
    expect(posts[0].updated).toBe('2026-11-12T00:00:00.000Z');
  });
  test('a broken, code or unsafe post never takes the loader down', async () => {
    const posts = await loadFixturePosts({
      'ok.md': ['---', 'title: Fine', 'date: 2026-11-10', '---', 'Body.'].join('\n'),
      'broken.md': ['---', 'title: {toString: 1}', 'date: 2026-11-10', '---', 'Body.'].join('\n'),
      'code.md': ['---js', '({title: "Code", date: "2026-11-10"})', '---', 'Body.'].join('\n'),
      'word.md': 'constructor',
      'urls.md': ['---', 'title: Urls', 'date: 2026-11-10', 'video: "javascript:alert(1)"', 'cover: "//evil.example/x.png"', 'poster: "http://insecure.example/x.png"', 'captions: /assets/x.vtt', 'repoUrl: https://example.com/r', '---', 'Body.'].join('\n'),
      'bs.md': ['---', 'title: Bs', 'date: 2026-11-08', 'cover: "/\\\\evil.example/x.png"', 'video: "/\\t/evil.example/v.mp4"', 'poster: "/\\n/evil.example"', 'captions: "/a b.vtt"', 'repoUrl: "//evil.example/x.png"', '---', 'Body.'].join('\n'),
      'urls2.md': ['---', 'title: Urls2', 'date: 2026-11-09', 'cover: /assets/x.png', 'poster: https://example.com/x.png', '---', 'Body.'].join('\n'),
    });
    const bySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));
    expect(bySlug.broken).toBeUndefined();
    expect(bySlug.code).toBeUndefined();
    expect(bySlug.ok.title).toBe('Fine');
    expect(bySlug.urls.video).toBeUndefined();
    expect(bySlug.urls.cover).toBeUndefined();
    expect(bySlug.urls.poster).toBeUndefined();
    expect(bySlug.urls.captions).toBe('/assets/x.vtt');
    expect(bySlug.urls.repoUrl).toBe('https://example.com/r');
    for (const key of ['cover', 'video', 'poster', 'captions', 'repoUrl'] as const) expect(bySlug.bs[key], key).toBeUndefined();
    expect(bySlug.urls2.cover).toBe('/assets/x.png');
    expect(bySlug.urls2.poster).toBe('https://example.com/x.png');
  });
  test('an https URL that cannot be parsed or has no host is dropped', async () => {
    const urls = ['https://', 'https://example.com:99999/x.png', 'https://ex<ample.com/x.png'];
    const files: Record<string, string> = {'good.md': ['---', 'title: Good', 'date: 2026-11-10', 'cover: https://example.com/x.png', '---', 'Body.'].join('\n')};
    urls.forEach((url, n) => {
      files[`bad${n}.md`] = ['---', `title: Bad${n}`, 'date: 2026-11-09', `cover: "${url}"`, '---', 'Body.'].join('\n');
    });
    const posts = await loadFixturePosts(files);
    const bySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));
    expect(bySlug.good.cover).toBe('https://example.com/x.png');
    urls.forEach((url, n) => expect(bySlug[`bad${n}`].cover, url).toBeUndefined());
  });
  test('all ten real posts keep their cover, poster, video and captions', async () => {
    const matter = (await import('gray-matter')).default;
    const {readdir, readFile} = await import('node:fs/promises');
    const files = (await readdir(resolve('content/posts'))).filter(file => file.endsWith('.md'));
    const posts = await getAllPosts();
    expect(files.length).toBe(10);
    for (const file of files) {
      const {data} = matter(await readFile(resolve('content/posts', file), 'utf-8'), {});
      const post = posts.find(item => item.slug === (data.slug || file.replace(/\.md$/, '')))!;
      for (const key of ['cover', 'poster', 'video', 'captions'] as const) expect(post[key], `${file} ${key}`).toBe(data[key]);
    }
  });
});

describe('summaryText', () => {
  test('short text is unchanged', () => {
    expect(summaryText('A short line.', 140)).toBe('A short line.');
    expect(summaryText('Exactly ten', 11)).toBe('Exactly ten');
  });
  test('long text is cut at a word boundary with an ellipsis', () => {
    const out = summaryText('The quick brown fox jumps over the lazy dog', 20);
    expect(out).toBe('The quick brown fox\u2026');
    expect(out.length).toBeLessThanOrEqual(21);
  });
  test('a cut that lands exactly on a space keeps the whole word before it', () => {
    expect(summaryText('alpha beta gamma', 10)).toBe('alpha beta\u2026');
  });
  test('no trailing punctuation before the ellipsis', () => {
    expect(summaryText('First part, second part, third part', 17)).toBe('First part\u2026');
    expect(summaryText('One two: three four', 8)).toBe('One two\u2026');
    expect(summaryText('One two \u2014 three four', 10)).toBe('One two\u2026');
    expect(summaryText('One two; three four', 8)).toBe('One two\u2026');
  });
  test('a single long word is cut at max', () => {
    expect(summaryText('Supercalifragilisticexpialidocious', 10)).toBe('Supercalif\u2026');
  });
});

describe('real content', () => {
  test('every tag uses only a to z, 0 to 9 and hyphen', async () => {
    const posts = await getAllPosts();
    expect(posts.length).toBeGreaterThan(0);
    for (const post of posts) {
      for (const tag of post.tags) expect(tag, `${post.slug}: ${tag}`).toMatch(/^[a-z0-9-]+$/);
    }
  });
});
