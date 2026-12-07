#!/usr/bin/env node
// Captures the merge box of a real PR with and without the extension, for docs and the store.
// Pick an open PR with more than ~6 checks. Needs network access to github.com.
// A very long checks list is cut at MAX_HEIGHT CSS px (default 900) so it stays readable in a store image.
// Usage: [MAX_HEIGHT=900] node scripts/capture.mjs <pr-url>   -> docs/before.png, docs/after.png
import { chromium } from 'playwright';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const prUrl = process.argv[2];
const maxHeight = Number(process.env.MAX_HEIGHT || 900);
if (!prUrl) { console.error('usage: node scripts/capture.mjs <pr-url>'); process.exit(1); }
mkdirSync(path.join(root, 'docs'), { recursive: true });

for (const [name, withExt] of [['before', false], ['after', true]]) {
  const ctx = await chromium.launchPersistentContext(mkdtempSync(path.join(tmpdir(), 'ghce-')), {
    channel: 'chromium',
    args: withExt ? [`--disable-extensions-except=${root}`, `--load-extension=${root}`] : [],
    viewport: { width: 1100, height: 1400 },
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  await page.goto(prUrl, { waitUntil: 'networkidle' });
  const box = page.locator('[data-testid="mergebox-partial"]').first();
  await box.waitFor({ timeout: 30000 });
  await box.scrollIntoViewIfNeeded();
  const b = await box.boundingBox();
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
  const clip = { x: b.x + scroll.x, y: b.y + scroll.y, width: b.width, height: Math.min(b.height, maxHeight) };
  await page.screenshot({ path: path.join(root, 'docs', `${name}.png`), fullPage: true, clip });
  console.log(`docs/${name}.png`);
  await ctx.close();
}
