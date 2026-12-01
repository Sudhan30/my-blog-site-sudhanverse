import {describe, expect, test} from 'bun:test';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {join, resolve} from 'node:path';
import matter from 'gray-matter';
import {renderRealPages} from './helpers';

const PUBLIC = resolve('public');
const DIR = join(PUBLIC, 'assets/images/babblescribe');
const NEW = ['app-screens-2026-12.png', 'floating-mic-2026-12.png', 'story-cover-2026-12.png'];
const TECH = 'content/posts/babblescribe-private-voice-typing.md';
const STORY = 'content/posts/why-i-built-babblescribe.md';

function pngSize(file: string): {width: number; height: number} {
  const head = readFileSync(file).subarray(0, 24);
  expect(head.subarray(1, 4).toString('latin1')).toBe('PNG');
  return {width: head.readUInt32BE(16), height: head.readUInt32BE(20)};
}

function imageRefs(markdown: string): {alt: string; src: string}[] {
  return [...markdown.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)].map(m => ({alt: m[1], src: m[2]}));
}

describe('BabbleScribe pictures (spec section 10)', () => {
  test.each(NEW)('%s is 16 by 9, at most 2400px wide, under 600 KB, with its origin recorded', name => {
    const file = join(DIR, name);
    expect(existsSync(file)).toBe(true);
    const {width, height} = pngSize(file);
    expect(width * 9).toBe(height * 16);
    expect(width).toBeLessThanOrEqual(2400);
    expect(statSync(file).size).toBeLessThan(600 * 1024);
    // the provenance text chunk written by the design tool; a rerun of the composite script drops it
    expect(readFileSync(file).includes('impeccable:prompt')).toBe(true);
  });

  test.each(NEW)('%s has an alpha channel and a transparent corner pixel', name => {
    const buf = readFileSync(join(DIR, name));
    const {width, height} = pngSize(join(DIR, name));
    const colorType = buf[25];
    // 3 is palette (alpha comes from a tRNS chunk), 4 and 6 carry alpha in each pixel
    expect([3, 4, 6]).toContain(colorType);
    if (colorType === 3) expect(buf.includes('tRNS')).toBe(true);
    const px = execFileSync('convert', [join(DIR, name), '-format', '%[fx:p{0,0}.a]%[fx:p{' + (width - 1) + ',' + (height - 1) + '}.a]', 'info:'], {encoding: 'utf8'});
    expect(px).toBe('00');
  });

  test('the origin text says the ground is transparent', () => {
    for (const name of NEW) expect(readFileSync(join(DIR, name)).includes('transparent ground')).toBe(true);
  });

  test('the old pictures stay in place, byte for byte (they are live link previews)', () => {
    const sha = (name: string) => createHash('sha256').update(readFileSync(join(DIR, name))).digest('hex');
    expect(sha('screens.png')).toBe('9eb7b2cb02c22d0b46ae5e2811cd9ff594aaca8daa9bd935fac6de0d141b0f73');
    expect(sha('pill.png')).toBe('9c8b3b2404ea86466799383aa14bd7b075f44fe668c22dcef5a1dc04a8eee0d3');
    expect(readFileSync(join(DIR, 'screens.png')).includes('impeccable:prompt')).toBe(true);
    expect(readFileSync(join(DIR, 'pill.png')).includes('impeccable:prompt')).toBe(true);
  });

  test('covers and figures point at the new files, and every picture a post names exists', () => {
    const tech = matter(readFileSync(TECH, 'utf8'));
    const story = matter(readFileSync(STORY, 'utf8'));
    expect(tech.data.cover).toBe('/assets/images/babblescribe/floating-mic-2026-12.png');
    expect(story.data.cover).toBe('/assets/images/babblescribe/story-cover-2026-12.png');
    const refs = imageRefs(tech.content);
    expect(refs.map(r => r.src)).toEqual([
      '/assets/images/babblescribe/app-screens-2026-12.png',
      '/assets/images/babblescribe/floating-mic-2026-12.png',
    ]);
    for (const src of [tech.data.cover, story.data.cover, ...refs.map(r => r.src), ...imageRefs(story.content).map(r => r.src)]) {
      expect(existsSync(join(PUBLIC, src))).toBe(true);
    }
  });

  test('the alt text names what the app shows now', () => {
    const refs = imageRefs(matter(readFileSync(TECH, 'utf8')).content);
    expect(refs[0].alt).toContain('Notes');
    expect(refs[0].alt).not.toContain('History');
    for (const state of ['recording', 'transcribing', 'polishing', 'done', 'error']) expect(refs[1].alt).toContain(state);
  });

  test('the cover of the technical post shows once, in the body', async () => {
    const tech = matter(readFileSync(TECH, 'utf8'));
    expect(tech.content.includes(tech.data.cover)).toBe(true);
    const path = '/post/babblescribe-private-voice-typing';
    const {html} = (await renderRealPages([path]))[path];
    const shown = html.match(/<img\b[^>]*src="\/assets\/images\/babblescribe\/floating-mic-2026-12\.png[^"]*"/g) || [];
    expect(shown.length).toBe(1);
    expect(html).toContain('property="og:image" content="https://blog.sudharsana.dev/assets/images/babblescribe/floating-mic-2026-12.png"');
  });
});
