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

const MAX_BYTES = 600 * 1024;
const PLATE = '#edf2f6';
const LINE = '#d3dae1';
const INK = '#454d5d';

const font = readFileSync(join(root, 'node_modules/@fontsource/sofia-sans/files/sofia-sans-latin-600-normal.woff2')).toString('base64');
const data = (name) => `data:image/png;base64,${readFileSync(join(src, name)).toString('base64')}`;

const css = (W, H) => `
@font-face { font-family: 'Sofia Sans'; font-weight: 600; src: url(data:font/woff2;base64,${font}) format('woff2'); }
* { box-sizing: border-box; margin: 0; }
html, body { width: ${W}px; height: ${H}px; background: ${PLATE}; overflow: hidden; }
.tile { position: absolute; overflow: hidden; }
.tile img { display: block; max-width: none; }
/* The border sits on top of the image so the image keeps its exact size. */
.tile::after { content: ''; position: absolute; left: 0; top: 0; right: 0; bottom: 0; border: 2px solid ${LINE}; border-radius: inherit; pointer-events: none; }
.tile.cut::after { bottom: -200px; border-bottom: none; border-radius: 40px 40px 0 0; }
.cap { position: absolute; font: 600 34px/34px 'Sofia Sans', sans-serif; color: ${INK}; text-align: center; white-space: nowrap; }
`;

// Story cover: tall screens, top aligned, running off the bottom edge.
function coverJob() {
  const W = 2400, H = 1350, w = 704, gap = 72, top = 96;
  const files = ['home-light.png', 'share-audio-sheet-light.png', 'note-detail-light.png'];
  const left = (W - (3 * w + 2 * gap)) / 2;
  const tiles = files.map((f, i) =>
    `<div class="tile cut" style="left:${left + i * (w + gap)}px;top:${top}px;width:${w}px;height:${H - top}px;border-radius:40px 40px 0 0"><img src="${data(f)}" alt="" style="width:${w}px"></div>`).join('');
  return { file: 'story-cover-2026-12.png', W, H, html: `<style>${css(W, H)}</style>${tiles}` };
}

// App screens: four full screens, vertically centred.
function screensJob() {
  const W = 2400, H = 1350, w = 528, h = 1144, gap = 64;
  const files = ['home-light.png', 'first-run-choice-light.png', 'notes-light.png', 'notes-dark.png'];
  const left = (W - (4 * w + 3 * gap)) / 2;
  const top = (H - h) / 2;
  const tiles = files.map((f, i) =>
    `<div class="tile" style="left:${left + i * (w + gap)}px;top:${top}px;width:${w}px;height:${h}px;border-radius:32px"><img src="${data(f)}" alt="" style="width:${w}px;height:${h}px"></div>`).join('');
  return { file: 'app-screens-2026-12.png', W, H, html: `<style>${css(W, H)}</style>${tiles}` };
}

// Floating mic pills at source size: the 744 by 168 pill at 168,1386 plus 40px on every side.
function micJob() {
  const W = 1920, H = 1080;
  const PILL = { x: 128, y: 1346, w: 824, h: 248 };
  const states = [['recording', 'Recording'], ['transcribing', 'Transcribing'], ['polishing', 'Polishing'], ['done', 'Done'], ['error', 'Error']];
  const colGap = 56, capGap = 16, capH = 34;
  const cellH = PILL.h + capGap + capH;
  const free = H - 3 * cellH; // split into top margin, two gaps, bottom margin (equal top and bottom)
  const m = Math.floor(free / 4); // 46: margins and gaps (46 or 47) read as one even rhythm
  const gapRow = free - 2 * m; // total of the two gaps
  const gaps = [Math.ceil(gapRow / 2), Math.floor(gapRow / 2)];
  const rowTop = [m, m + cellH + gaps[0], m + 2 * cellH + gaps[0] + gaps[1]];
  const left = (W - (2 * PILL.w + colGap)) / 2;
  const cells = states.map(([key, label], i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const x = i === 4 ? (W - PILL.w) / 2 : left + col * (PILL.w + colGap);
    const y = rowTop[row];
    return `<div class="tile" style="left:${x}px;top:${y}px;width:${PILL.w}px;height:${PILL.h}px;border-radius:28px"><img src="${data(`floating-mic-${key}-light.png`)}" alt="" style="position:absolute;width:1080px;height:2340px;left:${-PILL.x}px;top:${-PILL.y}px"></div>
      <div class="cap" style="left:${x}px;top:${y + PILL.h + capGap}px;width:${PILL.w}px">${label}</div>`;
  }).join('');
  return { file: 'floating-mic-2026-12.png', W, H, html: `<style>${css(W, H)}</style>${cells}` };
}

const jobs = [screensJob(), micJob(), coverJob()];

const tmp = mkdtempSync(join(tmpdir(), 'bs-composites-'));
const browser = await chromium.launch({
  executablePath: process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`,
  args: ['--no-sandbox', '--disable-lcd-text'],
});
try {
  for (const job of jobs) {
    const page = await browser.newPage({ viewport: { width: job.W, height: job.H }, deviceScaleFactor: 1 });
    await page.setContent(`<!doctype html><html><body>${job.html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    const raw = join(tmp, 'raw.png');
    await page.screenshot({ path: raw });
    await page.close();
    const target = join(out, job.file);
    // Shrink the pixel width in steps, then quantise, until the file fits.
    let done = false;
    for (const width of [job.W, Math.round(job.W * 0.9), Math.round(job.W * 0.8)]) {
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
