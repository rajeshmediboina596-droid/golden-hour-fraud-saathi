# Golden-Hour Fraud Saathi

> Voice-first assistant that turns a panicked spoken account of UPI / fake-bank-call fraud into a complete, ready-to-use complaint in under a minute, so the 1930 call succeeds and the money can be frozen.

Hackathon: Wispr Flow x Scaler, "Build for Bharat", Round 2 (build a working voice-first prototype).
Theme: Public infrastructure and civic services.
Deadline: **30 Nov 2026, 11:59 PM**. One submission only. Finale (live judging): **13 Dec 2026**.
Live: https://golden-hour-fraud-saathi.vercel.app · Source: https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi

---

## Current state (12 Dec 2026): read this first

The product described below is built, deployed and tested. When you change it, keep these true:

- **Verify before saying done:** `npm run typecheck && npm run lint`, `npm test` (700 unit), `npm run e2e` (140, build first; use `--workers=2` or `1`, the dev laptop has ~7 GB RAM). Docker: `docker compose up --build`.
- **Beyond section 6:** the result screen (and the top of every screen) also has **Ask Saathi** (`src/lib/companion.ts`, `CallCompanion.tsx`: a voice Q&A, not a call: answers "What is my UTR?" from the complaint, remembers new details said aloud, answers anything else with the offline assistant, always aloud, then listens again; refuses OTP/PIN requests; the practice-call demo was removed 13 Dec at the owner's request) and a **One-tap send kit** (`src/lib/ncrp.ts`, `SendKit.tsx`: cybercrime.gov.in fields in portal order, bank letter as `mailto:`, WhatsApp to family). Saathi still **never files** anything; calling or filing on the user's behalf was rejected on purpose (1930 must hear the account holder; the portal needs the victim's OTP and captcha).
- **Languages:** en/hi/te/kn hand-written; ta/ml/mr/bn/gu/pa/or are machine-translated and tagged **Beta** in the UI. Never hand-edit `src/locales/*`: put manual strings in `scripts/i18n/manual/<lang>.json` (keys prefixed `ui.`) or `scripts/i18n/overrides.json`, then run `npx tsx scripts/i18n/build-corpus.ts` and `node scripts/i18n/translate.mjs --offline` (see `scripts/i18n/README.md`).
- **AI badge:** `/api/health` reports `sarvamStatus` (`ok`, `no-key`, `no-credits`, `bad-key`); the UI shows no badge or "key not set" notices (removed 12 Dec); only a working key adds an "AI assist" switch. On Vercel the Express app runs as a serverless function (`api/index.js`, `vercel.json`); `SARVAM_API_KEY` must be set in the Vercel project settings for AI mode there.
- **Layout:** `docs/` = `pitch/` (deck, project document, HTML sources), `demo/`, `video/`, `screenshots/`, `definition-of-done.md`; `scripts/` = `i18n/`, `docs/`, `media/`, `tools/` (index in `scripts/README.md`).
- **Never commit** `.env`, `scalar .pdf` (finale email with personal data; listed in `.git/info/exclude`) or generated video frames. Never print a key. Push to `main` after every finished update (the owner asked for this).
- **Voice reality:** Web Speech needs Chrome or Edge and an internet connection; Indian-language voices are device-dependent. Typing works everywhere, offline.

---

## 0. How to use this file (instructions for Claude Code)

You are the lead engineer. Read this whole file, then:

1. Propose a short plan (file tree + milestones), then build it end to end.
2. Write real code yourself (well over 300 lines of original code). No template with small edits.
3. After every milestone: run the app, run the tests, fix failures. Never say "done" without having run it.
4. Final gate is the **Definition of Done** (section 12). Run every check in it and report results.
5. Prefer simple, dependable choices over clever ones. The app must work 100% with **no API keys**.

---

## 1. Problem

When someone is cheated by a UPI scam or a fake "bank call", the stolen money can usually be frozen only if the victim reports **within minutes**, through the **1930 helpline** or **cybercrime.gov.in**, with exact transaction details.

In panic, victims (often elderly, often not comfortable with English) cannot:
- find the **UTR / transaction reference number**
- remember the fraudster's **UPI ID or phone number**
- recall the **time**, bank, and amount in order
- fill an English web form

Every lost minute lowers the chance of recovery.

### Evidence (from our research; verify before citing in the deck)
- India's national cybercrime portal recorded **24,02,579 financial-fraud complaints in 2025**, with **₹22,495 crore** reported lost (MHA reply in Rajya Sabha, Feb 2026). That is about **6,600 complaints a day**.
- By 30 June 2026 the 1930 system had saved **₹11,158 crore across 32.80 lakh complaints**. Fast reporting works.
- Victims skew elderly and less digitally skilled.

## 2. Solution

A voice-first web app. The victim **speaks** in their own language. The app:

1. Listens to a free-form account (Hindi, Telugu, Kannada, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English; mixed speech like Hinglish).
2. Extracts structured fields: bank, amount, time, fraud type, fraudster phone / UPI ID, UTR.
3. Asks **only for missing fields, one short question at a time**, on screen and spoken aloud.
4. Accepts the pasted/spoken **debit SMS** and pulls out UTR + amount automatically.
5. Produces a **ready-to-file complaint**, a **script for the 1930 call** in the user's language, and a **bank block-request draft**.
6. Lets the user save the **acknowledgement number** locally and shows a follow-up checklist.

### Open-ended assistant (default screen)
The home screen is a free-form cyber-safety assistant, not only the complaint form. It answers any fraud or
online-safety message according to the person's actual situation (money gone, phone lost/stolen, hacked
WhatsApp/Instagram, sextortion, loan-app harassment, digital arrest, SIM swap, fake jobs, "I don't know what happened"...):
protect first, report second, one short question at a time, never the same reply twice, 112 for danger.
The structured complaint builder below is a **tool the assistant offers** when money is involved
("Want me to prepare your complaint?"). No AI badge or "key not set" text is shown in the UI (removed 12 Dec); a working key only adds an "AI assist" switch. The 112 button is not in the footer.

### Positioning (important)
This **complements** 1930 and NCRP, it does not replace them. The gap we fill is the **structuring step before filing**: "we prepare the complaint so the 1930 call succeeds the first time." Say this clearly in the UI and deck. **Never simulate filing on the portal.**

## 3. Users
- Primary: fraud victims in panic, especially elderly and non-English speakers.
- Secondary: family members helping a victim.
- Judges: must understand the full flow in 30 seconds (see Demo mode).

---

## 4. Hard requirements from the hackathon (do not violate)

| Rule | What it means for the build |
|---|---|
| Public GitHub repo | Clean repo, good README, no secrets committed |
| `docker-compose.yml` | `docker compose up` starts the app with ONE command |
| Starts with **no secret keys** | Main screen and full demo flow work with zero env vars. Sarvam / LLM features show "AI key not set" / "Sarvam key not set" and fall back |
| Own code, ~300+ lines | Real implementation in `src/` and `server/` |
| Main task done by **voice** | Mic is the primary input everywhere |
| Demo video <= 3 min | Provide a recording script (section 11) |
| Pitch deck PDF with text | Key points as real text, not images (section 10) |
| Live link optional | Make it deployable as a static+Node app (Render/Fly/Railway) |

---

## 5. Architecture (decided, keep it simple)

**Offline-first, key-free by default.**

- **Frontend:** Vite + React + TypeScript + Tailwind CSS. Mobile-first.
- **Voice in:** Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), locales for all 11 languages (`hi-IN` … `or-IN`; Sarvam uses `od-IN` for Odia). No key needed (works in Chrome/Edge/Android Chrome). With `SARVAM_API_KEY`: Sarvam `saaras:v4` via `POST /api/stt`.
- **Voice out:** `speechSynthesis` with matching locale voices; graceful fallback if a voice is missing. With `SARVAM_API_KEY`: Sarvam `bulbul:v3` via `POST /api/tts` (browser voice if it fails).
- **Multilingual layer: Sarvam AI** (all optional, through the Express server, key from env only, never logged or returned):
  speech-to-text (`saaras:v4`), text-to-speech (`bulbul:v3`), translation (`mayura:v1`: victim's own words to English
  in the complaint; complaint and bank letter into the user's language), and chat (`sarvam-105b-conversations`,
  streamed from `POST /api/assist`). Only used when the key is set **and** the user keeps AI assist on.
