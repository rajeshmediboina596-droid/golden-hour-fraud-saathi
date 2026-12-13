# Definition of Done: verification report

Verified on 27 Nov 2026 (Windows 11, Node 24, Docker 29.6, Playwright Chromium) and re-verified on 29 Nov 2026 after the open-ended assistant, the Sarvam layer, the UI/UX pass and the charcoal + rust redesign (Docker Desktop was not running on 29 Nov; see row 1). Tests, typecheck and lint re-run on 30 Nov after the website pages, the 11 languages, the narrated how-to video and the "Saathi" name fix. **Re-verified on 12 Dec 2026** (tests, typecheck, lint, e2e, live-site audit and live Lighthouse) after the call companion, the send kit, the Vercel API, the honest AI badge, the mic fix and the off-script test pass across all 11 languages. Docker was not re-run on 12 Dec (row 1 keeps its 29 Nov evidence).

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | `docker compose up --build` on a clean clone with no env vars | ✅ 13 Dec (first run 29 Nov) | Fresh `git clone` of `version-1.1` (13 Dec; earlier run: commit `99ca562`) (no `.env`, no `node_modules`) → `docker compose up --build -d` → container started; `GET /` 200 with the app title; `/api/health` → `ok:true, message:"AI key not set", sarvam:"Sarvam key not set"`; `POST /api/extract` → `{"aiAvailable":false,"message":"AI key not set"}` |
| 2 | Main screen loads with no keys; no AI notices shown; `/api` says "key not set" | ✅ | `GET /api/health` → `aiAvailable:false, ttsAvailable:false, translateAvailable:false, message:"AI key not set", sarvam:"Sarvam key not set"`; `/api/assist` and `/api/extract` → "AI key not set"; `/api/stt`, `/api/tts`, `/api/translate` → "Sarvam key not set"; badge "Offline mode · AI key not set" (e2e) |
| 3 | Voice flow in Chrome (hi-IN, te-IN, kn-IN, en-IN); typing everywhere | ✅ automated / ⚠️ real mic is manual | e2e drives the real recognition pipeline with a fake `SpeechRecognition` and asserts locale `hi-IN`; typing, mic-denied and no-mic browser paths are tested. A live microphone must be checked by hand in Chrome (see the manual smoke list) |
| 4 | "Try a sample" finishes in ~30 s in all 3 Indian languages | ✅ | e2e: hi / te / kn samples reach the result screen; at normal speed the Hindi sample takes about 16 s |
| 5 | Extraction tests: 40+ utterances, 10+ SMS, coverage | ✅ | 55 utterances + 12 SMS formats with exact-field assertions, plus 119 assistant utterances in 4 languages and strict single-problem checks; 700 tests pass (13 Dec; 97.3% lines in `src/lib`) including complaint extraction in all 11 languages and an off-script stress test of 300+ random conversations; `speech.ts` and `clipboard.ts` are browser wrappers, covered by e2e and excluded from unit coverage |
| 6 | Playwright e2e passes | ✅ | 133/133 passing on 12 Dec (12 phone tests: every language on an emulated 320 px phone at 130% text, no page wider than the screen; the page never pans sideways): assistant with 6 different problems + an unknown one, AI streaming and fallback (mocked), complaint hand-off, themes, the full complaint completed offline after the first visit, the golden-hour timer, send to family, the call coach, the call companion and the send kit |
| 7 | No OTP / PIN / card numbers in any output | ✅ | `generate.test.ts` feeds six inputs with OTPs, PINs, CVV and card numbers and checks the chat text, complaint, all four scripts, the letter and the stored fields; e2e checks the chat bubble masks `482913` |
| 8 | No fake filing; official-channel notice on the result screen | ✅ | No submit-to-portal code exists; `official-note` is asserted visible in e2e |
| 9 | No personal data leaves the device; privacy note | ✅ | localStorage only; server stores nothing; AI mode is opt-in and sends masked text; privacy note with delete button on home |
| 10 | Responsive 320 → desktop; AA contrast; Lighthouse | ✅ | e2e: no horizontal overflow at 320 / 360 / 768 / 1280 px, and every one of the 11 languages at 360 px with 1.5x text. Lighthouse mobile on the **live site**, 12 Dec (3 runs, default simulated slow 4G + 4x CPU): Accessibility 100, Best practices 100, SEO 100; Performance 97, 95, 93 (median 95; LCP 0.9–2.8 s, total blocking time 100–200 ms, CLS 0). On 30 Nov (5 runs, local): Performance median 90. How: below-the-fold sections render in small idle steps (or at once on the first scroll / tap / key), the hero shows the current language chip first and the other ten at the first idle moment, the offline engine loads on first interaction instead of a timer, the Latin fonts and the chosen language's script fonts are preloaded, and language names use system fonts. |
| 11 | 300+ lines of original code; commit history; README | ✅ | ~12,600 lines of app and server code, ~4,800 lines of translations and playbook data, ~5,600 lines of tests; 50 commits; README with setup, architecture, screenshots and limitations. public at github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi (GitHub API reports `visibility: public`) |
| 12 | `docs/pitch/pitch-deck.md` and demo script | ✅ | `docs/pitch/pitch-deck.md`, text-based `docs/pitch/pitch-deck.pdf` (10 slides incl. competition and moat, `npm run deck:pdf`), `docs/pitch/project-document.pdf`, `docs/demo/demo-script.md`, narrated how-to video (2 min 41 s, male voice-over, captions; `docs/video/README.md`) on `/demo-video` |
| 13 | Optional live link | ✅ | https://golden-hour-fraud-saathi.vercel.app: static build plus the Express app as a serverless function (`api/index.js`), so `/api/health` answers. Until `SARVAM_API_KEY` is added in the Vercel settings it runs in offline mode and the badge says so. `render.yaml` and the Dockerfile are ready for a full Node deploy |
| 14 | Languages honest about their quality | ✅ | Hindi, Telugu, Kannada, English are hand-written; the other seven are machine-translated and tagged **Beta** in the language chips, the language wall and the demo samples (12 Dec) |
| 15 | Off-script robustness (mentor audit) | ✅ 12 Dec | 30 off-script inputs (English, Hindi, Telugu, Kannada, typos, nonsense, greetings, emotional, mixed problems, OTP and card numbers) run on the live site: 30/30 distinct replies, OTP and card masked, right language; 8 misreads found and fixed, re-checked live. Mic denied → typing, offline fallback, call / copy / portal buttons and ack persistence verified on the live site |

