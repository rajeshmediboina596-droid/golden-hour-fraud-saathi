# Technical summary (plain English)

Everything here was checked against the code in this repository on 13 Dec 2026. Where something is *not* done, it says so.

## 1. What the product is

Saathi is a web app. A person who has been cheated online speaks or types what happened. Saathi (a) tells them what to do next, and (b) if money was lost, prepares the details needed for the 1930 helpline call and the cybercrime.gov.in form. It **never files anything itself**. The code has no feature that submits to the portal or places a call.

## 2. Exact stack and versions

Versions are the ones installed in `node_modules` and pinned by `package-lock.json`.

| Part | What | Version |
|---|---|---|
| Language | TypeScript | 5.9.3 |
| UI | React API, run by **Preact** through an alias (`preact/compat`, set in `vite.config.ts`) so the bundle is small | react 18.3.1 (types and API), preact 11.2.0 |
| Styling | Tailwind CSS (+ PostCSS, Autoprefixer) | 3.4.19 |
| Build | Vite | 6.4.6 |
| Server | Node.js + Express (+ `compression`) | Express 4.22.3, compression 1.8.2 |
| Node | Docker image `node:22-alpine`; developed on Node 24.15; `package.json` requires `>=20` | |
| Optional LLM SDK | `@anthropic-ai/sdk` (used only if `ANTHROPIC_API_KEY` is set and no Sarvam key) | 1.14.0 |
| Unit tests | Vitest (+ coverage-v8) | 2.1.9 |
| Browser tests | Playwright (Chromium, Pixel 7 emulation) | 1.65.1 |
| Lint | ESLint 9 + typescript-eslint | 9.39.5 |
| Fonts | Self-hosted via `@fontsource`: Manrope, Inter, Anek (per script), Baloo 2 / Tammudu 2 / Tamma 2 | |
| Packaging | Docker multi-stage build, `docker-compose.yml`; Render blueprint `render.yaml`; Vercel (`vercel.json` + `api/index.js`) | |

There is **no database**, no user accounts and no analytics code. The only front-end storage is `localStorage`.

## 3. Folder map

```
README.md  CLAUDE.md  LICENSE            overview, engineering brief, MIT license
Dockerfile  docker-compose.yml           one-command run on port 8080
render.yaml  vercel.json  api/index.js   deploy configs; Vercel runs the Express app as one serverless function
index.html  vite.config.ts  tailwind.config.js  tsconfig*.json  eslint.config.js  playwright.config.ts  vitest.config.ts

src/
  App.tsx  main.tsx  index.css  fonts.css
  components/        screens and widgets (mic button, chat bubbles, result screen, complaint card, call coach,
                     call companion, send kit, language picker, confirm dialog, privacy note, ...)
    site/            the website parts: header, hero, sections, content pages, footer, video
  lib/
    assist/          the offline assistant (ranking, reply writing, greetings/FAQ, memory of the last question, AI stream client)
    extract/         the complaint parser (amount, UTR, UPI ID, phone, bank, time, fraud type, SMS, masking of OTP/card)
    generate/        complaint text (portal order), 1930 call script, bank letter
    flow.ts          the question-by-question complaint state machine
    companion.ts     "what is the officer asking for?" detection
    ncrp.ts          cybercrime.gov.in fields in portal order, mailto link for the bank letter
    speech.ts        voice in and out (browser and Sarvam), restart-on-pause logic
    translate.ts  ai.ts  i18n.ts  route.ts  storage.ts  golden.ts  coach.ts  samples.ts ...
  data/playbooks/    the 55 playbooks, shared steps, shared questions
  locales/           ta, ml, mr, bn, gu, pa, or (generated files, loaded only when chosen)
  tests/             unit tests and fixtures
server/              index.ts (API routes), sarvam.ts (Sarvam client and key status), assist.ts (prompt + streaming), tests
api/index.js         Vercel entry
e2e/                 Playwright specs
public/              icons, manifest, service worker (sw.js), link-preview image, how-to video
docs/                pitch/  demo/  video/  screenshots/  definition-of-done.md  TECH_SUMMARY.md  EVAL_QA.md
scripts/             i18n/ (translations)  docs/ (PDF builders)  media/ (screenshots, video, icons)  tools/ (key check)
```

