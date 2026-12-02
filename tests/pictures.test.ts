import {describe, expect, test} from 'bun:test';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {inflateSync} from 'node:zlib';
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

/**
 * Minimal PNG reader for tests: returns a function that gives the RGBA of one pixel.
 * Handles non-interlaced files only: colour types 6, 4, 2, 0 at 8 bit and type 3 at 1, 2, 4, 8 bit.
 * Throws on anything else so a test fails loudly instead of passing by accident.
 */
function decodePng(buf: Buffer): {width: number; height: number; pixel: (x: number, y: number) => [number, number, number, number]} {
  if (buf.length < 8 || buf.subarray(0, 8).compare(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) !== 0) throw new Error('not a PNG file');
  let width = 0, height = 0, depth = 0, colorType = -1, interlace = -1;
  let palette: Buffer | null = null;
  let trns: Buffer | null = null;
  const idat: Buffer[] = [];
  for (let pos = 8; pos + 8 <= buf.length;) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (!width || !height || colorType < 0) throw new Error('PNG has no IHDR');
  if (interlace !== 0) throw new Error(`unsupported PNG: interlace method ${interlace}`);
  const channels = ({0: 1, 2: 3, 3: 1, 4: 2, 6: 4} as Record<number, number>)[colorType];
  const okDepth = colorType === 3 ? [1, 2, 4, 8].includes(depth) : depth === 8;
  if (!channels || !okDepth) throw new Error(`unsupported PNG: colour type ${colorType} at bit depth ${depth}`);
  if (colorType === 3 && !palette) throw new Error('palette PNG has no PLTE chunk');

  const bitsPerPixel = channels * depth;
  const bpp = Math.max(1, bitsPerPixel >> 3); // filter byte distance
  const stride = Math.ceil((width * bitsPerPixel) / 8);
  const raw = inflateSync(Buffer.concat(idat));
  if (raw.length !== (stride + 1) * height) throw new Error('PNG data length does not match its header');
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[dst + i - bpp] : 0;
      const b = y > 0 ? out[dst - stride + i] : 0;
      const c = i >= bpp && y > 0 ? out[dst - stride + i - bpp] : 0;
      let add: number;
      if (filter === 0) add = 0;
      else if (filter === 1) add = a;
      else if (filter === 2) add = b;
      else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else throw new Error(`unsupported PNG: scanline filter ${filter}`);
      out[dst + i] = (raw[src + i] + add) & 255;
    }
  }

  const pixel = (x: number, y: number): [number, number, number, number] => {
    if (x < 0 || y < 0 || x >= width || y >= height) throw new Error('pixel outside the picture');
    const row = y * stride;
    if (colorType === 3) {
      const bit = x * depth;
      const idx = (out[row + (bit >> 3)] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
      if (idx * 3 + 2 >= palette!.length) throw new Error('palette index out of range');
      return [palette![idx * 3], palette![idx * 3 + 1], palette![idx * 3 + 2], trns && idx < trns.length ? trns[idx] : 255];
    }
    const o = row + x * channels;
    if (colorType === 6) return [out[o], out[o + 1], out[o + 2], out[o + 3]];
    if (colorType === 4) return [out[o], out[o], out[o], out[o + 1]];
    if (colorType === 2) return [out[o], out[o + 1], out[o + 2], 255];
    return [out[o], out[o], out[o], 255];
  };
  return {width, height, pixel};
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
    // read the pixels in this file, so the test needs no program outside the repository
    const png = decodePng(buf);
    expect(png.pixel(0, 0)[3]).toBe(0);
    expect(png.pixel(width - 1, height - 1)[3]).toBe(0);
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

describe('The two BabbleScribe posts read as a pair', () => {
  const NEW_TITLE = 'How BabbleScribe Works: Private Voice Typing on Android';
  const OLD_TITLE = 'BabbleScribe: Private Voice Typing for Android';

  test('the technical post has the new title and keeps its address', () => {
    const tech = matter(readFileSync(TECH, 'utf8'));
    expect(tech.data.title).toBe(NEW_TITLE);
    expect(tech.data.slug).toBe('babblescribe-private-voice-typing');
  });

  test('each post links to the other', () => {
    const tech = matter(readFileSync(TECH, 'utf8'));
    const story = matter(readFileSync(STORY, 'utf8'));
    const first = tech.content.split('\n').find(line => line.trim() !== '') || '';
    expect(first).toContain('](/post/why-i-built-babblescribe)');
    expect(story.content).toContain('](/post/babblescribe-private-voice-typing)');
  });

  test('both posts link to the GitHub release and neither says coming soon to Google Play', () => {
    const RELEASES = 'https://github.com/Sudhan30/babblescribe/releases/latest';
    for (const file of [TECH, STORY]) {
      const raw = readFileSync(file, 'utf8');
      expect(raw).toContain(RELEASES);
      expect(raw).not.toContain('Coming soon to Google Play');
    }
  });

  test('the technical post uses the labels of app version 0.33.2', () => {
    const raw = readFileSync(TECH, 'utf8');
    expect(raw).toContain('**My GPU server**');
    expect(raw).not.toContain('My own server');
    expect(raw).not.toMatch(/\bHistory\b/);
    // the app has allowed screenshots since 0.25.6, so the post must not say otherwise
    expect(raw).not.toMatch(/hidden from screenshots/i);
  });

  test('the home page shows the new title only, and the post page links to the story', async () => {
    const pages = await renderRealPages(['/', '/post/babblescribe-private-voice-typing']);
    expect(pages['/'].html).toContain(NEW_TITLE);
    expect(pages['/'].html).not.toContain(OLD_TITLE);
    expect(pages['/post/babblescribe-private-voice-typing'].html).toContain('href="/post/why-i-built-babblescribe"');
  });
});
