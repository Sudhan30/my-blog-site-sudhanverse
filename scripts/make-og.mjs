// Renders the default share card (1200 by 630) from the real fonts.
// Run: CHROME=/path/to/chrome bun scripts/make-og.mjs
import {chromium} from 'playwright-core';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = name => readFileSync(join(root, `node_modules/@fontsource/${name}`)).toString('base64');
const condensed = font('sofia-sans-condensed/files/sofia-sans-condensed-latin-700-normal.woff2');
const semi = font('sofia-sans-semi-condensed/files/sofia-sans-semi-condensed-latin-700-normal.woff2');
const regular = font('sofia-sans/files/sofia-sans-latin-400-normal.woff2');

const html = `<!doctype html><html><head><style>
@font-face { font-family: 'OG Condensed'; font-weight: 700; src: url(data:font/woff2;base64,${condensed}) format('woff2'); }
@font-face { font-family: 'OG Semi'; font-weight: 700; src: url(data:font/woff2;base64,${semi}) format('woff2'); }
@font-face { font-family: 'OG Sans'; font-weight: 400; src: url(data:font/woff2;base64,${regular}) format('woff2'); }
html, body { margin: 0; }
.card { position: relative; width: 1200px; height: 630px; box-sizing: border-box; padding: 80px; background: #182233; color: #f8fafd; }
h1 { margin: 0; font: 700 96px/1 'OG Condensed', sans-serif; white-space: nowrap; }
.name { margin: 40px 0 0; font: 700 40px/1.2 'OG Semi', sans-serif; }
.url { position: absolute; left: 80px; bottom: 80px; margin: 0; font: 400 28px/1 'OG Sans', sans-serif; color: #b8c2cc; }
</style></head><body><div class="card">
<h1>Resolving dependencies,<br>one idea at a time.</h1>
<p class="name">Sudharsana Rajasekaran</p>
<p class="url">blog.sudharsana.dev</p>
</div></body></html>`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage({viewport: {width: 1200, height: 630}, deviceScaleFactor: 1});
  await page.setContent(html);
  await page.evaluate(() => Promise.all([
    document.fonts.load("700 96px 'OG Condensed'"), document.fonts.load("700 40px 'OG Semi'"), document.fonts.load("400 28px 'OG Sans'"),
  ]).then(() => document.fonts.ready));
  const png = await page.screenshot({clip: {x: 0, y: 0, width: 1200, height: 630}});
  const out = join(root, 'public', 'og-2026-12.png');
  writeFileSync(out, png);
  console.log('wrote', out, png.length, 'bytes');
} finally {
  await browser.close();
}