About 13,500 lines of app and server code, ~4,800 lines of translations and playbook data, ~5,600 lines of tests; 53 commits.

## 4. Which AI and voice providers are used, and where

| Provider | What for | Where in the code | When it runs |
|---|---|---|---|
| **Browser Web Speech API** (`SpeechRecognition`, `speechSynthesis`) | Speech to text and read-aloud | `src/lib/speech.ts` | Always the default. Needs Chrome or Edge; recognition needs internet (the browser sends audio to its own speech service). |
| **Sarvam AI `saaras:v4`** | Speech to text (audio sent to our server, which forwards it) | `server/sarvam.ts`, route `POST /api/stt`; client `listenServer()` in `speech.ts` records in 25-second pieces | Only if the server has `SARVAM_API_KEY`, the key works, and the user keeps "AI assist" on |
| **Sarvam AI `bulbul:v3`** | Natural voice replies (mp3) | `POST /api/tts`; `speak()` in `speech.ts` | Same condition; if it fails the browser voice takes over |
| **Sarvam AI `mayura:v1`** | Translation: user's words to English in the complaint; complaint and bank letter into the user's language | `POST /api/translate`; `src/lib/translate.ts` | Same condition |
| **Sarvam AI `sarvam-105b-conversations`** | Chat replies in the assistant (streamed) and filling gaps in complaint extraction | `server/assist.ts` (`POST /api/assist`, server-sent events), `POST /api/chat`, `POST /api/extract` | Same condition |
| **Anthropic Claude** (default model id `claude-opus-5-5`, overridable) | Same chat / extract jobs, as an alternative | `server/index.ts` | Only if there is **no** working Sarvam key and `ANTHROPIC_API_KEY` is set |

Key facts:
- Keys are read from environment variables on the server only. The browser never gets them. `.env` is git-ignored.
- Before any text goes to an AI service, OTP-like and card-like numbers are masked on the phone and again on the server (`maskSensitive` in the client; `scrub()` in `server/index.ts`).
- The AI system prompt (`server/assist.ts`) forbids claiming to file or freeze anything and allows only these phone numbers: 1930, 112, 1098, 181, 14416, 1915. AI replies are shown labelled as AI-written.
- `GET /api/health` reports `sarvamStatus`: `ok`, `no-key`, `no-credits` (HTTP 402 from Sarvam) or `bad-key` (401/403). A 402/401/403 is remembered for 5 minutes so the app does not keep calling a dead key.
- Request limits: JSON bodies 16 KB, audio uploads 3 MB.

## 5. How the offline fallback works

Offline has two meanings here; both are handled.

**A. No AI key, or AI fails (the server may be online).**
1. The assistant is the on-device engine in `src/lib/assist/`. It reads the person's message, ranks the 55 playbooks with BM25 (a standard keyword-scoring method) over keywords in several languages and romanised spellings, tolerates typos and word endings, and writes a reply from shared step and question libraries. It quotes the person's own details back and does not repeat a reply, step or question.
2. In AI mode the same engine still runs first (it also decides which problem it is). The AI stream is only used if it starts within 12 seconds and does not stall for 20 seconds. On any error, timeout or a missing `done` signal, the offline reply is shown instead.
3. The complaint parser (`src/lib/extract/`) is rule-based and never needs the network. The AI can only fill fields the parser left empty.
4. With no key nothing about AI is shown in the interface.

**B. No internet at all, after the first visit.**
- `public/sw.js` (service worker, cache `saathi-v3`) precaches the page shell and every JavaScript chunk, including the lazy ones (list in `precache.json`). Pages are network-first with a cached fallback; `/assets/*` are cache-first; `/api/*` is never cached.
- Typing, the assistant, the complaint builder, the call script and the bank letter then all work on the phone.
- Voice does **not** work offline: Chrome's recognition needs internet. The mic button says so and the text box is offered.
- If the mic is blocked or unsupported (for example Firefox), a kind message appears and typing takes over. The flow is identical.

## 6. The 55 playbooks (fraud and safety problems)