## Commands

```bash
npm run typecheck   # 0 errors
npm run lint        # clean
npm run coverage    # 694 passed, 96.7% lines
npm run e2e         # build + 133 passed (use --workers=2 on a machine with little free memory)
docker compose up --build
curl localhost:8080/api/health
```

## Known limits

- Voice needs Chrome or Edge with an internet connection (the browser's speech service) unless a Sarvam key is set; typing works everywhere, offline.
- Indian-language voice replies depend on the voices installed on the device; with none installed Saathi stays silent and shows text.
- Sarvam AI mode needs credits; with none, `/api/health` reports it and the offline engine answers.
- A landline typed with no space or hyphen ("08045678901") is read as a mobile with a 0 prefix.

## Manual smoke checklist (to do on a real phone before recording)

| Check | How |
|---|---|
| Real microphone in hi / te / kn / en | Chrome on Android: pick each language, tap the mic, speak the sample sentence |
| Read-aloud voices | "Read it to me" on the call script in each language (Telugu and Kannada voices depend on the device without a Sarvam key) |
| Sarvam AI mode | With `SARVAM_API_KEY` in `.env`: the "AI assist" switch appears, a reply streams in and is spoken with the Sarvam voice, "Show in my language" appears on the result screen |
| Dark theme | Switch the phone to dark mode, or pick Dark on the home screen |
| Call button | Tap **Call 1930**; the dialer should open with 1930 |
| Copy | Paste the copied complaint into WhatsApp or Notes |

All four UI languages, the sample button, the result screen, copy, the `tel:` link and the 360 / 768 / 1280 px layouts are covered by the automated suite. Only real audio input and output need a human.
