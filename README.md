# @legendapp/list scroll-targeting repro

A self-contained browser harness for a scroll-targeting problem in `@legendapp/list` on the web
renderer (`@legendapp/list/react`), measured against the stock npm build, version **3.3.7**.

## The problem

A chat-shaped list is asked to put one specific item at `viewPosition: 0.5` — either through
`initialScrollIndex: {index, viewPosition}` at mount, or through `scrollToItem({item,
viewPosition: 0.5})` on a live list. When nothing else changes, the item lands where it was asked
to. But when the data changes or item heights change while the jump is still settling — a cached
partial window replaced by the full one, older items prepended, or image rows above the target
growing after mount — the target ends up far from `viewPosition: 0.5`: roughly 1300px off in one
case, and scrolled out of the rendered window entirely (the row is not in the DOM at all) in two
others.

This repo drives nine deterministic scenarios, measures where the target actually landed, and
prints a pass/fail table. Nothing is patched, forked, or vendored: the library comes from npm.

## Running it

```
npm install
npm start
```

`npm start` rebuilds the bundle and then runs every scenario 20 times. Useful flags:

```
node run.mjs --n=30                      # repetitions per scenario (default 20)
node run.mjs --only=hit-late-images      # one scenario
node run.mjs --variant=C                 # a different API configuration (see below)
node run.mjs --headed                    # watch it happen
node run.mjs --json=out.json             # write the raw per-run verdicts
```

`bun install` / `bun run.mjs` work too; nothing here is Node-specific.

To poke at it by hand instead, run `npm run build` and open `index.html` directly in a browser
(it is built as an IIFE precisely so `file://` works). The left column has one button per
scenario, a verdict panel, and a live event log.

### Browser

The runner launches the **system Chrome install** via Playwright's `channel: "chrome"`, so
`npx playwright install` is not needed. If you would rather use Playwright's own bundled
chromium, drop the `channel` option in `run.mjs`.

## The nine scenarios

| scenario | what it exercises |
| --- | --- |
| `open-newest` | Mount with no target: the list should land at the end. |
| `hit-cold` | Mount with data and the target already in hand, so `initialScrollIndex` is set on the very first commit. |
| `hit-warm` | An already-open, settled list is cleared and reloaded around a target — the imperative `scrollToItem` path. |
| `hit-two-phase` | A narrow cached window renders first, then is replaced by the full window, while the jump is still settling. |
| `hit-prepend` | Older items are prepended shortly after the jump. |
| `hit-late-images` | Image rows above the target grow twice after mount (at 150ms and 400ms), modelling image decode. |
| `send-at-end` | Items appended while pinned at the end: the list should stay at the end. |
| `page-up` | A prepend arriving after the jump has settled should not move the reading position. |
| `resize-at-end` | The viewport shrinks then grows while at the end: the end should hold. |
| `hit-then-end-anchor` | Jump to a target, then return to a live end-anchored view and append: appends should stay pinned to the end. |

Targets are asserted at `viewPosition: 0.5`; end-anchored scenarios assert distance-to-end.

## Reading the output

```
scenario              pass    missing  med err   p95 err   med settle  corrections
hit-late-images       0/20    0        1297.7px  1297.7px  828ms       3
```

- **pass** — runs where the target was fully visible *and* within 2px of the requested position
  (`PASS_THRESHOLD_PX` in `probe.ts`).
- **missing** — runs where the target row was not in the DOM at all when measured. `err` is
  undefined for those runs, so they are counted separately rather than folded into the medians
  (`-` in the error columns means every run was missing).
- **med err / p95 err** — signed distance between where the row was asked to sit and where it
  ended up, in CSS pixels; positive means it landed lower than requested.
- **med settle** — time from the start of the scenario until the list stopped moving and stopped
  re-measuring rows for 300ms.
- **corrections** — observed scroll movements after the jump was requested, beyond the first one.
  A proxy for internal re-anchoring, not a direct reading of it.

Each scenario resets the list to a fresh mount and waits for quiescence before its own clock
starts, so no run inherits the previous one's scroll position.

## Current results on stock 3.3.7

See [RESULTS.md](RESULTS.md) for the measured table. In short: `open-newest`, `hit-cold`,
`hit-warm`, `send-at-end`, `resize-at-end` and `hit-then-end-anchor` pass 20/20;
`hit-two-phase`, `hit-prepend`, `hit-late-images` and `page-up` fail 0/20.

## API variants

`--variant=<A..I>` changes only how the harness *calls* the library — no library code is touched.
It exists so different public-API configurations can be measured against the same nine scenarios.

| variant | change from the control |
| --- | --- |
| `A` | control (the default) |
| `B` | `onStartReachedThreshold` 0.5 instead of 2 |
| `C` | supplies `maintainVisibleContentPosition.shouldRestorePosition`, pinning the target as the only eligible anchor |
| `D` | matches the library's own chat example: no `dataKey`, no `getItemType`, `maintainVisibleContentPosition={true}`, numeric `initialScrollIndex` |
| `E` | omits `dataKey` only |
| `F` | routes a jump on a live list through a full `LegendList` remount carrying `initialScrollIndex`, instead of `scrollToItem` |
| `G` | `F` + `C` |
| `H` | drops the imperative `scrollToItem` call entirely, leaving the list to land the target from `dataKey` + `initialScrollIndex` |
| `I` | `H`, but keeps `scrollToItem` when the list has already rendered real content before the jump |

## Files

- `run.mjs` — Playwright runner; builds, drives every scenario N times, prints the table.
- `build.mjs` — esbuild bundle. Resolves `@legendapp/list` from `node_modules`. `--lib=<path>`
  points it at some other build instead; that is for experimentation only and nothing above
  depends on it.
- `app.tsx` — harness shell, scenario driver, and the measurement oracle.
- `chat.tsx` — the `LegendList` usage under test.
- `scenarios.ts` — the nine scenarios.
- `mock.ts` — seeded deterministic data plus a fake backend with 20ms latency.
- `probe.ts` — event log, quiescence detection, pass/fail verdict.
- `variants.ts` — the API configurations above.

## Measured on

- macOS 26.5.2, Apple Silicon (arm64)
- Google Chrome 151.0.7922.140 (via Playwright 1.50.1, `channel: "chrome"`, headless)
- Node 26.5.0
- React 19.2.0 / react-dom 19.2.0
- `@legendapp/list` 3.3.7 from npm