- **Open-ended assistant:** offline engine in `src/lib/assist/` (BM25 over 55 playbooks in `src/data/playbooks/`,
  multilingual + romanized keywords, typo/inflection matching, shared step/question library in 11 languages (4 inline, 7 in `src/locales/`),
  personalised replies quoting the user's details, no repeats, triage when nothing matches). AI mode streams the
  Sarvam reply with a cyber-safety system prompt (only official numbers 1930/112/1098/181/14416/1915 allowed);
  any failure falls back to the offline engine. The engine and the result screen are lazy chunks, precached by the service worker.
- **Extraction engine (core, deterministic):** a TypeScript rule-based parser in `src/lib/extract/` handling regex + keyword dictionaries for amounts, UTR, UPI IDs, phone numbers, banks, times, fraud type, in all four languages (including Devanagari/Telugu/Kannada script AND romanized forms like "kat gaye", "poyindi", "hogide"). Fully unit tested.
- **Optional AI enhancement:** tiny Express server (`server/`) exposing `POST /api/extract` and `POST /api/chat` for the complaint builder. Sarvam first, Claude if only `ANTHROPIC_API_KEY` is set; with no key, returns `{ "aiAvailable": false, "message": "AI key not set" }` and the UI silently uses the deterministic parser. The app must be 100% usable without it.
- **Storage:** `localStorage` only (acknowledgement number, language, saved complaint). No server-side personal data. No analytics.
- **Docker:** single container. Multi-stage build: build the Vite app, serve static files + `/api` from Express on port 8080. `docker-compose.yml` maps `8080:8080`.
- **Fallback input:** if the mic is blocked/unsupported (Firefox, iOS quirks), show a text box and a clear message. The full flow must still work by typing.

### File tree (as built)
```
README.md  CLAUDE.md  LICENSE  Dockerfile  docker-compose.yml  render.yaml  vercel.json  api/index.js
src/
  App.tsx  main.tsx  index.css  fonts.css
  components/        MicButton, LanguagePicker (+ Beta tag), TrustBanner, FieldChecklist, ChatBubble, AssistBubble,
                     ComposerDock, ResultScreen, ComplaintCard, CallScript, CallCoach, CallCompanion, SendKit,
                     BankLetter, AckTracker, GoldenTimer, ShareButton, ConfirmDialog, PrivacyNote, ...
    site/            the website: SiteHeader, Hero, Sections, Pages, SiteFooter, HowToVideo
  lib/
    assist/          offline assistant: index, bm25, details, text, talk (greetings, thanks, FAQ), state, ai (stream client)
    extract/         deterministic parser: index, normalize, mask, numbers, amount, utr, upi, phone, bank, time, fraudType, sms
    generate/        complaint (portal format), script (11 languages), bankLetter, format
    speech.ts  translate.ts  flow.ts  companion.ts  ncrp.ts  coach.ts  golden.ts  i18n.ts  route.ts  storage.ts  samples.ts ...
  data/playbooks/    55 playbooks (index, kwExtra), steps.ts, questions.ts
  locales/           ta ml mr bn gu pa or (generated, lazy-loaded)
  tests/             unit tests and fixtures (700 tests)
server/              index.ts (Express: static + /api/health, /api/assist, /api/stt, /api/tts, /api/translate, /api/chat,
                     /api/extract), sarvam.ts (client + status), assist.ts (prompt + stream), *.test.ts
e2e/                 Playwright specs: flow, assist, ai-chat, companion, features, offline, pages, phone, responsive
docs/                pitch/ demo/ video/ screenshots/ definition-of-done.md
scripts/             i18n/ docs/ media/ tools/
```

---

## 6. Core user flow (the one flow that must be flawless)

1. **Home:** big mic button, heading "Tell me what happened", language chips (Hindi / తెలుగు / ಕನ್ನಡ / English), persistent trust banner, "Try a sample" button.
2. User taps mic and speaks. Live transcript appears.
3. Parser extracts fields. **Checklist** updates live: Bank, Amount, Time, Fraud type, Fraudster contact/UPI, UTR.
4. Assistant asks **one question** for the next missing field (text bubble + spoken). User answers by voice or tap (e.g. bank chips).
5. Optional step: "Paste or speak your debit SMS" to auto-fill UTR and amount.
6. When enough data is collected (minimum: amount + approx time + bank; UTR and fraudster contact are "strongly recommended" but skippable with "I don't have it"), go to **Result screen**.
7. **Result screen:**
   - Structured complaint summary, each field editable.
   - Buttons: **Copy complaint**, **Read it to me**, **Call 1930** (`tel:1930`), **Open cybercrime.gov.in** (new tab).
   - **"Say this when they answer"** script in the user's language, with a full-screen **Call coach** (one line at a time, large text, read aloud with UTR / phone digit by digit; `src/components/CallCoach.tsx`, `src/lib/coach.ts`).
   - **Golden-hour timer** in the result header ("money taken about N min ago: call 1930 now"; `src/lib/golden.ts`); hidden for date-only SMS times and future guesses, never says "too late".
   - **Call companion** (`CallCompanion.tsx`, `src/lib/companion.ts`): full-screen, listens during the 1930 call and shows the value the officer asked for; warns instead of answering for OTP/PIN/password.
   - **Send kit** (`SendKit.tsx`, `src/lib/ncrp.ts`): portal fields in portal order with copy buttons, bank letter by email, package to family.
   - **Send to family**: share sheet, WhatsApp link fallback; script + complaint, scrubbed of OTP / card numbers (`ShareButton.tsx`).
   - **Bank block-request draft** (copy button).
   - **Acknowledgement tracker:** input for the ack number after the call, saved to localStorage, with a follow-up checklist (call bank, visit branch, check status, keep SMS screenshots).
   - Clear note: "Final reporting must be completed on 1930 or cybercrime.gov.in."
8. **Demo mode:** "Try a sample" runs the whole flow with the Hindi story:
   > "Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye."
   Plus a sample debit SMS so UTR gets extracted. Whole flow visible in ~30 seconds. Also include Telugu and Kannada samples.

### Conversation state machine (`flow.ts`)
States: `idle -> listening -> extracting -> asking(field) -> sms_optional -> review -> result`.
Required fields: `amount`, `time`, `bank`. Recommended: `utr`, `fraudsterId`, `fraudType`.
Ask order: amount, bank, time, fraudType, fraudsterId, utr (offer SMS paste).
Rules: never ask for something already extracted; max one question at a time; allow "skip"; allow user to correct ("no, it was 25,000").

### Safety rules in the product
- **Never ask for or accept** OTP, PIN, CVV, password. If the transcript or pasted SMS contains an OTP-like number or card number, **mask it** in the UI and exclude it from outputs. Show a small "We hid a sensitive number" note.
- Permanent banner: "Real reporting happens only on 1930 or cybercrime.gov.in. We never ask for your OTP, PIN, or password."
- Mention "If money was taken just now, call your bank's helpline to block the card/UPI too."

---

## 7. Extraction spec (the heart of the product, test heavily)

| Field | Examples to handle |
|---|---|
| Amount | `24,999`, `₹25000`, `Rs. 25,000`, `25 thousand`, `पच्चीस हज़ार`, `25 saavira`, `ఇరవై ఐదు వేలు`, `25 vela`, `ಇಪ್ಪತ್ತೈದು ಸಾವಿರ`, "twenty five thousand", "1.5 lakh", "ek lakh" |
| UTR | 12-digit numeric (UPI RRN), also alphanumeric 16-22 char refs; labelled forms "UTR", "Ref No", "RRN", "UPI Ref", "Txn ID". Never confuse with phone numbers or amounts |
| UPI ID | `name@bank` pattern (`@oksbi`, `@ybl`, `@paytm`, `@okaxis`, `@ibl`, ...) |
| Phone | 10-digit Indian mobile (starts 6-9), with optional +91 / 0; spoken digit sequences |
| Bank | SBI, HDFC, ICICI, Axis, PNB, BoB, Canara, Union, Kotak, IndusInd, Yes, IDBI, Bank of India, Indian Bank, Paytm Payments Bank, India Post Payments Bank, in all scripts + common mis-hearings ("S B I", "state bank") |
| Time | "just now", "abhi", "10 minutes ago", "aaj subah 10:30", "kal raat", "ఇప్పుడే", "ಈಗ ತಾನೇ", explicit `HH:MM`, dates `dd/mm`. Convert to an approximate human string and an ISO timestamp when possible |
| Fraud type | OTP shared, fake bank/KYC call, UPI collect-request, fake customer-care, QR scam, investment/task scam, remote-access app (AnyDesk/TeamViewer), phishing link, lottery/job |
| Debit SMS | parse bank, amount, account last-4, UTR/Ref, date/time, from typical Indian bank SMS patterns (HDFC, SBI, ICICI, Axis formats) |

Mask any 6-digit-OTP-like or 16-digit card-like numbers. Build a fixture file `tests/fixtures.ts` with **at least 40 realistic utterances and 10 bank SMS formats** and assert exact expected fields.

---

## 8. UI / UX and design system (professional look is a requirement)

Tone: **calm, minimal, trustworthy**: one clear action per screen. Think a modern government-grade fintech app, not a hacker toy. Urgency is communicated through clear guidance, not alarm colours everywhere. (13 Dec: rust/charcoal replaced by slate + one blue; see `docs/regression/report.md`.)

### Palette
| Token | Hex | Use |
|---|---|---|
| `ink-900` | `#0F172A` | slate 900: header, headings; dark-theme page background |
| `brand-600` | `#1D4ED8` | the one brand blue: primary actions, mic button, links, focus (6.7:1 on white) |
| `brand-50` | `#EFF6FF` | soft blue surfaces (selected chip, live transcript) |
| `green-600` | `#16A34A` | success, "collected" ticks |
| `amber-500` | `#F59E0B` | real warnings only (offline, mic error, skipped fields) |
| `red-600` | `#DC2626` | only for "Call 1930" and errors |
| page | `#F8FAFC` | slate 50 app background (greys are real Tailwind `slate`) |
| `slate-700` | `#334155` | body text |
| `white` | `#FFFFFF` | cards |

No gradients, glow or decorative animation. The only motion is a gentle pulse on the mic while it listens (`motion-safe`), plus loading spinners and typing dots.

### Typography
Manrope (headings, emphasis) + Inter (body) for Latin, self-hosted Latin-only static files.
Indic glyphs fall through to Ek Type's Anek (body) and Baloo 2 / Tammudu 2 / Tamma 2 (headings), loaded per script.
Works offline in Docker. One type scale in px (`tailwind.config.js`): 14 (captions), 16, 18 (body), 20, 24, 28, 32, 40, 48; no arbitrary `text-[Npx]`. Root font 16px so rem spacing sits on a 4/8px grid. Headings semibold, balanced.

### Components and feel
- **Mic button:** 120px flat blue circle; while listening a stop icon and one gentle pulse ring (still blue, never red). States: idle, listening, processing, error.
- **Chat-style assistant bubbles** (assistant left, user right), with a speaker icon to replay.
- **Checklist card** with animated tick as each field is captured (green check, amber dash for skipped).
- **Result screen:** card layout, clear hierarchy, order: Call 1930, say-this script, complaint (then where to file it), bank letter, acknowledgement number, send kit; sticky bottom action bar with "Call 1930" (red) and "Copy complaint" (blue). "Progress N/3" above the step dots.
- Rounded-2xl cards, soft shadows, 44px+ touch targets, high contrast (WCAG AA).
- Small shield icon + "Saathi" wordmark. Subtle step indicator (Speak, Confirm, Report).
- Motion only where it answers a user action (the listening mic); respect `prefers-reduced-motion`.
- Fully responsive website, the same sections on every device (designed at 360px first): sticky charcoal header (logo, page links on xl / menu below, sound, text size, language select, Call 1930), the trust strip, then the page. Home does one thing: headline, then one card (language row, mic, three quick problem chips), then quiet links (Try a sample, Call 1930 now, How it works); below it only the privacy note and the footer. /how-it-works (drawn by App.tsx) holds the golden-hour band, stats, how it works, what you get, the 11-language wall, safety and FAQ. Content pages: /problem, /why-voice, /who-its-for, /demo, /demo-video. Below-the-fold sections use content-visibility (`.defer-render` in src/index.css). Tool screens (chat, complaint, result) are a centred 720px column.
- Dark mode: implemented. Follows the phone by default; labelled Phone / Dark / Light choice on the home screen, persisted, applied before first paint. Shared surface/text/border classes are remapped in one `.dark` layer in `src/index.css`.
- Loading, empty, and error states for everything. Kind error copy (e.g. mic blocked: "We couldn't use your microphone. You can type instead.").
- All UI strings in 11 languages: en/hi/te/kn in `i18n.ts`, the other seven in `src/locales/<code>.ts` (generated by `scripts/i18n/translate.mjs`, see its README); language switch loads the chunk, then switches, and is persisted. Language names render in system fonts (`.lang-name`) so the page does not download every script's webfont.
- Website: `src/components/site/` (SiteHeader, Hero, Sections, Pages, SiteFooter). Content pages are English with a translated note.
- Performance rules (Lighthouse mobile median 90): sections below the hero mount progressively (`src/lib/progressive.ts`), the hero chips show the current language first, the engine loads on first interaction, Latin + chosen-script fonts are preloaded (vite.config.ts), language names use system fonts. Measure on a quiet machine: background load (e.g. Docker Desktop) swings TBT by seconds.

### Accessibility
Labels on all controls, ARIA live region for assistant messages, focus management between steps, keyboard usable, screen-reader friendly checklist.

---

## 9. Quality bar: test, run, fix (non-negotiable)

You must actually execute these and fix everything that fails.

1. **Unit tests (Vitest):** extraction (40+ utterances, 10+ SMS), flow state machine, generators. Target 90%+ coverage on `src/lib`.
2. **E2E (Playwright, Chromium):** since real mic can't be automated, add a hidden-by-default **text input path and a `?demo=1` hook** that feed the same pipeline. Test: sample flow in Hindi, Telugu, Kannada; manual typing flow; skip-field flow; correction ("no, it was 25,000"); copy buttons; `tel:1930` href; ack number persists after reload; mic-denied fallback.
3. **Docker check:** `docker compose up --build` from a clean clone with NO `.env`; main screen loads at `http://localhost:8080`; `/api/health` returns ok; `/api/extract` returns "AI key not set" gracefully.
4. **Lint + typecheck:** `tsc --noEmit` and ESLint clean.
5. **Lighthouse:** Performance >= 85, Accessibility >= 95 on mobile.
6. **Manual smoke checklist** (print results): all 4 languages UI, sample button, result screen, copy, read-aloud, call button, responsive at 360px / 768px / 1280px.

Loop: run -> read failures -> fix -> re-run until all green. Report the final command outputs.

---

## 10. Pitch deck content (PDF, text-based, generate as `docs/pitch/pitch-deck.md` then export to PDF)

Keep key points as real text. Sections:

1. **Problem and solution:** who has the problem (fraud victims in the first minutes), stats above, how Saathi solves it (voice interview -> structured complaint -> 1930 script -> bank block letter).
2. **Who it is for:** victims (elderly, regional-language speakers, first-time smartphone users), families. Market size: ~6,600 complaints a day nationally, 24 lakh in 2025. Wider UPI-user base as potential audience.
3. **What it depends on:** offline playbooks + rule-based parser (free, on device); optional **Sarvam AI** layer (speech-to-text, text-to-speech, translation, streamed chat) via our server with `SARVAM_API_KEY`; browser speech recognition and synthesis (free, Chrome/Android) as the no-key fallback. **If costs rise or services stop:** "key not set" badge, automatic fallback to browser speech and the offline engine; text-input fallback; can swap to Bhashini / on-device models.
4. **Launch plan:** pilot with cyber-awareness NGOs, senior-citizen associations, bank customer-awareness campaigns, state cyber cells; distribution through WhatsApp-shareable link and QR posters in bank branches; add official 1930 deep link; later partner for approved integrations. Metrics: time-to-complete-complaint, % of 1930 calls with complete details.
5. **Risks and trust:** fake "fraud-help" app risk, mitigations (no OTP/PIN requests, official-style trust banner, open source, no server storage). Limitations: cannot freeze money, only prepares info.
6. **Impact and success metrics:** under 3 minutes to complete complaint; 90%+ calls with all details on first try; faster reporting.

Also include screenshots as images but **all key points in text**.

---

## 11. Demo video script (target 2:30, max 3:00)

- 0:00-0:20 Hook: "Every day about 6,600 Indians report financial fraud. Money can only be frozen if they report within minutes. But panic makes people forget the details."
- 0:20-0:50 Show the problem: 1930 needs UTR, UPI ID, time. English forms.
- 0:50-1:45 **Live demo in Hindi** (or Telugu): speak the story -> checklist fills -> one follow-up question -> paste SMS -> UTR auto-extracted.
- 1:45-2:15 Result screen: complaint, 1930 script, bank letter, Call 1930 button, ack tracker.
- 2:15-2:40 Trust and safety: never asks OTP, never fakes filing, no server storage, works with no API key, supports Telugu/Kannada/Hindi/English.
- 2:40-3:00 Close: "We prepare the complaint so the 1930 call succeeds the first time."

---

## 12. Definition of Done (checklist you must verify and report)

- [ ] `docker compose up --build` works on a clean clone with no env vars
- [ ] Main screen loads with no keys; AI feature shows "AI key not set" gracefully
- [ ] Full voice flow works in Chrome (hi-IN, te-IN, kn-IN, en-IN); typing fallback works everywhere
- [ ] "Try a sample" completes the whole flow in ~30 seconds in all 3 Indian languages
- [ ] Extraction unit tests pass (40+ utterances, 10+ SMS), coverage target met
- [ ] Playwright e2e passes
- [ ] No OTP/PIN/card numbers appear in any output; masking verified by tests
- [ ] No fake filing anywhere; official-channel notice visible on result screen
- [ ] No personal data leaves the device; privacy note present
- [ ] Responsive 360px to desktop; AA contrast; Lighthouse targets met
- [ ] 300+ lines of original code, clean commit history, public repo, strong README (setup, architecture, screenshots, limitations)
- [ ] `docs/pitch/pitch-deck.md` written; demo script included
- [ ] Optional live link deployed (static + Node), URL in README

---

## 13. Out of scope (do NOT build)
- Real submission to NCRP / any portal
- Reading SMS directly on Android (web app: paste or speak the SMS instead)
- User accounts, databases, server-side storage
- Payments, analytics, ads

## 14. Build order (milestones)
1. Scaffold Vite + React + TS + Tailwind, Express server, Dockerfile, compose. Verify `docker compose up` early.
2. Extraction engine + fixtures + unit tests (this is the core, get it right first).
3. Flow state machine + tests.
4. Speech wrappers + mic UI + typing fallback.
5. Home, chat, checklist screens in all 4 languages.
6. Result screen, generators, copy/read-aloud/call, ack tracker.
7. Demo mode and samples.
8. Polish: design system, animations, a11y, responsive.
9. E2E tests, Lighthouse, Docker clean-clone test, fix everything.
10. README, pitch-deck.md, demo script, final Definition-of-Done report.

---

## 15. First message to paste into Claude Code

```
Read CLAUDE.md fully. You are building "Golden-Hour Fraud Saathi" for a hackathon due 30 Nov 11:59 PM.
1) Reply with a brief plan and file tree.
2) Build milestone by milestone following section 14.
3) After each milestone run the tests and the app, and fix every failure before moving on.
4) The app MUST work with no API keys via the deterministic parser.
5) Make the UI look professional using the design system in section 8.
6) Finish by running the full Definition of Done checklist in section 12 and report the results.
Start now.
```
