# Regression baseline before the minimal UI polish

Recorded on 13 Dec 2026 at git tag `baseline-pre-polish` (commit `61368d7`, branch `version-1.1`).
Machine: the Windows 11 development laptop (about 7 GB RAM, Node 24). During the Lighthouse runs, CPU load was about 48% and free RAM about 700 MB. Playwright Chromium was used.

## Commands and results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | clean (0 errors) |
| Lint | `npm run lint` | clean (0 problems) |
| Unit tests | `npm test` | **696 passed**, 25 files |
| Coverage (`src/lib`) | `npm run coverage` | lines **96.69%** (4796/4960), statements 96.69%, branches 93.03%, functions 91.28% |
| E2E | `npm run build && npx playwright test --workers=2` | **133 passed** (3.4 min) |
| Production build | `npm run build` | ok |

## Bundle size (`node scripts/tools/bundle-size.mjs`)

| Item | Raw | Gzip |
|---|---|---|
| All JS chunks (`dist/assets/*.js`) | 1,174,320 B | 313,823 B |
| Entry chunk `index-*.js` (loaded on first paint) | 330,530 B | 100,969 B |
| `index.html` (includes the inlined CSS) | 65,535 B | 13,928 B |
| Inlined CSS | 58,425 B | n/a |

## Lighthouse, mobile (`npx lighthouse@12 http://localhost:8099/ --form-factor=mobile`)

The production server ran locally (`node dist-server/index.js`, no API keys).

| Run | Performance | Accessibility | Best practices | SEO | TBT | LCP |
|---|---|---|---|---|---|---|
| 1 | 62 | 100 | 100 | 100 | 2,430 ms | 3.2 s |
| 2 | 64 | n/a | n/a | n/a | 1,900 ms | 3.1 s |
| 3 | 62 | n/a | n/a | n/a | 2,920 ms | 3.1 s |
| **Median** | **62** | **100** | **100** | **100** | 2,430 ms | 3.1 s |

The performance score is limited by this laptop. Total blocking time is measured under Lighthouse's 4x CPU slowdown on a machine that was already about half loaded. On a quiet machine, the live site scored 93–97 on 12 Dec, as recorded in `docs/EVAL_QA.md`. PageSpeed Insights (remote) could not be used today because its daily quota was used up. So "after" is compared with this same-machine median, under the same conditions.

## Regression audit (`node scripts/tools/regression-audit.mjs http://localhost:8099 docs/regression/baseline-shots`)

| Check | Result |
|---|---|
| Horizontal overflow at 320px: home, assistant reply, complaint question, result; all 11 languages | 0 px page overflow, 0 clipped elements on all 44 screens |
| Controls smaller than 44×44 px (home, result at 390px) | 0 and 0 |
| `tel:1930` links | 3 on home, 4 on the result screen |
| Off-script inputs (30: English, Hindi, Telugu, Kannada, typos, nonsense, greetings, emotional, mixed problems, OTP and card numbers), each in a fresh chat | 30/30 answered, 29 distinct, 0 OTP or card leaks |
| Console errors and page errors during the whole audit | 0 |

The one repeated reply is the greeting: `hi` and `namaste` each open a fresh conversation, so both get the same welcome. Within one conversation, replies never repeat (unit-tested).

These behaviours are covered by named e2e tests, all passing:
- Offline after the first visit: `offline.spec.ts`, "installable, and works fully offline after the first visit".
- Mic-denied fallback: `flow.spec.ts`, "mic permission denied falls back to typing with a kind message" and "after a mic denial the mic stays available to try again".
- Copy buttons: `flow.spec.ts`, "copy buttons put the complaint, script and letter on the clipboard".
- Acknowledgement persistence: `flow.spec.ts`, "acknowledgement number and checklist persist after reload".
- `tel:1930`: `flow.spec.ts`, "home loads with no API key…" (checks `home-call-1930`), plus the result-screen tests (checks `call-1930`).

## Screenshots (`docs/regression/baseline-shots/`)

| Screen | Files |
|---|---|
| Home | `home-390-en.png`, `home-390-en-dark.png`, `home-1280-en.png` |
| Listening | `listening-390-en.png`, `listening-heard-390-hi.png` (live transcript showing) |
| Complaint question | `complaint-question-390-hi.png` |
| Result | `result-390-hi.png`, `result-full-390-hi.png` |
| Telugu / Hindi / Kannada at 320px and 390px | `home-{320,390}-{te,hi,kn}.png`, `result-{320,390}-{te,hi,kn}.png` |
