#!/usr/bin/env node
// Captures the merge box of a real PR with and without the extension, for docs and the store.
// Pick an open PR with more than ~6 checks. Needs network access to github.com.
//
// GitHub only renders the merge box (and its checks list) for signed-in users, so this uses a
// persistent browser profile in ~/.cache/github-pr-checks-expander-capture. On the first run a
// browser window opens: sign in to GitHub there, then press Enter in the terminal.
//
// Usage: node scripts/capture.mjs <pr-url>   -> docs/before.png, docs/after.png
// If the merge box isn't found, the page is saved to docs/debug.png.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';

const root = path.resolve(import.meta.dirname, '..');
const profile = path.join(homedir(), '.cache', 'github-pr-checks-expander-capture');
const prUrl = process.argv[2];
if (!prUrl) {
  console.error('usage: node scripts/capture.mjs <pr-url>');
  process.exit(1);
}
mkdirSync(path.join(root, 'docs'), { recursive: true });

// The same selectors expand-checks.css targets: React merge box, then the legacy one.
const MERGE_BOX = '[data-testid="mergebox-partial"], .branch-action-item.open';

const launch = (withExt) =>
  chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: false,
    args: withExt ? [`--disable-extensions-except=${root}`, `--load-extension=${root}`] : [],
    viewport: { width: 1100, height: 1400 },
    deviceScaleFactor: 2,
  });

const signedIn = (page) =>
  page.evaluate(() => !!document.querySelector('meta[name="user-login"]')?.getAttribute('content'));

for (const [name, withExt] of [['before', false], ['after', true]]) {
  const ctx = await launch(withExt);
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  await page.goto(prUrl, { waitUntil: 'domcontentloaded' });

  if (!(await signedIn(page))) {
    await page.goto('https://github.com/login');
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    await rl.question('Sign in to GitHub in the browser window, then press Enter here. ');
    rl.close();
    await page.goto(prUrl, { waitUntil: 'domcontentloaded' });
    if (!(await signedIn(page))) {
      console.error('Still not signed in.');
      process.exit(1);
    }
  }

  const box = page.locator(MERGE_BOX).first();
  try {
    await box.waitFor({ timeout: 30000 });
  } catch (err) {
    await page.screenshot({ path: path.join(root, 'docs', 'debug.png'), fullPage: true });
    console.error('Merge box not found; saved docs/debug.png. Is the PR open?');
    throw err;
  }
  // Let the checks list finish loading and the stylesheet apply.
  await page.waitForLoadState('networkidle').catch(() => {});
  await box.scrollIntoViewIfNeeded();
  // The merge box element also holds the timeline gutter (status badge and the green line
  // left of the card). Clip to the card itself: the largest descendant with a border on all sides.
  const clip = await box.evaluate((el) => {
    const bordered = (e) => {
      const s = getComputedStyle(e);
      return ['Top', 'Right', 'Bottom', 'Left'].every(
        (k) => parseFloat(s[`border${k}Width`]) > 0 && s[`border${k}Style`] !== 'none',
      );
    };
    let best = null;
    let bestArea = 0;
    for (const e of [el, ...el.querySelectorAll('*')]) {
      if (!bordered(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.width * r.height > bestArea) { best = r; bestArea = r.width * r.height; }
    }
    const r = best ?? el.getBoundingClientRect();
    return { x: r.x + window.scrollX, y: r.y + window.scrollY, width: r.width, height: r.height };
  });
  await page.screenshot({ path: path.join(root, 'docs', `${name}.png`), fullPage: true, clip });
  console.log(`docs/${name}.png`);
  await ctx.close();
}
