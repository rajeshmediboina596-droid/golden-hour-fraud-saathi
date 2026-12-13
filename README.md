# Golden-Hour Fraud Saathi

**A voice-first cyber-safety assistant for India. Say what happened in your own language, and Saathi tells you what to do next: protect first, report second. If money was taken, it turns a panicked account into a complete, ready-to-use complaint in under a minute, so the 1930 call succeeds the first time and the money can be frozen.**

> **Live app: https://golden-hour-fraud-saathi.vercel.app** · Source: https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi
> Built for *Wispr Flow x Scaler: Build for Bharat* · Theme: public infrastructure and civic services · License: MIT

Saathi **complements** the 1930 helpline and cybercrime.gov.in. It never files anything. It does the step before filing (UTR, fraudster's phone or UPI ID, amount, bank, time) and gives the victim the exact words to say on the call.

| Assistant (Hindi) | Two problems at once | Telugu, dark theme |
|---|---|---|
| ![Assistant reply in Hindi](docs/screenshots/09-assistant-hindi.png) | ![Two problems, one prioritised list](docs/screenshots/10-assistant-multi.png) | ![Telugu reply in dark mode](docs/screenshots/11-assistant-telugu-dark.png) |

| Complaint, one question at a time | Ready complaint | Call companion | Send kit |
|---|---|---|---|
| ![Chat](docs/screenshots/03-chat-question.png) | ![Result](docs/screenshots/05-result-top.png) | ![Call companion](docs/screenshots/13-call-companion.png) | ![Send kit](docs/screenshots/14-send-kit.png) |

---

## Contents

[The problem](#the-problem) · [Try it in 2 minutes](#try-it-in-2-minutes) · [What it does](#what-it-does) · [Safety and trust](#safety-and-trust) · [Offline by default, AI when a key is set](#offline-by-default-ai-when-a-key-is-set) · [Languages](#languages) · [Run it](#run-it) · [Architecture](#architecture) · [Project layout](#project-layout) · [Quality and test results](#quality-and-test-results) · [Deploying](#deploying) · [Limitations](#limitations) · [More documents](#more-documents)

---

## The problem

When someone is cheated by a UPI scam or a fake bank call, the money can usually be frozen only if the victim reports **within minutes** through the **1930 helpline** or **cybercrime.gov.in**, with exact details: UTR (transaction reference), the fraudster's number or UPI ID, time, bank and amount. In panic, often elderly and not comfortable with English, victims cannot find those details or fill an English form. Every lost minute lowers the chance of recovery.

India's national cybercrime portal recorded about **24 lakh financial-fraud complaints in 2025** (about 6,600 a day), and the 1930 system saved ₹11,158 crore across 32.80 lakh complaints up to 30 June 2026. Reporting fast works. Sources are in the [pitch deck](docs/pitch/pitch-deck.md).

## Try it in 2 minutes

1. Open the **[live app](https://golden-hour-fraud-saathi.vercel.app)**. Pick a language (11 available).
2. **Talk to the assistant.** Tap the mic (Chrome or Edge) or type: *"my phone was stolen and someone did UPI transactions"*, *"నా వాట్సాప్ హ్యాక్ అయింది"*, *"loan app wale gaali de rahe hain"*, *"hello"*, *"what is UTR?"*. Every problem gets its own answer, in your language, never the same reply twice.
3. **Run the complaint flow.** Say *"Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye"*, or tap **Try a sample** (any language). Saathi asks only what is missing, one question at a time, reads the debit SMS you paste, and shows the result screen: complaint, 1930 script, bank letter, golden-hour timer, **Call 1930** button.
4. On the result screen open **Ask Saathi by voice** (ask "What is my UTR?" or "What should I do now?" and hear the answer) and the **send kit** further down.
5. Type an OTP such as `OTP 482913`: it is masked immediately and never appears in any output.
6. Turn on airplane mode after the first visit: typing, the assistant, the complaint, the script and the letter still work.

No sign-up, no keys. The `/demo` page has one sample per language and `/demo-video` has a 2 min 41 s narrated walkthrough.

---

## What it does

### 1. Free-form assistant (the home screen)

- **Understands the actual situation.** 55 playbooks cover UPI / OTP fraud, fake KYC calls, collect requests, QR scams, remote-access apps, investment and task scams, SIM swap, lost or stolen phones, hacked WhatsApp / Instagram / email, sextortion, loan-app harassment, fake jobs and loans, digital arrest, deepfakes and voice-clone "relative in trouble" calls, AePS, frozen accounts, child safety and more, plus "I don't know what happened".
- **Personal, never generic.** Replies quote your own details ("Noted: ₹24,999, just now, SBI"), never ask for something already said, and never repeat a reply, step or question.
- **Several problems in one message** become one prioritised list: protect (block SIM, bank, UPI; cut the call; remove AnyDesk), then report (1930, cybercrime.gov.in, police), then recover.
- **Talks like a person.** Greets, thanks, calms a scared user, and answers common questions directly: what is a UTR, will I get my money back (honestly: report fast, no guarantee, never pay a "recovery fee"), what is 1930, will you file my complaint (no), should I go to the police station.
- **Danger first.** Threats or self-harm lead with **112** (and Tele-MANAS 14416).
- When money is involved: **"Want me to prepare your complaint?"**

### 2. Complaint builder (a tool the assistant offers)

1. A deterministic parser extracts amount, bank, time, fraud type, fraudster phone or UPI ID and UTR from what you said. A live checklist ticks them off.
2. **Only missing details are asked**, one at a time, on screen and aloud. Optional ones can be skipped ("I don't have it"). Corrections work ("no, it was 25,000").
3. **Paste the debit SMS**: UTR, account last 4, payee and timestamp are read from SBI, HDFC, ICICI, Axis, Kotak, PNB, BoB, Canara, Union, Paytm and IPPB formats.
4. **Result screen**:
   - **Complaint** in the cybercrime.gov.in order (incident, transaction, suspect, description), English, editable, copy / read aloud. Missing items say "Not available"; nothing is invented.
   - **"Say this when they answer"**: the 1930 script in the victim's language, numbers grouped for reading out. **Call coach** shows it full screen, one line at a time, reading the UTR digit by digit.
   - **Call companion**: during the call, on speaker, Saathi listens to the officer, recognises what is asked (UTR, amount, time, bank, account, fraudster phone or UPI ID, who got the money, what happened) in all 11 scripts and romanised speech, and shows that answer large, with read-aloud. If anyone asks for an OTP, PIN or password it shows a warning instead of a value; for name and address it tells the person to answer themselves, because 1930 must hear the account holder. On most phones the browser cannot use the mic during a call on the same phone, so the companion says so and offers tap tiles; it works best on a second phone or laptop next to the speaker.
   - **Send kit**: the portal form field by field in its own order and labels (category, suggested sub-category, date and time in IST, bank, UTR, amount, suspect phone / UPI / name, description) with a Copy button each; the bank block letter opened in your email app; the package to family on WhatsApp.
   - **Golden-hour timer** ("money taken about 12 minutes ago: call 1930 now"), **bank block-request letter**, **Send to family** (OTP and card numbers scrubbed), **Show in my language** (Sarvam), **Call 1930** (`tel:1930`), **Open cybercrime.gov.in**, and an **acknowledgement-number tracker** with a follow-up checklist, saved on the device.

Saathi never submits anything itself, on purpose: the portal needs the victim's own OTP login and captcha, and the 1930 officer must hear the account holder.

### 3. Works like an app, even offline

After the first visit a service worker keeps typing fully usable with **no network**: the assistant, parser, complaint, script and letter all run on the phone, and every code chunk is precached. Voice uses the browser's speech service (needs internet); offline, the mic says so and the text box takes over. Saathi can be added to the home screen.

---

## Safety and trust

- **Never asks for or keeps** OTPs, PINs, CVVs, passwords or card numbers. If one is spoken, typed or pasted it is masked (`••••••`) before anything else happens, a note is shown, and it is excluded from every output, AI request, translation and voice request (masked on the phone and again on the server). Tests cover this, including a random stress test.
- A permanent banner says real reporting happens only on 1930 or cybercrime.gov.in. No fake filing anywhere.
- AI replies may only contain official numbers (1930, 112, 1098, 181, 14416, 1915); banks and operators are always "the number on your card or in the official app". They are labelled "Written by AI, check before acting".
- **No personal data leaves the device.** `localStorage` only; no accounts, no analytics; the privacy note has a "Delete saved data" button. AI features run only when the server has a key *and* the user keeps AI assist on.

---

## Offline by default, AI when a key is set

The app needs **no keys**. With no key nothing about AI is shown: the app just works on the device. With a working key an "AI assist" switch appears.

| | No key (default) | `SARVAM_API_KEY` set |
|---|---|---|
| Home screen | no AI notices | "AI assist" switch, AI replies labelled |
| Assistant replies | On-device playbooks (BM25 retrieval, 55 playbooks, 11 languages) | Sarvam chat (`sarvam-105b-conversations`), streamed, with a cyber-safety system prompt; falls back to the playbooks on any failure |
| Speech to text | Browser Web Speech API | Sarvam `saaras:v4` (also works where the browser has no recognizer) |
| Text to speech | Browser `speechSynthesis` | Sarvam `bulbul:v3`; browser voice as fallback |
| Translation | Not shown | Sarvam `mayura:v1`: your words into English for the complaint; complaint and letter into your language |
| Complaint extraction | Deterministic parser | Parser, plus the LLM fills only the gaps |

If a key is set but the account has no credits (HTTP 402) or the key is rejected, `/api/health` reports `no-credits` or `bad-key` and the offline engine keeps answering. `ANTHROPIC_API_KEY` is also supported when no Sarvam key is set.

```bash
cp .env.example .env       # paste SARVAM_API_KEY=... (git-ignored)
npm run sarvam:check       # one test call per Sarvam API; the key is never printed
```

---

## Languages

Hindi, Telugu, Kannada, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English, plus mixed speech such as Hinglish and romanised Telugu or Kannada.

| Language | Interface, advice, call script | Quality | Voice input | Voice replies |
|---|---|---|---|---|
| English, Hindi, Telugu, Kannada | hand-written | reviewed by the team | Chrome / Edge Web Speech, or Sarvam | Sarvam voice, or the device's voice if it has one |
| Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia | machine-translated (Sarvam `mayura:v1` plus AI-assisted drafts), checked for placeholders, numbers and URLs | **Beta**: tagged in the language picker; not yet reviewed by native speakers | same | same |

Voice replies depend on the voices installed on the phone. If the device has none for the language, Saathi stays silent and shows the text rather than reading it in an English voice. The product name is always written "Saathi" in Latin letters (in several scripts the local spelling reads as "saadhi"); voices get the local spelling. How the seven files are generated: [`scripts/i18n/README.md`](scripts/i18n/README.md).

---

## Run it

**One command, no keys, no `.env`:**

```bash
docker compose up --build
# open http://localhost:8080   (health: http://localhost:8080/api/health)
```

**Without Docker** (Node 20+):

```bash
npm ci
npm run build && npm start          # http://localhost:8080
# development, two terminals:
npm run dev:server                  # API on :8080
npm run dev                         # Vite on :5173, proxies /api
```

Voice input works in Chrome and Edge (desktop and Android) with the browser's speech service, or in any browser with a Sarvam key. Everywhere else the same flow works by typing.

Environment (all optional): `SARVAM_API_KEY`, `ANTHROPIC_API_KEY`, `SARVAM_STT_MODEL`, `SARVAM_LLM_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, `SARVAM_TRANSLATE_MODEL`, `PORT`. The server reads keys from the environment only and never logs or returns them. Nothing is stored server-side.

**Test hooks:** `?demo=1` exposes `window.__saathi.ask(text)` and `.feed(text)` and opens the typing box; `?tool=complaint` opens the complaint builder; `?sample=hi|te|kn|en|ta|…` runs a sample; `?fast=1` speeds things up; `?mute=1` silences speech; `?nomic=1` simulates a browser without speech recognition.

---

## Architecture

```
Browser (React API on Preact, TypeScript, Tailwind) - everything below runs on the phone
 ├─ src/lib/assist/      offline assistant: tokenizer + BM25 with typo and inflection matching, reply composer,
 │                       greetings / thanks / FAQ answers, danger detection, no-repeat bookkeeping (lazy chunk)
 ├─ src/data/playbooks/  55 playbooks (multilingual + romanised keywords), shared steps and questions
 ├─ src/lib/extract/     deterministic complaint parser, no network:
 │                       normalize → mask secrets → SMS? → UPI → UTR → phone → account → time → bank → fraud type → amount
 ├─ src/lib/flow.ts      complaint state machine: idle → listening → extracting → asking(field) → sms_optional → review → result
 ├─ src/lib/generate/    portal-format complaint, 1930 script (11 languages), bank letter
 ├─ src/lib/companion.ts what is the officer asking for? (11 scripts + romanised)   src/lib/ncrp.ts  portal fields in order
 ├─ src/lib/speech.ts    Web Speech in/out (auto-restart on pauses); Sarvam recorder and voice with browser fallback
 └─ localStorage         language, theme, conversation, complaint, ack number, checklist

Node / Express (server/), one container on :8080, or one serverless function on Vercel (api/index.js)
 ├─ static files (gzip, immutable caching, service worker + precache list)
 ├─ GET  /api/health     { aiAvailable, sarvamStatus: ok | no-key | no-credits | bad-key, ... }
 ├─ POST /api/assist     server-sent events: Sarvam chat stream (or Claude)   | no key → "AI key not set"
 ├─ POST /api/stt  /api/tts  /api/translate    Sarvam saaras:v4 / bulbul:v3 / mayura:v1  | no key → "Sarvam key not set"
 └─ POST /api/chat  /api/extract               complaint-builder LLM turn / extraction (fills gaps only)
```

Design choices:

- **Deterministic first.** The assistant and the parser work with zero keys and zero network. AI is an upgrade, never a dependency, so cost can only go down.
- **Built for messy speech.** Unicode-aware tokens for every script, typo snapping ("phnoe", "mi phne stln"), prefix matching for Indic inflections, phrase bonuses ("paise kat gaye"), and a rule that a second problem needs its own evidence, so one stray word does not add an unrelated playbook.
- **Each found value is blanked out** before the next extractor runs, so a phone number or UTR is never misread as the amount.
- **Cheap phones:** Preact compat runtime, inlined CSS, a language-aware first-paint shell, lazy chunks for the assistant engine and the result screen, per-script font loading.
- **Design:** Manrope and Inter (self-hosted) with Anek / Baloo for Indic scripts; charcoal `#18191A` and rust `#87482D` on a warm neutral page; light and dark themes (follows the phone, remembered); 44 px touch targets, text-size button, `prefers-reduced-motion` respected, WCAG AA. The website pages are `/problem`, `/why-voice`, `/who-its-for`, `/demo` and `/demo-video`.

---

## Project layout

```
src/
  components/        UI: MicButton, LanguagePicker, ResultScreen, ComplaintCard, CallCoach, CallCompanion, SendKit, ...
    site/            the website: header, hero, sections, content pages, footer
  lib/               assist/  extract/  generate/  flow  companion  ncrp  speech  translate  i18n  storage ...
  data/playbooks/    55 playbooks, steps, questions
  locales/           seven generated language files, lazy-loaded
  tests/             unit tests and fixtures
server/              Express app, Sarvam client and status, assistant prompt and stream, tests (Sarvam mocked)
api/                 Vercel serverless entry (wraps the Express app)
e2e/                 Playwright specs (a fake SpeechRecognition drives the real voice pipeline)
docs/                pitch/ (deck, project document, sources)  demo/  video/  screenshots/  definition-of-done.md
scripts/             i18n/ (translations)  docs/ (PDF builders)  media/ (screenshots, video, icons)  tools/
public/              icons, manifest, service worker, link-preview image, how-to video
```

---

## Quality and test results

Last run on **12 Dec 2026** (Windows 11, Node 24). The full evidence per hackathon requirement is in [`docs/definition-of-done.md`](docs/definition-of-done.md).

| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | **694 passing**, 96.7% line coverage (`npm run coverage`) |
| End-to-end (Chromium, mobile emulation) | `npm run e2e` | **133 passing** |
| Types and lint | `npm run typecheck && npm run lint` | clean |
| Lighthouse mobile, live site | `npx lighthouse https://golden-hour-fraud-saathi.vercel.app` | Accessibility **100**, Best practices **100**, SEO **100**, Performance 97 / 95 / 93 (median 95), CLS 0 |
| Off-script audit of the live site | 30 inputs: English, Hindi, Telugu, Kannada, typos, nonsense, greetings, emotional, mixed problems, OTP and card numbers | 30/30 distinct replies, secrets masked, right language; 8 misreads found and fixed, re-checked live |
| No keys | `docker compose up --build` on a clean clone | starts; `/api/health` ok; every `/api/*` answers "key not set" cleanly (verified 13 Dec on a clean clone of `version-1.1`) |

What the tests cover:

- **Assistant:** 119+ utterances in 4 languages with typos, multi-problem and unknown inputs; replies differ by problem and never repeat; 112 escalation; greetings, thanks and FAQs in 11 languages.
- **Complaint pipeline:** 55 spoken stories and 12 bank-SMS formats field by field; extraction in all 11 languages (bank names, number words, night / yesterday / clock words in every script); the portal-format complaint, call script and bank letter.
- **Safety:** OTP, PIN, CVV and card numbers never reach any output; the call companion refuses OTP questions.
- **Robustness:** a seeded stress test of 300+ random mixed-language conversations and complaint flows (no crash, no repeat, no leak).
- **Browser:** every language on a 320 px phone at 130% text never gets wider than the screen; the voice flow with a fake recognizer, mic denied, offline after first visit, the call companion and send kit, the in-app confirm sheet, copy buttons, `tel:1930`, acknowledgement number persisting after reload.

---

## Deploying

- **Docker host (Render, Railway, Fly.io):** deploy the included `Dockerfile` (port 8080, health check `/api/health`); `render.yaml` is a Render blueprint. No variables are required.
- **Vercel (the live link):** the static build plus the Express app as one serverless function (`api/index.js`, `vercel.json`), so `/api/health` answers. Until `SARVAM_API_KEY` is added under Project → Settings → Environment Variables and the project is redeployed, the live app runs in offline mode.

---

## Limitations

- Saathi **cannot freeze money or file complaints**. It prepares information and guidance; reporting happens on 1930 and cybercrime.gov.in.
- The offline assistant is retrieval over written playbooks, not a language model: unusual phrasing may get triage questions first. Its advice is general guidance, not legal advice. A landline typed with no space or hyphen ("08045678901") is ambiguous and is read as a mobile with a 0 prefix. AI routes are rate limited per client address and per day (see `docs/TECH_SUMMARY.md`); on Vercel the counters are per serverless instance.
- AI replies can be wrong; they are labelled, limited to official numbers, and the offline guidance always remains.
- Voice input needs Chrome or Edge and an internet connection (or a Sarvam key); Chrome on Android sends audio to Google's speech service, which is the browser's behaviour. Firefox and some iOS browsers fall back to typing.
- Voice replies depend on the voices on the device; the seven Beta languages are machine-translated and need native-speaker review.
- Bank and operator helpline numbers are deliberately not hard-coded: users are pointed to the number on their card or in the official app.

## More documents

| | |
|---|---|
| [`docs/pitch/saathi-finale.pptx`](docs/pitch/saathi-finale.pptx) · [`docs/SUBMISSION.md`](docs/SUBMISSION.md) | Finale PowerPoint (6 slides for the 3-minute slot, on the jury's four criteria, with speaker notes); the submission links, demo run sheet and answers to the mentors' questions |
| [`docs/pitch/pitch-deck.md`](docs/pitch/pitch-deck.md) · [PDF deck](docs/pitch/pitch-deck.pdf) · [project document](docs/pitch/project-document.pdf) | Problem, users, competition and moat, dependencies, launch plan, risks, impact |
| [`docs/TECH_SUMMARY.md`](docs/TECH_SUMMARY.md) · [`docs/EVAL_QA.md`](docs/EVAL_QA.md) | Plain-English technical summary; likely jury questions with honest answers |
| [`docs/demo/demo-script.md`](docs/demo/demo-script.md) | Timed 3-minute demo script |
| [`docs/definition-of-done.md`](docs/definition-of-done.md) | Hackathon checklist with evidence |
| [`docs/video/README.md`](docs/video/README.md) | How the narrated how-to video is made |
| [`scripts/README.md`](scripts/README.md) · [`scripts/i18n/README.md`](scripts/i18n/README.md) | Every script; how the translations are generated |
| [`CLAUDE.md`](CLAUDE.md) | The engineering brief the app was built to, with the current state on top |

License: [MIT](LICENSE)
