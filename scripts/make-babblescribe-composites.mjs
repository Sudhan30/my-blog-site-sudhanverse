// Build the three BabbleScribe composites from fresh app renders.
// Usage: bun scripts/make-babblescribe-composites.mjs <source-dir> [out-dir]
// Needs playwright-core (already a dependency), a Chromium (set CHROME to its
// path), and the pngquant, optipng and ImageMagick convert programs on PATH.
// Run the impeccable embed-prompt command on each output afterwards: this script rewrites the files and drops the provenance text.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(process.argv[2] ?? '');
const out = resolve(process.argv[3] ?? join(root, 'public/assets/images/babblescribe'));
if (!process.argv[2]) {
  console.error('usage: bun scripts/make-babblescribe-composites.mjs <source-dir> [out-dir]');
  process.exit(1);
}

mkdirSync(out, { recursive: true });

const W = 2400;
const H = 1350; // exactly 16 by 9
const MAX_BYTES = 600 * 1024;
const PLATE = '#edf2f6';
const LINE = '#d3dae1';
const INK = '#454d5d';
const SCREEN_RATIO = 1080 / 2340;

const font = readFileSync(join(root, 'node_modules/@fontsource/sofia-sans/files/sofia-sans-latin-600-normal.woff2')).toString('base64');
const data = (name) => `data:image/png;base64,${readFileSync(join(src, name)).toString('base64')}`;

const css = `
@font-face { font-family: 'Sofia Sans'; font-weight: 600; src: url(data:font/woff2;base64,${font}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${W}px; height: ${H}px; background: ${PLATE}; overflow: hidden; }
.tile { border: 1px solid ${LINE}; border-radius: 28px; overflow: hidden; }
.tile img { display: block; width: 100%; height: 100%; }
.cap { font: 600 38px/1 'Sofia Sans', sans-serif; color: ${INK}; text-align: center; }
`;

// Phone screens side by side, even gaps, centred on the plate.
function screensHtml(files, screenH, gap) {
  const w = Math.round(screenH * SCREEN_RATIO);
  const total = files.length * w + (files.length - 1) * gap;
  const left = Math.round((W - total) / 2);
  const top = Math.round((H - screenH) / 2);
  const tiles = files.map((f, i) =>
    `<div class="tile" style="position:absolute;left:${left + i * (w + gap)}px;top:${top}px;width:${w}px;height:${screenH}px"><img src="${data(f)}" alt=""></div>`).join('');
  return `<style>${css}</style>${tiles}`;
}

// Floating mic pills: crop the pill with even padding, two columns, name under each.
const PILL = { x: 128, y: 1346, w: 824, h: 248 }; // source pixels: the 744 by 168 pill at 168,1386 plus 40px on every side
const states = [
  ['recording', 'Recording'],
  ['transcribing', 'Transcribing'],
  ['polishing', 'Polishing'],
  ['done', 'Done'],
  ['error', 'Error'],
];
function micHtml() {
  const scale = 1.0;
  const tw = Math.round(PILL.w * scale) + 2; // + the two 1px borders, so the padding stays even
  const th = Math.round(PILL.h * scale) + 2;
  const capH = 38;
  const capGap = 26;
  const colGap = 100;
  const rowGap = 64;
  const cellH = th + capGap + capH;
  const gridH = 3 * cellH + 2 * rowGap;
  const top = Math.round((H - gridH) / 2);
  const left = Math.round((W - (2 * tw + colGap)) / 2);
  const cells = states.map(([key, label], i) => {
    const row = Math.floor(i / 2);
    const col = i % 2;
    // The last row holds one item: centre it.
    const x = i === 4 ? Math.round((W - tw) / 2) : left + col * (tw + colGap);
    const y = top + row * (cellH + rowGap);
    const iw = 1080 * scale;
    const ih = 2340 * scale;
    return `<div style="position:absolute;left:${x}px;top:${y}px;width:${tw}px">
      <div class="tile" style="width:${tw}px;height:${th}px;position:relative"><img src="${data(`floating-mic-${key}-light.png`)}" alt="" style="position:absolute;max-width:none;width:${iw}px;height:${ih}px;left:${-PILL.x * scale}px;top:${-PILL.y * scale}px"></div>
      <div class="cap" style="margin-top:${capGap}px">${label}</div></div>`;
  }).join('');
  return `<style>${css}</style>${cells}`;
}

const jobs = [
  { file: 'app-screens-2026-12.png', html: screensHtml(['home-light.png', 'first-run-choice-light.png', 'notes-light.png', 'notes-dark.png'], 990, 72) },
  { file: 'floating-mic-2026-12.png', html: micHtml() },
  { file: 'story-cover-2026-12.png', html: screensHtml(['home-light.png', 'share-audio-sheet-light.png', 'note-detail-light.png'], 1050, 100) },
];

const tmp = mkdtempSync(join(tmpdir(), 'bs-composites-'));
const browser = await chromium.launch({
  executablePath: process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`,
  args: ['--no-sandbox', '--disable-lcd-text'],
});
try {
  for (const job of jobs) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html><body>${job.html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    const raw = join(tmp, 'raw.png');
    await page.screenshot({ path: raw });
    await page.close();
    const target = join(out, job.file);
    // Shrink the pixel width in steps, then quantise, until the file fits.
    let done = false;
    for (const width of [2400, 2160, 1920, 1760, 1600]) {
      const height = (width * 9) / 16;
      execFileSync('convert', [raw, '-resize', `${width}x${height}!`, '-strip', join(tmp, 'sized.png')]);
      execFileSync('pngquant', ['256', '--nofs', '--speed', '1', '--force', '--output', target, join(tmp, 'sized.png')]);
      execFileSync('optipng', ['-quiet', '-o5', target]);
      const size = statSync(target).size;
      console.log(`${job.file} ${width}x${height} ${size} bytes`);
      if (size < MAX_BYTES) { done = true; break; }
    }
    if (!done) throw new Error(`${job.file} stays over 600 KB`);
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
console.log('\nNow record where each file came from. Run for each file:');
for (const job of jobs) console.log(`  impeccable embed-prompt ${join(out, job.file)} --prompt "<origin text>"`);
