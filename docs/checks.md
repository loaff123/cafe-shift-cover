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

The first API request to create the repository returned HTTP 403. The public repository subsequently became available and its owner, permissions and empty history were verified. The Pages settings API also returned HTTP 403. A branch push alone does not establish that the site is live.
