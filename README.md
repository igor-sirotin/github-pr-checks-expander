# GitHub PR Checks Expander

A tiny browser extension that removes the height cap on the checks list in a GitHub pull request's merge box, so every CI job is visible at once instead of ~5 rows behind an inner scrollbar.

![A pull request's merge box with all 12 checks listed](docs/checks.png)

It is a single CSS file, with no JavaScript and no permissions beyond injecting that stylesheet on `github.com`.

## What it changes

| Element | GitHub default | With extension |
| --- | --- | --- |
| Merge box checks list (and other merge box sections) | 300px, scrolls | full height |
| Legacy merge box checks list | 231px, scrolls | full height |
| Commit status popover (✓/✗ next to a commit) | 230–380px | 80% of viewport |

Collapsing a section via its header still works.

## Install

**Chrome / Edge / Brave**

From the [Chrome Web Store](https://chromewebstore.google.com/detail/iijhpknndjnnoikhfpfcpnaidfnhoijm).

To run it from source instead:

1. Open `chrome://extensions` and enable *Developer mode*.
2. Click *Load unpacked* and select this directory.

**Firefox**

1. Open `about:debugging#/runtime/this-firefox`.
2. Click *Load Temporary Add-on…* and select `manifest.json`.

Temporary add-ons are removed when Firefox restarts. For a permanent install, sign it via [addons.mozilla.org](https://addons.mozilla.org/developers/) (an unlisted self-distributed add-on is fine):

```sh
npm run package   # dist/github-pr-checks-expander-<version>.zip
```

## If it stops working

GitHub's React UI uses hashed CSS module class names. Their format has changed before (`MergeBoxExpandable-module__expandableContent__xCBlh` became `expandableContent__0_lr6T`), so the stylesheet matches only the stable part of the name (`[class*="expandableContent__"]` inside `[data-testid="mergebox-partial"]`) and, where possible, `data-testid` attributes instead of classes. A component rename can still break it. In that case, inspect the checks list in DevTools, find the element with `max-height` and `overflow-y: auto`, and update the selector in `expand-checks.css`.

## Releasing

1. Bump `version` in `manifest.json`, `package.json` and `package-lock.json`, and add a CHANGELOG entry.
2. Merge, then publish a GitHub Release `vX.Y.Z` with the CHANGELOG entry as notes.
3. `.github/workflows/release.yml` checks the tag against the manifest, attaches the zip to the release,
   waits for approval in the `chrome-web-store` environment, then uploads to the Chrome Web Store and
   submits it for review (`scripts/cws-publish.sh`, CWS API v2, keyless auth).

Store listing text and privacy answers live in [`store/listing.md`](store/listing.md). Icons and store
images: `npm run store:assets`; screenshots of a real PR: `node scripts/capture.mjs <pr-url>`.
Privacy policy: [igorsirotin.dev/projects/github-pr-checks-expander/privacy](https://igorsirotin.dev/projects/github-pr-checks-expander/privacy/).

## License

[Apache License 2.0](LICENSE). The fonts are under the SIL Open Font License 1.1, see [`store/fonts`](store/fonts).

Not affiliated with, endorsed by or connected to GitHub. GitHub is a trademark of GitHub, Inc.