`src/data/playbooks/index.ts`. 36 are marked as "money lost or at risk", which makes the assistant offer to prepare the complaint. One is marked as danger (always leads with 112). The assistant also has a separate danger and self-harm check on the person's words.

**Money and payments:** Money taken through UPI · OTP or PIN shared with a stranger · Fake bank / KYC call · UPI collect / "request money" scam · QR code scam · Screen-sharing / remote-access app installed · Investment / trading scam · Online task / "like and earn" scam · Fake customer-care number · Lottery / prize / gift scam · Online shopping: paid but nothing came · OLX / marketplace buyer-seller scam · Debit / credit card misused · ATM fraud / card swapped at ATM · SIM swap / SIM suddenly stopped working · Aadhaar (AePS) withdrawal I did not do · "Sent you money by mistake, return it" scam · Net banking or bank app taken over · My bank account was frozen / put on hold · Someone wants to use my bank account / SIM · Crypto / bitcoin scam · Asked to pay with gift cards / vouchers

**Scams by pretext:** Fake job offer · Fake loan offer asking for a fee · "Electricity will be cut tonight" scam · Fake police / CBI / "digital arrest" call · "Relative in trouble" call or voice clone · Romance / matrimonial / friendship scam · Rent / property advance scam · Fake insurance / policy bonus call · Fake income-tax / GST refund message · Fake hotel / travel / temple booking · Online betting / gaming app trap · Fake traffic challan / RTO message · Fake donation / charity / medical appeal · Fake courier / delivery fee message

**Accounts, phone and identity:** Email account hacked · WhatsApp account hacked · Instagram / Facebook account hacked · Fake profile in my name asking for money · Phone lost or stolen · Phone acting strange / may be hacked · Clicked a suspicious link · Installed an app from a link (.apk) · My Aadhaar / PAN / SIM used without permission · Repeated fraud calls / SMS

**Threats and safety:** Loan-app harassment · Sextortion / blackmail with a video · Threats or blackmail · Deepfake or morphed photo / video · Online harassment or stalking · A child contacted or threatened online

**Catch-alls:** Someone asked for my OTP / PIN (not shared) · Is this message / call real? · "I don't know what happened"

Besides the playbooks, `src/lib/assist/talk.ts` answers greetings, thanks, and common questions directly (what is a UTR, will I get my money back, what is 1930 / how to call it, will you file my complaint, who are you, bank customer-care number, police station, what is cybercrime.gov.in, is it safe to share an OTP) in all 11 languages.

## 7. Supported languages and verified / beta flag

"Verified" here means **the text was written by the team** (not machine-translated). It does **not** mean a native-speaker audit has been done for any language. The seven Beta languages are tagged "Beta" in the language picker, the language wall and the demo samples.

| Language | Interface, advice, call script | Flag | Voice input locale | Notes |
|---|---|---|---|---|
| English | hand-written | **Verified** | en-IN | |
| Hindi | hand-written | **Verified** | hi-IN | |
| Telugu | hand-written | **Verified** | te-IN | |
| Kannada | hand-written | **Verified** | kn-IN | |
| Tamil | machine-translated (Sarvam `mayura:v1`), auto-checked, partly hand-corrected | **Beta** | ta-IN | |
| Malayalam | same | **Beta** | ml-IN | |
| Marathi | AI-assisted draft | **Beta** | mr-IN | |
| Bengali | AI-assisted draft | **Beta** | bn-IN | |
| Gujarati | AI-assisted draft | **Beta** | gu-IN | |
| Punjabi | AI-assisted draft | **Beta** | pa-IN | |
| Odia | AI-assisted draft | **Beta** | or-IN (Sarvam uses `od-IN`) | |

- Translations are checked automatically for placeholders, numbers and URLs (`scripts/i18n/translate.mjs`). Anything missing falls back to English.
- Complaint extraction (banks, amounts in words, night / yesterday / clock words) has tests in all 11 languages.
- Whether replies are *spoken* depends on the voices installed on the device (or Sarvam when a key works). If the device has voices but none for the language, Saathi stays silent and shows text instead of reading it in an English voice. On the development laptop only English voices were present, so spoken Indian-language replies were **not** heard end to end there.
- Real-microphone accuracy in each language has **not** been measured. Tests use a fake recognizer. In real Chrome and Edge the recogniser starts for all 11 locales, which shows the locale is accepted, not how accurate it is.
- The five website content pages (`/problem`, `/why-voice`, `/who-its-for`, `/demo`, `/demo-video`) are in English.

