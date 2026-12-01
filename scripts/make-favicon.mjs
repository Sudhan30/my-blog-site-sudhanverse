// Renders the favicon set from the real font: an ink square with a 6px radius (at 64px
// scale) and the initials SR in Sofia Sans Condensed 700. Run: CHROME=/path/to/chrome bun scripts/make-favicon.mjs
import {chromium} from 'playwright-core';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fontFile = join(root, 'node_modules/@fontsource/sofia-sans-condensed/files/sofia-sans-condensed-latin-700-normal.woff2');
const font = readFileSync(fontFile).toString('base64');
const sizes = [32, 180, 192];
const stamp = '2026-12';
const INK = '#182233';
const GROUND = '#f8fafd';

// A one image ICO that wraps the PNG (supported by every current browser and feed reader).
const icoFromPng = (png, size) => {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = size; head[7] = size; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
};

const html = size => `<!doctype html><html><head><style>
@font-face { font-family: 'Favicon Font'; font-weight: 700; src: url(data:font/woff2;base64,${font}) format('woff2'); }
html, body { margin: 0; background: transparent; }
.tile {
  width: ${size}px; height: ${size}px; box-sizing: border-box;
  border-radius: ${(size * 6) / 64}px; background: ${INK}; color: ${GROUND};
  display: grid; place-items: center;
  font: 700 ${size * 0.6}px/1 'Favicon Font', sans-serif; letter-spacing: ${size * -0.01}px;
}
.tile span { transform: translateY(${size * 0.02}px); }
</style></head><body><div class="tile"><span>SR</span></div></body></html>`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`,
  args: ['--no-sandbox', '--disable-lcd-text'],
});
try {
  for (const size of sizes) {
    const page = await browser.newPage({viewport: {width: size, height: size}, deviceScaleFactor: 1});
    await page.setContent(html(size));
    await page.evaluate(() => document.fonts.load("700 32px 'Favicon Font'").then(() => document.fonts.ready));
    const png = await page.screenshot({omitBackground: true, clip: {x: 0, y: 0, width: size, height: size}});
    const out = join(root, 'public', `favicon-${stamp}-${size}.png`);
    writeFileSync(out, png);
    if (size === 32) writeFileSync(join(root, 'public', 'favicon.ico'), icoFromPng(png, size));
    console.log('wrote', out, png.length, 'bytes');
    await page.close();
  }
} finally {
  await browser.close();
}
