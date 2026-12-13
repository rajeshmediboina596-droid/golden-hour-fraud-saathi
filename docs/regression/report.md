# Regression report: UI polish and soft-modern redesign

Before: tag `baseline-pre-polish` (`61368d7`); see [`baseline.md`](baseline.md).
After: branch `version-1.1` at the soft-modern redesign (`8183b07`) plus the router unit test (`15ba65b`).

The work changed styling and layout only. Every existing `data-testid`, `aria-label` and i18n key is unchanged. One route was added, `/how-it-works`, which the owner approved. It holds everything that used to sit below the mic on the home page.

Before and after were measured on the same Windows laptop, against the same local production server (`node dist-server/index.js`, no API keys), on 13 Dec 2026.

## Results

| Metric | Before | After | Pass/fail |
|---|---|---|---|
| Typecheck | 0 errors | 0 errors | Pass |
| Lint | 0 problems | 0 problems | Pass |
| Unit tests | 696 passed | **700 passed** (+4 router tests) | Pass |
| E2E tests (Playwright, 2 workers) | 133 passed | **134 passed** (+1 for `/how-it-works`) | Pass |
| Line coverage, `src/lib` (must stay ≥ 96.7%) | 96.69% | **97.33%** | Pass |
| Lighthouse accessibility (mobile, 3 runs) | 100 | 100, 100, 100 | Pass |
| Lighthouse best practices | 100 | 100, 100, 100 | Pass |
| Lighthouse SEO | 100 | 100, 100, 100 | Pass |
| Lighthouse performance (median of 3; gate: no worse than the same-machine baseline) | 62 (62, 64, 62) | **79** (72, 79, 91) | Pass |
| Total JS (max +10% = 1,291,752 B) | 1,174,320 B | 1,173,540 B (−0.07%) | Pass |
| Entry JS chunk | 330,530 B (100,969 gzip) | 330,215 B (100,677 gzip) | Pass |
| `index.html` with inline CSS | 65,535 B | 61,073 B | Pass |
| 30 off-script inputs, each in a fresh chat | 30 answered, 29 distinct, 0 leaks | 30 answered, 29 distinct, 0 leaks | Pass |
| Offline after the first visit (`offline.spec.ts`) | pass | pass | Pass |
| Mic denied falls back to typing (`flow.spec.ts`, 2 tests) | pass | pass | Pass |
| `tel:1930` links (audit count; e2e checks `href`) | home 3, result 4 | home 3, result 4 | Pass |
| Copy buttons (`flow.spec.ts`) | pass | pass | Pass |
| Acknowledgement number persists after reload (`flow.spec.ts`) | pass | pass | Pass |
| All 11 languages at 320px: page overflow / clipped elements (home, chat reply, complaint question, result, and `/how-it-works` after) | 0 / 0 on 44 screens | **0 / 0 on 55 screens** | Pass |
| Controls under 44×44 px (home, result, `/how-it-works`) | 0, 0 | 0, 0, 0 | Pass |
| Console errors and page errors during the audit | 0 | 0 | Pass |

**Every metric passes.** No commit had to be reverted. Two regressions came up during the work and were fixed:

- **Desktop header crowding.** After the root font moved to 16px, `max-w-6xl` shrank, and later a sixth nav link was added. At 1366px the desktop links moved into the menu, so one e2e test failed. The fix sets containers to `max-w-[1280px]` and drops the header tagline.
- **Coverage drop.** Adding `/how-it-works` to `src/lib/route.ts`, a file with no unit tests, dropped coverage to 96.65%. The fix adds `src/tests/route.test.ts`.

## Notes

- **Lighthouse performance.** Performance swings with this laptop's background load: total blocking time ranged from 170 ms to 930 ms across the runs. The live site measured 93–97 on 12 Dec on a quiet machine. PageSpeed Insights was not available today because its daily quota was used up. So the gate is the same-machine comparison, which the owner chose.
- **Off-script audit.** The one repeated reply in the 30 inputs is the greeting: `hi` and `namaste` each start a fresh conversation, so both get the same welcome. That was true before and after.
- **E2E test changes.** Two tests changed because they encoded the old single-page home, which the owner asked to change:
  - "every section on both" now checks the home page and `/how-it-works` separately.
  - The language-wall test now runs on `/how-it-works`.
- **E2E test added.** `pages.spec.ts` gained `/how-it-works`.
- **Design.** The design went through two passes on 13 Dec, at the owner's request:
  1. Minimal slate + blue: one type scale, an 8px grid, no gradients.
  2. Soft modern: indigo + teal on lavender-grey, Plus Jakarta Sans headings, 24px cards, soft shadows, a faint hero wash.

  Red is used only for Call 1930 and errors.

## Screenshots

[`after-shots/`](after-shots/) holds the same set as [`baseline-shots/`](baseline-shots/):
- home at 390px (light and dark) and 1280px
- listening, with and without a live transcript
- complaint question
- result screen
- Telugu, Hindi and Kannada home and result screens at 320px and 390px

## How to re-run

```bash
npm run typecheck && npm run lint && npm run coverage
npm run build && npx playwright test --workers=2
node scripts/tools/bundle-size.mjs
PORT=8099 node dist-server/index.js &
npx lighthouse@12 http://localhost:8099/ --form-factor=mobile --screenEmulation.mobile   # three times, take the median
node scripts/tools/regression-audit.mjs http://localhost:8099 docs/regression/after-shots
```
