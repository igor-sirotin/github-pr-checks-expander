# Chrome Web Store listing

Source of truth for the fields the CWS API can't set. Paste into the Developer Dashboard
on first submission and whenever this file changes.

## Package

- Zip: `npm run package` → `dist/github-pr-checks-expander-<version>.zip` (CI attaches it to each GitHub Release).

## Store listing tab

**Name** (from manifest): GitHub PR Checks Expander

**Summary** (from manifest description, ≤132 chars):
Shows every CI job in a GitHub pull request's checks list at once, with no inner scrollbar.

**Description:**

```
GitHub caps the checks list in a pull request's merge box at about five rows and puts the rest behind a small inner scrollbar. On a repository with twenty CI jobs, finding the one that failed means scrolling inside a 300px box.

This extension removes that cap, so every check is visible at once.

• Merge box checks list: full height instead of a 300px scroll area
• Legacy merge box: full height
• Commit status popover (the ✓/✗ next to a commit): up to 80% of the window
• Collapsing a section by its header still works

It is a single CSS file. No JavaScript, no permissions beyond adding that stylesheet to github.com, no data collected.

Open source: https://github.com/igor-sirotin/github-pr-checks-expander
```

**Category:** Developer Tools
**Language:** English
**Icon:** `icons/icon128.png`
**Screenshots (1280×800):** `store/out/screenshot-1.png`, `store/out/screenshot-2.png`. Find a PR with
`scripts/find-pr.sh` (12–30 checks, at least one failing), capture with
`node scripts/capture.mjs <pr-url>` (a PR with many checks; needs github.com access), then `npm run store:assets`.
**Small promo tile (440×280):** `store/out/promo-440x280.png`
**Homepage URL:** https://igorsirotin.dev/projects/github-pr-checks-expander/
**Support URL:** https://github.com/igor-sirotin/github-pr-checks-expander/issues

## Privacy tab

**Single purpose:**
Remove the height limit on the checks list in GitHub pull requests so every CI job is visible at once.

**Permission justifications:**
- Host permission (content script CSS on `https://github.com/*`): Injects one stylesheet that changes the layout of the pull request merge box. No script runs.

**Remote code:** No, I am not using remote code.

**Data usage:** Nothing collected. Certify all three statements.

**Privacy policy URL:** https://igorsirotin.dev/projects/github-pr-checks-expander/privacy/

## Distribution tab

Public, all regions.
