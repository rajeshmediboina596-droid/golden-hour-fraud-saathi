# Golden-Hour Fraud Saathi

**A voice-first helper that turns a panicked, spoken account of a UPI or fake-bank-call fraud into a complete, ready-to-use complaint in under a minute, so the 1930 call succeeds the first time and the money can be frozen.**

Built for *Wispr Flow x Scaler: Build for Bharat* (Round 2) · Theme: public infrastructure and civic services.

> Saathi **complements** the 1930 helpline and cybercrime.gov.in. It never files anything. It does the structuring step *before* filing: it collects the UTR, the fraudster's number or UPI ID, the amount, the bank and the time, and hands the victim a script to read on the call.

| Home (Hindi) | One question at a time | Result |
|---|---|---|
| ![Home](docs/screenshots/01-home-hindi.png) | ![Chat](docs/screenshots/03-chat-question.png) | ![Result](docs/screenshots/05-result-top.png) |

![Desktop with product panel](docs/screenshots/07-desktop.png)

---

## Quick start (one command, no keys)

```bash
docker compose up --build
# open http://localhost:8080
```

No `.env` file is needed. With no `ANTHROPIC_API_KEY`, the app runs entirely on its on-device parser, `/api/health` reports `"AI key not set"`, and every feature still works.

### Without Docker

```bash
npm ci
npm run build && npm start         # http://localhost:8080
# or, for development (two terminals):
npm run dev:server                 # API on :8080
npm run dev                        # Vite on :5173 (proxies /api)
```

Requires Node 20+. Voice input works in Chrome and Edge (desktop and Android). Everywhere else, the same flow works by typing.

---

## What it does

1. **Speak**: tap the mic and describe what happened in Hindi, Telugu, Kannada, English or mixed speech ("Abhi SBI ke naam se call aaya, OTP bataya, 24,999 kat gaye").
2. **Structure**: a deterministic parser picks out the amount, bank, time, fraud type, fraudster phone or UPI ID and UTR. A live checklist ticks each one off.
3. **Ask only what is missing**: one short question at a time, on screen and spoken aloud. Tap chips for bank, time or fraud type. Optional details can be skipped with "I don't have it". Corrections work at any point ("no, it was 25,000").
4. **Paste the debit SMS**: the UTR, account last-4, payee VPA and timestamp are extracted from SBI, HDFC, ICICI, Axis, Kotak, PNB, BoB, Canara, Union, Paytm and IPPB formats.
5. **Report**:
   - an English complaint ready to paste on cybercrime.gov.in (copy, read aloud, editable fields)
   - a **"Say this when they answer"** script for the 1930 call *in the victim's language*, with numbers grouped for reading out
   - a **bank block-request letter** (block card, UPI and net banking; dispute; hold the amount)
   - **Call 1930** (`tel:1930`) and **Open cybercrime.gov.in** buttons
   - an **acknowledgement-number tracker** and follow-up checklist, saved on the device

**Try a sample** runs the whole flow in Hindi, Telugu, Kannada or English in about 15–30 seconds. A silent recording of it is in [`docs/demo-walkthrough.webm`](docs/demo-walkthrough.webm).

### Works offline, installs like an app

After the first visit, a service worker keeps Saathi usable with **no network**: the parser, the complaint, the call script and the bank letter are all generated on the phone. If the connection drops, a banner explains that typing still works (browser voice recognition needs internet) and that calling 1930 only needs phone signal. Saathi can be added to the home screen from a shared link (web app manifest with icons). `/api` responses are never cached.

### Safety and trust

- Saathi **never asks for or keeps** OTPs, PINs, CVVs, passwords or card numbers. If one is spoken, typed or pasted, it is masked (`••••••`) before anything else happens, a warning is shown, and it is excluded from every output. Tests cover this.
- A permanent banner says that real reporting happens only on 1930 or cybercrime.gov.in.
- No fake filing anywhere. The result screen states that final reporting must be completed through official channels.
- **No personal data leaves the device.** Storage is `localStorage` only, there are no accounts and no analytics, and the privacy note has a "Delete saved data" button. The optional AI mode is off by default; when the server has a key and the user turns it on, only the already-masked text is sent.

