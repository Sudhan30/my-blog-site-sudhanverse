import {describe, expect, test} from 'bun:test';

// Dates must not shift with the machine's zone: run everything as Los Angeles.
process.env.TZ = 'America/Los_Angeles';

import {dateYear, dateDay, dateLong, dateShort, readingMinutes, readingTime} from '../src/lib/format';
import {isResultBadge, isStatusBadge, postFacts, splitHighlight, splitLines} from '../src/lib/facts';
import {SELECTED_WORK, resolveSelectedWork} from '../src/lib/selected-work';
import {TOPIC_NAME_MAP, orderTopics, topicName, topicTitle} from '../src/lib/topics';
import {noBreakSymbols, smartPunctuation} from '../src/lib/punctuation';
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
    expect(ABOUT_LEDGER.map(r => r.label)).toEqual(['Elsewhere', 'Work', 'Hackathons', 'Android', 'AI systems', 'Infrastructure']);
    expect(JSON.stringify(ABOUT_LEDGER[1])).toBe('{"label":"Work","items":[{"parts":["Staff Data Engineer. I build data platforms."]}]}');
  });
});
