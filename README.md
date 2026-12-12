# Golden-Hour Fraud Saathi

**A voice-first cyber-safety assistant for India. Tell it what happened, in your own language, and it tells you exactly what to do next: protect first, report second. When money is involved, it turns your panicked account into a complete, ready-to-use complaint in under a minute, so the 1930 call succeeds the first time and the money can be frozen.**

Built for *Wispr Flow x Scaler: Build for Bharat* (Round 2). Theme: public infrastructure and civic services.

> Saathi **complements** the 1930 helpline and cybercrime.gov.in. It never files anything. It does the structuring step *before* filing (UTR, the fraudster's number or UPI ID, amount, bank, time) and hands the victim a script to read on the call.

| Assistant (Hindi) | Two problems at once | Telugu, dark theme |
|---|---|---|
| ![Assistant reply in Hindi](docs/screenshots/09-assistant-hindi.png) | ![Two problems, one prioritised list](docs/screenshots/10-assistant-multi.png) | ![Telugu reply in dark mode](docs/screenshots/11-assistant-telugu-dark.png) |

| Complaint builder: one question at a time | Ready complaint | Home (dark) |
|---|---|---|
| ![Chat](docs/screenshots/03-chat-question.png) | ![Result](docs/screenshots/05-result-top.png) | ![Home in dark mode](docs/screenshots/12-home-dark.png) |

![Desktop: explainer panel on the left, the app on the right](docs/screenshots/07-desktop.png)

---

## Quick start (one command, no keys)

```bash
docker compose up --build
# open http://localhost:8080
```

No `.env` file is needed. With no keys, the app runs entirely on the device: the badge says **Offline mode · AI key not set**, `/api/health` reports `"AI key not set"` and `"Sarvam key not set"`, and every feature still works.

### Without Docker

```bash
npm ci
npm run build && npm start         # http://localhost:8080
# or, for development (two terminals):
npm run dev:server                 # API on :8080
npm run dev                        # Vite on :5173 (proxies /api)
```

Requires Node 20+. Voice input works in Chrome and Edge (desktop and Android) with the browser's speech service, or in any browser with a Sarvam key. Everywhere else, the same flow works by typing.

---

## What it does

### 1. Free-form assistant (the home screen)

Say or type anything about a cyber-safety problem: *"my phone was stolen and someone did UPI transactions"*, *"నా వాట్సాప్ హ్యాక్ అయింది"*, *"loan app wale gaali de rahe hain"*, *"he says CBI will arrest me on video call"*.

- **Understands the actual situation.** 55 playbooks cover UPI / OTP fraud, fake KYC calls, collect requests, QR scams, remote-access apps, investment and task scams, SIM swap, lost or stolen phones, hacked WhatsApp / Instagram / email, sextortion and blackmail, loan-app harassment, fake jobs and loans, fake customer care, lottery, shopping and marketplace fraud, deepfakes, voice-clone "relative in trouble" calls, digital arrest, ATM and card fraud, AePS, frozen accounts, child safety and more, plus "I don't know what happened".
- **Personal, never generic.** Replies quote the person's own words and details ("Noted: ₹24,999, just now, SBI"), never ask for something already said, and never repeat a reply, a step or a question in the same conversation.
- **Several problems in one message** become one prioritised list: protect first (block SIM / bank / UPI, cut the call, remove AnyDesk), then report (1930, cybercrime.gov.in, police), then recover.
- **One short question at a time** when something important is missing.
- **Nothing matched?** Triage: it reflects what was said, asks one or two targeted questions and gives steps that are always safe.
- **Danger first.** Threats or self-harm lead with **112** (and Tele-MANAS 14416). Every reply names the official channels and reminds people to check helpline numbers on official .gov.in sites.
- **Replies in your language**: Hindi, Telugu, Kannada, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English, following the script you write in.
- When the problem involves money, Saathi offers: **"Want me to prepare your complaint?"**

### 2. Structured 1930 complaint builder (a tool the assistant offers)

1. Your story so far is handed over. A deterministic parser picks out the amount, bank, time, fraud type, fraudster phone or UPI ID and UTR, and a live checklist ticks each one off.
2. **Only missing details are asked**, one question at a time, on screen and spoken aloud. Chips for bank, time and fraud type. Optional details can be skipped with "I don't have it". Corrections work at any point ("no, it was 25,000").
3. **Paste the debit SMS**: the UTR, account last-4, payee VPA and timestamp are extracted from SBI, HDFC, ICICI, Axis, Kotak, PNB, BoB, Canara, Union, Paytm and IPPB formats.
4. **Result**:
   - an English complaint ready to paste on cybercrime.gov.in (copy, read aloud, editable fields). With Sarvam, it also includes **your own words, machine-translated to English**.
   - a **"Say this when they answer"** script for the 1930 call *in the victim's language*, with numbers grouped for reading out
   - a **bank block-request letter** (block card, UPI and net banking; dispute; hold the amount)
   - a **golden-hour timer** ("money was taken about 12 minutes ago: call 1930 now"), counted from the time in the story
   - **Call coach**: the 1930 script full screen, one line at a time in large text, read aloud with the UTR and phone numbers spoken digit by digit (for speakerphone calls)
   - **Call companion** (`src/lib/companion.ts`, `CallCompanion.tsx`): while the person is on the 1930 call (on speaker), Saathi listens to the officer, works out what is being asked (UTR, amount, time, bank, account, fraudster phone or UPI, who got the money, what happened) in all 11 scripts and romanised speech, and shows that answer large, with read-aloud that spells digits. If the officer (or anyone) asks for an OTP, PIN or password, it shows a warning instead of a value; for name or address it tells the person to answer themselves. The person always speaks for themselves: 1930 must hear the account holder. On most phones the browser cannot use the mic during a call on the same phone, so it says so and offers tap tiles; best on a second phone or laptop next to the speaker.
   - **One-tap send kit** (`src/lib/ncrp.ts`, `SendKit.tsx`): the cybercrime.gov.in form field by field in the portal's own order and labels (category, suggested sub-category from how the money moved, date and time in IST, bank, UTR, amount, suspect phone / UPI / account name, description) with a copy button each and "copy all"; the bank block letter opened in the person's own email app; the package to family on WhatsApp. Saathi never submits anything itself: the portal needs the victim's own OTP login.
   - **Send to family**: the phone's share sheet (or WhatsApp) sends the script and complaint to a relative who can make the call; OTP and card numbers are scrubbed, and nothing is sent unless the person picks who gets it
   - **Show in my language**: the complaint and the bank letter translated (Sarvam) so the person can check what they are filing
   - **Call 1930** (`tel:1930`) and **Open cybercrime.gov.in** buttons
   - an **acknowledgement-number tracker** and follow-up checklist, saved on the device

**Try a sample** runs the complaint flow in any of the 11 languages in about 15–30 seconds (the `/demo` page has one button per language). A narrated how-to video (2 min 41 s, male voice-over and captions) plays on `/demo-video`; [`docs/video/README.md`](docs/video/README.md) explains how it is made and uploaded.

### Typing works offline, installs like an app

After the first visit, a service worker keeps Saathi usable with **no network** for typing. Voice input and voice replies use the browser's own speech service (Chrome, Edge, Android Chrome), which needs an internet connection; offline, the mic button says so and the text box takes over. The offline assistant, the parser, the complaint, the call script and the bank letter all run on the phone. Every code chunk is precached, including the lazily loaded ones. If the connection drops, a banner explains that typing still works and that calling 1930 only needs phone signal. Saathi can be added to the home screen (web app manifest with icons). `/api` responses are never cached.

### Safety and trust

- Saathi **never asks for or keeps** OTPs, PINs, CVVs, passwords or card numbers. If one is spoken, typed or pasted, it is masked (`••••••`) before anything else happens, a note is shown, and it is excluded from every output, every AI request, every translation and every voice request (masked on the phone, and again on the server). Tests cover this.
- A permanent banner says that real reporting happens only on 1930 or cybercrime.gov.in. No fake filing anywhere.
- AI replies are constrained: only official numbers (1930, 112, 1098, 181, 14416, 1915) may appear; banks and operators are always "the number on your card / in the official app". AI replies are labelled "Written by AI, check before acting".
- **No personal data is stored off the device.** Storage is `localStorage` only (conversation, complaint, settings), there are no accounts and no analytics, and the privacy note has a "Delete saved data" button. AI features run only when the server has a key *and* the person keeps AI assist on; the privacy note then says exactly what is sent.

---

## Modes: offline by default, Sarvam AI when a key is set

| | No key (default) | `SARVAM_API_KEY` set |
|---|---|---|
| Badge | **Offline mode · AI key not set** | **AI mode** |
| Assistant replies | On-device playbooks (BM25 retrieval, 55 playbooks, 11 languages) | Sarvam chat (`sarvam-105b-conversations`), **streamed**, with a cyber-safety system prompt and the conversation history; offline playbooks if it fails |
| Speech to text | Browser Web Speech API | Sarvam `saaras:v4` (also works where the browser has no recognizer, e.g. Firefox) |
| Text to speech | Browser `speechSynthesis` (Telugu / Kannada voices missing on many phones) | Sarvam `bulbul:v3`, natural Hindi / Telugu / Kannada voices on every phone; browser voice as fallback |
| Translation | Not shown | Sarvam `mayura:v1`: your own words into English for the complaint; complaint and bank letter into your language |
| Complaint extraction | Deterministic parser | Parser + LLM fills only the gaps (never overwrites) |

```bash
cp .env.example .env      # then paste SARVAM_API_KEY=... (git-ignored)
npm run sarvam:check      # one test call; the key is never printed
docker compose up --build # or npm start
```

`ANTHROPIC_API_KEY` is also supported for the chat and extraction (used only when no Sarvam key is set). Optional overrides: `SARVAM_STT_MODEL`, `SARVAM_LLM_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_SPEAKER`, `SARVAM_TRANSLATE_MODEL`. The server reads keys from the environment only, never logs or returns them, and does not store audio or text.

---

## Architecture

```
Browser (Preact via React-compat, TypeScript, Tailwind)
 ├─ src/lib/assist/      offline assistant: tokenizer + BM25 (typo / inflection matching), composer,
 │                       danger detection, no-repeat bookkeeping; lazy-loaded after first paint
 ├─ src/data/playbooks/  55 playbooks (multilingual + romanized keywords), shared steps and questions (4 core languages inline, 7 more in src/locales)
 ├─ src/lib/extract/     deterministic complaint parser (no network)
 │                       normalize → mask secrets → SMS? → UPI → UTR → phone → account → time → bank → fraud type → amount
 ├─ src/lib/flow.ts      complaint state machine: idle → listening → extracting → asking(field) → sms_optional → review → result
 ├─ src/lib/generate/    complaint, 1930 call script (11 languages), bank letter
 ├─ src/lib/speech.ts    Web Speech in/out; Sarvam recorder (/api/stt) and voice (/api/tts) with browser fallback
 ├─ src/lib/translate.ts Sarvam translation client (masked, cached, best-effort)
 └─ localStorage         language, theme, conversation, complaint, ack number, checklist

Node / Express (server/), single container on :8080
 ├─ static files (gzip, immutable asset caching, service worker + precache list)
 ├─ GET  /api/health     { aiAvailable, aiProvider, sttAvailable, ttsAvailable, translateAvailable, message, sarvam }
 ├─ POST /api/assist     server-sent events: Sarvam chat stream (or Claude) | no key → "AI key not set"
 ├─ POST /api/stt        Sarvam saaras:v4                                   | no key → "Sarvam key not set"
 ├─ POST /api/tts        Sarvam bulbul:v3 (mp3, long text split)             | no key → "Sarvam key not set"
 ├─ POST /api/translate  Sarvam mayura:v1 (long text split)                  | no key → "Sarvam key not set"
 ├─ POST /api/chat       complaint-builder LLM turn (fills gaps only)
 └─ POST /api/extract    LLM extraction (fills gaps only)
```

Design choices:

- **Deterministic first.** Both the assistant and the complaint parser work with zero keys and zero network. AI is an upgrade, never a dependency.
- **Retrieval built for messy speech.** Unicode-aware tokens for Devanagari / Telugu / Kannada, stopwords in all four languages, typo snapping (edit distance with transpositions: "phnoe", "whatsap"), prefix matching for Indic inflections, phrase bonuses ("collect request", "paise kat gaye"), and a rule that a second problem needs its own evidence, so "WhatsApp hacked" does not also trigger "Instagram hacked".
- **Shared step library.** Playbooks point to ~70 steps and ~25 questions written once in each language, so combined answers never list a step twice and every language says the same thing.
- **Each found value is blanked out** before the next extractor runs, so a phone number or UTR can never be misread as the amount.
- **Performance for cheap phones**: Preact compat runtime, inlined CSS, a language-aware static first-paint shell, and lazy chunks for the assistant engine and the result screen (68 KB gzipped JS on first load).

### Design system

- **Type:** Manrope (headings, buttons, key numbers) and Inter (reading text) for Latin, self-hosted, Latin subset only. Indic text falls through the same stack to Ek Type's [Anek](https://github.com/EkType/Anek) (reading) and [Baloo 2 / Tammudu 2 / Tamma 2](https://github.com/EkType/Baloo2) (headings), each loaded per script by `unicode-range`. Indic text gets extra line height for matras and conjuncts. Balanced headings, `text-wrap: pretty` paragraphs, tabular numbers for amounts and UTRs.
- **Light and dark themes:** follows the phone by default; a labelled Phone / Dark / Light choice on the home screen is remembered on the device. Set before first paint (no flash). Contrast is AA in both.
- **Palette:** charcoal `#18191A` (header, hero, dark theme) and rust `#87482D` (mic, buttons, links; 7:1 on white) on a warm neutral `#F3F2EF` page, with warm stone greys. The hero is the one bold element: charcoal with a rust and amber "golden hour" glow. Green for collected details, amber for attention, bright red only for "Call 1930" and danger.
- **A real website, the same on every device:** one sticky header (logo, page links, sound, text size, language, Call 1930; a menu on phones), the trust strip, then the page. The home page is the tool itself: a hero that states the problem, the voice card with the mic, the golden-hour band, then stats, how it works, what you get, the 11-language wall, safety and FAQ, and a footer with 1930 / 112 / cybercrime.gov.in. Five more pages explain the project: **/problem**, **/why-voice**, **/who-its-for**, **/demo** (one sample per language) and **/demo-video**. Phones get one column, laptops the same sections laid out wider.
- **11 languages:** Hindi, Telugu, Kannada and English are hand-written. Tamil and Malayalam were drafted with Sarvam AI (`mayura:v1`) and checked automatically (placeholders, numbers, URLs), with known slips fixed. Marathi, Bengali, Gujarati, Punjabi and Odia are AI-assisted drafts. None of the seven has been reviewed by native speakers yet; the site says so. The product name is written **"Saathi"** in Latin letters in every language, like the logo: in Telugu, Kannada, Odia and other scripts the letters for "th" and "dh" look alike, so the local spelling was read as "saadhi". Voices still get the local spelling, so the name is pronounced right (`spokenName` in `src/lib/speech.ts`, guarded by `src/tests/brand.test.ts`). Each loads only when chosen. See `scripts/i18n/README.md`. The content pages are in English for now and say so in the chosen language.
- **Friendly for older users:** text-size button (100% / 115% / 130%), 44 px+ touch targets, one question at a time, press and focus states on every control, and `prefers-reduced-motion` respected.

### Project layout

```
src/data/playbooks/ index.ts (55 playbooks), steps.ts, questions.ts
src/lib/assist/     index.ts (engine), bm25.ts, details.ts, text.ts (reply templates), ai.ts (stream client), state.ts
src/lib/extract/    amount, utr, upi, phone, bank, time, fraudType, sms, mask, normalize, numbers
src/lib/            flow.ts, i18n.ts (UI text: en/hi/te/kn inline), route.ts (website pages), speech.ts, translate.ts, storage.ts, samples.ts
src/locales/        ta, ml, mr, bn, gu, pa, or: one lazily loaded file per language (see scripts/i18n/README.md)
src/lib/generate/   complaint.ts, script.ts, bankLetter.ts
src/components/     AssistBubble, ComposerDock, MicButton, FieldChecklist, ChatBubble, ResultScreen, ComplaintCard,
                    CallScript, BankLetter, TranslateToggle, ThemeToggle, AckTracker, LanguagePicker,
                    SidePanel (desktop explainer) + ProblemCard (phone / tablet home), ...
src/tests/          assistant fixtures (119 utterances + multi-problem + unknown), complaint fixtures (55 utterances,
                    12 bank SMS), extract, flow, generate, storage, clients tests
server/             Express app, Sarvam client, assistant prompt + stream, tests (Sarvam mocked)
e2e/                Playwright (fake SpeechRecognition drives the real voice pipeline)
docs/               pitch deck (md + pdf), demo video script, screenshots
```

---

## Quality checks

| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | **664 passing** (96.7% line coverage): off-script stress test (300+ random mixed-language conversations and complaint flows: no crash, no repeated reply, no OTP or card number in any output); 119 assistant utterances in 4 languages with typos, multi-problem and unknown inputs, single-problem messages stay single (no unrelated second playbook); replies differ by problem; no repeated replies, steps or questions; 112 escalation; OTP / card masking; 55 complaint utterances + 12 SMS formats field by field; complaint extraction in all 11 languages (bank names, number words, night / yesterday / clock words in every script) and the portal-format complaint; greetings, thanks and common questions (what is UTR, will I get my money back) answered in 11 languages; the call companion recognising what the 1930 officer asks in 11 scripts, and refusing OTP questions; the cybercrime.gov.in field layout; Sarvam STT / TTS / translate / streaming chat with mocked API; "key not set" paths; golden-hour timer, digit-by-digit reading and share text; all 11 languages: every UI string present with its placeholders, steps and questions in the right script, each sample story parsed, the 1930 script, time labels, script detection, native digits and number words |
| Coverage | `npm run coverage` | 96.0% lines |
| E2E (Chromium) | `npm run e2e` | **133 passing**: every language on a 320 px phone (real mobile emulation) at 130% text never makes the page wider than the screen, and the page cannot pan sideways or open zoomed out even if one element is too wide; 6 different problems + unknown input in the assistant, AI-mode streaming and fallback, money → complaint hand-off, 112 escalation, Telugu replies, chat survives reload, theme choice, Hindi / Telugu / Kannada samples, voice flow, typing, skip, correction, copy, `tel:1930`, ack persists, offline after first visit, mic denied, 360 / 768 / 1280 px, every language at 360 px and 1.5x text, "Why Saathi?" card above the mic on phones, golden-hour timer, send to family (share sheet and WhatsApp fallback), call coach (keyboard, focus, 360 px fit), call companion (officer's question answered, OTP warning, tap tiles) and the send kit, the in-app start-over sheet (Escape, backdrop, focus return), the website pages (each page loads with its sections, nav without reload, phone menu, demo samples in 11 languages, demo video served, unknown paths go home), every one of the 11 languages at 360 px and 1.5x text with the problem headline above the mic |
| Types + lint | `npm run typecheck && npm run lint` | clean |
| Lighthouse (mobile) | `npx lighthouse` against `npm start` | 30 Nov, Lighthouse 13.6, default mobile settings (simulated slow 4G, 4x CPU), full website with 11 languages: Accessibility 100, Best practices 100, SEO 100; Performance 96, 86, 97, 90, 84 over 5 runs (median 90; first paint 0.6 s, LCP 0.6 s in most runs, total blocking time 190–540 ms, CLS 0). How: below-the-fold sections render in small idle steps (or at once on the first scroll / tap / key), the hero shows the current language chip first and the other ten at the first idle moment, the offline engine loads on first interaction instead of a timer, the Latin fonts and the chosen language's script fonts are preloaded, and language names use system fonts. |
| No keys | `npm ci && npm run build && npm start` on a clean clone, no env vars | starts; `/api/health` ok; assistant, complaint and all `/api/*` "key not set" answers verified |

Test hooks: `?demo=1` exposes `window.__saathi.ask(text)` (assistant) and `window.__saathi.feed(text)` (complaint builder) and opens the typing box; `?tool=complaint` opens the complaint builder; `?sample=hi|te|kn|en` runs a sample on load; `?fast=1` speeds things up; `?mute=1` turns off speech; `?nomic=1` simulates a browser without speech recognition.

---

## Deploying

Saathi is a single Node service, so any container host works:

- **Render / Railway / Fly.io**: deploy from this repo with the included `Dockerfile` (port 8080, health check `/api/health`). `render.yaml` is included for one-click Render blueprints.
- No environment variables are required. Add `SARVAM_API_KEY` as a secret in the host's dashboard to turn on AI mode.

Live link: **https://golden-hour-fraud-saathi.vercel.app** (static build on Vercel). It runs in offline mode: the on-device assistant, parser and browser speech, with no keys. The `/api` routes (Sarvam speech, translation and AI chat) are not deployed there, so the badge shows "Offline mode"; run the Docker image for the full server.

Other scripts: `npm run screenshots` (README images), `npm run deck:pdf` (pitch deck PDF), `npm run demo:record` (walkthrough video), `npm run video:voice`, `video:record` and `video:mux` (the narrated how-to MP4, see [docs/video/README.md](docs/video/README.md)), `npm run icons` (PWA icons). Each takes the server URL as an argument where relevant.

## Limitations

- Saathi **cannot freeze money or file complaints**. It prepares information and guidance only; reporting happens on 1930 and cybercrime.gov.in.
- The offline assistant is retrieval over written playbooks, not a language model: unusual phrasing may get the triage questions first. Its advice is general guidance, not legal advice.
- AI replies can still be wrong; they are labelled, constrained to official numbers, and the offline guidance remains available.
- Browser speech recognition quality varies by device. Chrome on Android sends audio to Google's speech service (the browser's behaviour, not Saathi's). Without a Sarvam key, Firefox and some iOS browsers have no recognition, so Saathi falls back to typing.
- Without a Sarvam key, Telugu and Kannada read-aloud voices are missing on some devices. The app says so and the browser falls back to its default voice.
- Bank and operator helpline numbers are deliberately not hard-coded. Users are pointed to the number on their card, bill or official app.

## Docs

- [Pitch deck (Markdown)](docs/pitch-deck.md) · [PDF](docs/pitch-deck.pdf)
- [Demo video script](docs/demo-script.md)
- [How-to video: how it is made, YouTube upload kit](docs/video/README.md)
- [Definition of Done report](docs/definition-of-done.md)

License: MIT