---

## Architecture

```
Browser (Preact via React-compat, TypeScript, Tailwind)
 ├─ Web Speech API: SpeechRecognition (hi-IN / te-IN / kn-IN / en-IN) + speechSynthesis
 ├─ src/lib/extract/   deterministic parser (no network)
 │    normalize → mask secrets → SMS? → UPI → UTR → phone → account → time → bank → fraud type → amount
 ├─ src/lib/flow.ts    pure state machine: idle → listening → extracting → asking(field) → sms_optional → review → result
 ├─ src/lib/generate/  complaint, 1930 call script (4 languages), bank letter
 └─ localStorage       language, conversation / complaint, ack number, checklist

Node / Express (server/index.ts), single container on :8080
 ├─ static files (gzip, immutable asset caching)
 ├─ GET  /api/health    { ok, aiAvailable }
 └─ POST /api/extract   no key → { aiAvailable:false, message:"AI key not set" }
                        key set → Claude structured-output extraction (opt-in, fills gaps only)
```

Design choices:

- **Deterministic first.** The parser is plain TypeScript with regex and keyword dictionaries for every field, in Devanagari, Telugu and Kannada script plus romanised forms ("kat gaye", "poyindi", "hogide", "25 saavira", "ఇరవై ఐదు వేలు", "ಇಪ್ಪತ್ತೈದು ಸಾವಿರ", "1.5 lakh", "dedh lakh"). It is fast, works offline, costs nothing, and is fully unit tested.
- **Each found value is blanked out** before the next extractor runs, so a phone number or UTR can never be misread as the amount.
- **Spoken digits are joined** ("nine eight seven six…", "6331 1234 5678") and "at the rate" becomes `@`.
- **Performance for cheap phones**: Preact compat runtime (~58 KB gzipped JS), inlined CSS, self-hosted fonts loaded per script (so it works offline in Docker), and a language-aware static first-paint shell.
- **Type that works in all four scripts**: two superfamilies by Ek Type, an Indian type foundry, each drawn to match across Latin, Devanagari, Telugu and Kannada. [Anek](https://github.com/EkType/Anek) is used for reading text and the rounded, friendly [Baloo 2](https://github.com/EkType/Baloo2) (Baloo Tammudu 2 for Telugu, Baloo Tamma 2 for Kannada) for headings, buttons and key numbers. Indic text gets extra line height for matras and conjuncts.
- **Friendly for older users**: a text-size button (100% / 115% / 130%, remembered on the device), 44 px+ touch targets, one question at a time, a "How Saathi helps" explainer, and a "Start again" option that asks before clearing anything.

### Project layout

```
src/lib/extract/    amount, utr, upi, phone, bank, time, fraudType, sms, mask, normalize, numbers
src/lib/            flow.ts, i18n.ts (all UI text in en/hi/te/kn), speech.ts, storage.ts, samples.ts
src/lib/generate/   complaint.ts, script.ts, bankLetter.ts
src/components/     MicButton, ComposerDock, FieldChecklist, ChatBubble, ResultScreen, ComplaintCard,
                    CallScript, BankLetter, AckTracker, LanguagePicker, TrustBanner, PrivacyNote, ...
src/tests/          fixtures (54 utterances, 12 bank SMS), extract, flow, generate, storage tests
server/             Express app + tests
e2e/                Playwright (fake SpeechRecognition drives the real voice pipeline)
docs/               pitch deck (md + pdf), demo video script, screenshots
```

---

## Quality checks

| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | 202 passing (54 utterances + 12 SMS formats asserted field by field, plus a regression suite for OTP masking, amount/time edge cases, skip phrases, credit SMS and server hardening) |
| Coverage (`src/lib`) | `npm run coverage` | ~98% lines (threshold 90%) |
| E2E (Chromium) | `npm run e2e` | 55 passing: text-size control, offline after first visit, Hindi/Telugu/Kannada samples, voice flow, typing, skip, correction, copy, `tel:1930`, ack persists after reload, conversation survives reload, start-over clears the old ack, mic denied then retried, no-mic browser, credit SMS, result-screen edits, 360/768/1280 px, every language at 360px and 1.5x text |
| Types + lint | `npm run typecheck && npm run lint` | clean |
| Lighthouse (mobile) | see `docs/definition-of-done.md` | Performance 82–87 (median 85, 5 runs), Accessibility 100, Best practices 100, SEO 100 |
| Docker | `docker compose up --build` on a clean clone, no `.env` | healthy; `/api/health` ok; `/api/extract` → "AI key not set" |

Test hooks: `?demo=1` exposes `window.__saathi.feed(text)` and opens the typing box, `?sample=hi|te|kn|en` runs a sample on load, `?fast=1` speeds the sample up, `?mute=1` turns off speech, and `?nomic=1` simulates a browser without speech recognition.

---

## Optional AI mode

```bash
ANTHROPIC_API_KEY=sk-... docker compose up --build
```

The home screen then shows an opt-in "Improve with AI" toggle. When it is on, the masked transcript goes to `/api/extract`, which asks Claude (`claude-opus-5-5` by default, override with `ANTHROPIC_MODEL`) for a JSON object with the same fields. AI results **only fill fields the parser missed**; they never overwrite what the parser found. If the call fails, nothing changes.

### Sarvam AI (Indian-language speech and LLM)

Put `SARVAM_API_KEY=...` in `.env` (git-ignored). `npm run dev:server`, `npm start` and `docker compose up` all pick it up. Check the key with `npm run sarvam:check`.

- **Speech-to-text:** the mic records up to 29 s. It stops on silence and posts the audio to `POST /api/stt`, which calls Sarvam `saaras:v4` with the selected language (`hi-IN`, `te-IN`, `kn-IN`, `en-IN`). This also gives a mic on browsers without Web Speech (for example Firefox).
- **LLM chat:** with a key, every chat turn goes to `POST /api/chat`. The LLM (`sarvam-105b-conversations`, or Claude if only `ANTHROPIC_API_KEY` is set) reads the masked text, the details collected so far and the recent chat. It writes Saathi's reply in the user's language and fills in details the parser missed. The state machine still decides what to ask next. The LLM reply is used only when it asks for the same thing; otherwise the canned question is shown. LLM values never overwrite what the parser found or the user already gave. On a timeout (9 s) or error the canned flow continues. The AI toggle is on by default when a key is set.
- With no key, `/api/stt` answers `{ sttAvailable: false }` and the browser's own recognizer is used, exactly as before.

Audio goes to Sarvam only when the key is set, and the server does not store or log it.

## Deploying

Saathi is a single Node service, so any container host works:

- **Render / Railway / Fly.io**: deploy from this repo with the included `Dockerfile` (port 8080, health check `/api/health`). `render.yaml` is included for one-click Render blueprints.
- No environment variables are required.

Live link: *not deployed yet. Add the URL here after deploying.*

Other scripts: `npm run screenshots` (README images), `npm run deck:pdf` (pitch deck PDF), `npm run demo:record` (walkthrough video), `npm run icons` (PWA icons). Each takes the server URL as an argument where relevant.

## Limitations

- Saathi **cannot freeze money or file complaints**. It prepares information only; reporting happens on 1930 and cybercrime.gov.in.
- Browser speech recognition quality varies by device. Chrome on Android sends audio to Google's speech service, which is the browser's behaviour, not Saathi's. Firefox and some iOS browsers have no recognition, so Saathi falls back to typing.
- Telugu and Kannada voices for read-aloud are missing on some devices. The app says so and the browser falls back to its default voice.
- The rule-based parser covers common phrasing and SMS formats; unusual phrasing may need a follow-up question or a manual edit (every field is editable).
- Bank helpline numbers are deliberately not hard-coded. Users are pointed to the number on their card or in their bank's app, to avoid ever showing a wrong number.

## Docs

- [Pitch deck (Markdown)](docs/pitch-deck.md) · [PDF](docs/pitch-deck.pdf)
- [Demo video script](docs/demo-script.md)
- [Definition of Done report](docs/definition-of-done.md)

License: MIT
