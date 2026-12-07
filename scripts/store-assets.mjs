#!/usr/bin/env node
// Renders the extension icons and Chrome Web Store images from store/.
//   icons/icon{16,32,48,128}.png      <- store/icon.svg
//   store/out/promo-440x280.png       <- small promo tile
//   store/out/screenshot-N.png        <- 1280x800 frames around store/config.json screenshots
// Usage: npm run store:assets   (needs Playwright's Chromium; no network)
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const r = (p) => path.join(root, p);
const cfg = JSON.parse(readFileSync(r('store/config.json'), 'utf8'));
const dataUrl = (p, type) => `data:${type};base64,${readFileSync(r(p)).toString('base64')}`;
const svg = readFileSync(r('store/icon.svg'), 'utf8');
const fonts = `
  @font-face { font-family: 'Instrument Serif'; src: url(${dataUrl('store/fonts/instrument-serif.woff2', 'font/woff2')}); }
  @font-face { font-family: 'Geist'; font-weight: 100 900; src: url(${dataUrl('store/fonts/geist.woff2', 'font/woff2')}); }
  * { margin: 0; box-sizing: border-box; }`;
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

mkdirSync(r('icons'), { recursive: true });
mkdirSync(r('store/out'), { recursive: true });
const browser = await chromium.launch();

async function render(html, w, h, out, { transparent = false } = {}) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: r(out), omitBackground: transparent });
  await page.close();
  console.log(out);
}

for (const size of [16, 32, 48, 128]) {
  await render(
    `<style>${fonts} html,body{background:transparent} svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
    size, size, `icons/icon${size}.png`, { transparent: true },
  );
}

await render(
  `<style>${fonts}
    body { width: 440px; height: 280px; background: #0a0a0a; color: #fafafa; padding: 36px;
           display: flex; flex-direction: column; justify-content: space-between; font-family: Geist; }
    svg { width: 72px; height: 72px; margin: -9px; }
    h1 { font: 400 38px/1.05 'Instrument Serif'; letter-spacing: -0.01em; }
    p { margin-top: 10px; font-size: 15px; color: #a3a3a3; }
  </style>
  <body>${svg}<div><h1>${esc(cfg.name)}</h1><p>${esc(cfg.tagline)}</p></div></body>`,
  440, 280, 'store/out/promo-440x280.png',
);

// PNG width/height from the IHDR chunk.
const pngSize = (p) => {
  const b = readFileSync(r(p));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

// Screenshots: 1280x800 is the store's maximum, so show captures at their CSS size (pixels / scale)
// and only shrink them when they don't fit. layout "side" puts the caption left of a tall image;
// "stacked" (default) puts it above a wide one.
for (const [i, s] of cfg.screenshots.entries()) {
  if (!existsSync(r(s.image))) {
    console.warn(`skipped screenshot-${i + 1}: ${s.image} not found`);
    continue;
  }
  const side = s.layout === 'side';
  const scale = s.scale ?? 1;
  const { w, h } = pngSize(s.image);
  const [maxW, maxH] = side ? [728, 720] : [1120, 560];
  const fit = Math.min(1, maxW / (w / scale), maxH / (h / scale));
  const [iw, ih] = [Math.round((w / scale) * fit), Math.round((h / scale) * fit)];
  if (fit < 1) console.warn(`screenshot-${i + 1}: ${s.image} shrunk to ${Math.round(fit * 100)}%`);
  await render(
    `<style>${fonts}
      body { width: 1280px; height: 800px; background: #f5f5f5; display: flex; align-items: center;
             justify-content: center; padding: 40px 48px;
             flex-direction: ${side ? 'row' : 'column'}; gap: ${side ? 56 : 40}px; }
      h1 { font: 400 44px/1.1 'Instrument Serif'; color: #0a0a0a; letter-spacing: -0.01em;
           text-align: ${side ? 'left' : 'center'}; ${side ? 'width: 360px; flex: none;' : ''} }
      img { display: block; flex: none; }
    </style>
    <body><h1>${esc(s.caption)}</h1><img width="${iw}" height="${ih}" src="${dataUrl(s.image, 'image/png')}"></body>`,
    1280, 800, `store/out/screenshot-${i + 1}.png`,
  );
}

await browser.close();