## 8. Number of tests (counted 13 Dec 2026)

| Suite | Count | Command |
|---|---|---|
| Unit and server tests (Vitest) | **694** passing, 96.7% line coverage | `npm test`, `npm run coverage` |
| End-to-end (Playwright, Chromium, Pixel 7) | **133** passing | `npm run e2e` |
| Typecheck and lint | clean (0 errors) | `npm run typecheck && npm run lint` |

What the unit tests cover: assistant fixtures (119+ utterances with typos, multi-problem, unknown), complaint fixtures (55 spoken stories, 12 bank-SMS formats), extraction in all 11 languages, the complaint, script and letter generators, the state machine, masking of OTP/card numbers in every output, the call companion (question detection, OTP refusal), the portal field layout, speech listening and fallback logic, Sarvam clients with mocked HTTP, the key-status logic, and a seeded stress test of 300+ random mixed-language conversations (no crash, no repeated reply, no OTP/card number in any output). The e2e tests cover every language on a 320 px phone at large text, voice flow with a fake recognizer, typing, mic denied, offline after the first visit, copy buttons, `tel:1930`, acknowledgement number persistence, the call companion and the send kit.

Also measured on the live site (12 Dec): a 30-input off-script audit and Lighthouse mobile (accessibility 100, best practices 100, SEO 100, performance 93–97).

## 9. Known limitations

- Saathi cannot freeze money, file a complaint, or place the 1930 call. It prepares information.
- The offline assistant is keyword retrieval over written playbooks, not a language model. Unusual phrasing may get triage questions. Known misses: "what should I do" followed by "money" stays in general mode; a landline typed with no space or hyphen ("08045678901") is read as a mobile with a 0 prefix. Fixed 13 Dec: "someone hacked my account" now asks which account; a landline with a metro STD code and a separator ("080 4567 8901") stays a landline; a sextortion demand amount no longer triggers the complaint offer unless the person says they paid.
- The call companion needs the mic. On most phones the browser cannot use the mic during a call on the same phone, so it is best on a second device next to the speaker; otherwise the officer's question is chosen by tapping.
- Voice input needs Chrome or Edge and internet (or a working Sarvam key). Firefox and some iOS browsers fall back to typing.
- Seven languages are machine-translated and have not been reviewed by native speakers. Their parsing and keyword coverage is lighter than for the four hand-written languages.
- Sarvam AI mode needs a key **and credits**. At the last check the project key returned HTTP 402 (no credits) and the live Vercel project had no key set, so the live site runs in offline mode.
- Docker was run end to end on a clean clone of `version-1.1` on 13 Dec (no `.env`): `/`, `/api/health` and `/api/extract` behave as documented.
- AI replies can be wrong. They are labelled, restricted to six official numbers by the prompt, and masked; the offline guidance remains available.
- Bank and operator helpline numbers are deliberately not stored; users are told to use the number on their card or in the official app.
- Rate limits (`server/ratelimit.ts`, in memory, no personal data): per client address 60 requests a minute on `/api/*` (not `/api/health`), and a daily cap on the AI routes (150 per address, 5000 in total). Over the limit the server answers HTTP 429 with `Retry-After`, and the app falls back to the offline engine. Set `RATE_LIMIT_PER_MINUTE`, `AI_DAILY_CAP_PER_IP`, `AI_DAILY_CAP_GLOBAL` (0 turns a limit off) and `TRUST_PROXY` (set automatically to one hop on Vercel and Render). Clients are keyed by address (IPv6 by its /64 network, IPv4-mapped IPv6 as IPv4) and routes are matched without case or trailing slash, as Express does. On Vercel each serverless instance counts on its own, so the limit is best effort there; a shared store such as Redis would be needed for a hard limit. No load test has been done.
