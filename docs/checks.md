# Verification notes

## Local evidence

- Python 3.12.14 and OR-Tools 9.14.6206. All 26 unit tests passed, including the independent validator, greedy ranking, tiny exhaustive search, zero-time UNKNOWN and a simulated FEASIBLE response on a real incumbent. The simulation tests control flow without relying on machine speed. Regeneration with `--check` matched the bundled JSON.
- Node 24.22.3 and pnpm 11.25.0. Frozen installation, type checking, production build and all three CSV tests passed. CSV tests also passed with Melbourne and Los Angeles time zones.
- Chromium 156, clean contexts, 1440×900 and emulated 390×844. Four local Playwright checks passed. The two GitHub link checks require a public deployment and are skipped by the local command. The local checks cover the project subpath, asset loading, browser errors, state changes, comparison, language switch, reset, keyboard access and actual CSV downloads.
- The first covered phone capture placed the bottom border below the viewport. Shortened the mobile heading and tightened spacing. A new test confirms the full board fits after cover. A repeated preview run encountered a stale Vite lock from a defunct process. The test server now bypasses that process lock while retaining strict port ownership and refusing server reuse. The rerun passed.
- Vite reports Lucide's React "use client" directives during bundling. The app runs entirely in the browser. The rendered icons and interactions were checked in Chromium.

## Counterexamples

A swap between equally paid workers preserves headcount and total wages. When their shift has already started the validator still rejects the change. Another fixture has the right headcount and no qualified barista. This is one missing qualification with zero missing seats.

In the exhaustive repair fixture the A$492 solution needs four assignment changes. The A$508 solution wins with two. In the full week, chronological greedy leaves Sunday morning one person short. Omitting a wage comparison for incomplete rosters prevents treating a vacancy as savings.

## Hosting

The first API request to create the repository returned HTTP 403. The public repository subsequently became available and its owner, permissions and empty history were verified. The Pages settings API also returned HTTP 403. Pushing the separate static branch enabled Pages automatically. The initial URL returned 404 while the first build was queued. The [first deployment](https://github.com/loaff123/cafe-shift-cover/actions/runs/50469859773) completed and the signed-out test suite passed on both viewports.

The first mobile version placed the cached scenario label inside the expanded details. The updated version also shows it when collapsed. A browser assertion now checks its visibility.

## Reproduction check

A separate clone of the public repository, with its own Python environment and a frozen pnpm install, passed the Python and CSV tests. Regenerating the scenarios matched the committed JSON. Its build from [9c3f123](https://github.com/loaff123/cafe-shift-cover/commit/9c3f12303daf9c19a01284e03807b887c5318025) matched the release directory byte for byte.

The Playwright checks use Chromium in two viewport configurations. The phone check emulates touch and a 390×844 viewport. No physical handset or other browser engine was tested.

## Final public deployment

GitHub Pages served [the project path](https://loaff123.github.io/cafe-shift-cover/) over HTTPS from the root of `gh-pages`. The [deployment run](https://github.com/loaff123/cafe-shift-cover/actions/runs/50470118611) succeeded for `48e704e53012cff2355186dbc0640ee52a9e36d2`. GitHub reported a Node runtime warning for its managed upload action. The static HTML, JavaScript, CSS, SVG, both local fonts and notices fetched from Pages each matched the build byte for byte.

An initial mobile check timed out returning from GitHub to the demo. The README link was visible before GitHub finished replacing the article. A diagnostic run also saw a detached image element on desktop. The test now waits for the README image to load, reacquires the link if the article changes and uses touch on mobile. It still requires actual navigation back to a working demo.

All six signed-out browser tests then passed on the live release. Both viewport sizes exercised the gap, Leo's substitution, comparison, language change, no-cover case, reset, keyboard and motion controls, staff details and three CSV downloads. The demo opened the public source and the README led back to the demo. No browser errors or failed demo asset requests were observed. The screenshots in this directory are captures of the deployed page.
