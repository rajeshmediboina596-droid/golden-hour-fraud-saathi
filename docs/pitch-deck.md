# Golden-Hour Fraud Saathi

**We prepare the complaint so the 1930 call succeeds the first time.**

Voice-first cyber-safety assistant in 11 languages: Hindi, Telugu, Kannada, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English. Works with no API key and fully offline; Sarvam AI makes it sound and understand like a native speaker when a key is set.

Wispr Flow x Scaler, Build for Bharat, Round 2 · Theme: Public infrastructure and civic services

---

## 1. Problem and solution

### The problem: the first minutes decide everything

- When money is stolen by a UPI scam or a fake "bank call", it can usually be **frozen only if the victim reports within minutes** on the **1930 helpline** or **cybercrime.gov.in**, with exact transaction details.
- India's cybercrime portal recorded **over 24 lakh financial-fraud complaints in 2025**, with **₹22,495 crore** reported lost. That is roughly **6,600 complaints every day**.
- Fast reporting works: by 30 June 2026 the 1930 system had **saved ₹11,158 crore across 32.80 lakh complaints**.
- But in panic, victims (often elderly, often not comfortable with English) **cannot find the UTR**, forget the fraudster's **UPI ID or number**, mix up the **time and bank**, and cannot fill an English web form. Every lost minute lowers the chance of recovery.

### The solution: Saathi

1. **Listen**: the victim taps one big button and says what happened, in their own language, in any order. Any cyber-safety problem: money gone, phone stolen, WhatsApp hacked, blackmail, loan-app harassment, a "CBI officer" on video call, or "I don't know what happened".
2. **Understand and guide**: Saathi works out the actual problem (55 playbooks offline, or Sarvam AI), quotes the person's own details back, and gives the next steps in order: **protect first, report second**. Two problems in one sentence become one prioritised list. Threats go straight to **112**.
3. **Ask only what is missing**: one short question at a time, spoken aloud.
4. **Prepare the complaint** when money is involved: amount, bank, time, fraud type, fraudster phone or UPI ID and UTR (paste the bank SMS and the UTR is found automatically). The result is a ready English complaint for the portal (with the victim's own words translated), a **"say this when they answer" script for the 1930 call in the victim's language**, a **bank block-request letter**, one-tap **Call 1930**, a **golden-hour timer** ("money taken 12 minutes ago: call now"), a large-text **call coach** that reads the UTR digit by digit, **Send to family** so a relative can make the call, and an acknowledgement tracker.

![Assistant reply in Hindi](screenshots/09-assistant-hindi.png)

---

## 2. Who it is for

- **Primary: victims in the first minutes after fraud.** Especially elderly people, regional-language speakers and first-time smartphone users, who struggle most with English forms and transaction jargon.
- **Secondary: family members** helping a parent or grandparent report.
- **Size of the need**: about **6,600 financial-fraud complaints a day** nationally (24 lakh+ in 2025). Every one of those callers needs the same handful of details.
- **Wider audience**: India's several hundred million UPI users are all potential victims. Saathi is a link people can save *before* they need it (shared on WhatsApp, or a QR poster in a bank branch).

![One question at a time](screenshots/03-chat-question.png)

---

## 3. What it depends on, and what happens if that changes

| Dependency | Cost today | If it changes or stops |
|---|---|---|
| **Offline assistant + complaint parser** (our code: 55 playbooks, BM25 retrieval, rule-based extraction; UI, advice and call script in 11 languages) | Free, runs on the phone, works offline | No external dependency. This is the core and it always works, even with no key and no network. |
| **Sarvam AI** (optional, `SARVAM_API_KEY` on our server): speech-to-text `saaras:v4`, text-to-speech `bulbul:v3`, translation `mayura:v1`, chat `sarvam-105b-conversations` (streamed) | Pay per use; **off without a key** | The app shows **"Offline mode · AI key not set"** and falls back automatically: browser speech recognition, browser voice, offline playbooks, rule-based parser. No feature is lost; replies are less conversational and some phones lack Telugu / Kannada voices. Any failure mid-conversation also falls back. |
| Browser speech recognition and synthesis (Chrome / Android) | Free, no key | Used when there is no Sarvam key. Typing always works. Can swap to **Bhashini** or on-device speech models. |
| Claude (optional alternative LLM) | Pay per use | Used only if Sarvam is not configured; same fallbacks. |
| Hosting | One small container | Static files plus a tiny Node server; runs on any host, or offline in Docker. |

**Design principle:** the app must work fully with **zero API keys and zero personal-data storage**. AI is an upgrade, never a dependency, so costs can only go down. With AI on, only masked text (OTP and card numbers removed on the phone and again on the server) and the person's voice recording are sent, to Sarvam, for that moment only; nothing is stored.

---

## 4. Launch plan

**Pilot (months 0–3)**
- Partner with **cyber-awareness NGOs**, **senior-citizen associations** and **state cyber cells** for supervised pilots.
- Distribute a **WhatsApp-shareable link** and **QR posters in bank branches and post offices**: "Cheated? Scan before you call 1930."
- Run **bank customer-awareness campaigns** (the bank letter is already in the app).

**Scale (months 3–12)**
- Add an official **1930 deep link**, deepen the complaint parser for the seven newer languages (the UI, advice and call script already speak all 11), and add more Indian languages through the same i18n modules.
- Work with authorities toward **approved integrations**, for example pre-filled NCRP fields. Never a fake filing.

**Metrics we will track** (privacy-preserving, aggregate, opt-in only)
- **Time to complete a complaint** (target: under 3 minutes, sample flow under 30 seconds)
- **Share of 1930 calls with all key details on the first try** (target: 90%+)
- Share of users who save an acknowledgement number

---

## 5. Risks and trust

| Risk | Mitigation |
|---|---|
| Fraudsters build fake "fraud-help" apps to steal OTPs | Saathi **never asks for OTP, PIN, CVV or password**, **masks** them if spoken, and says so in a permanent banner. Open source, so anyone can verify. |
| Users think Saathi files the complaint | Clear notice on every result: **"Final reporting must be completed on 1930 or cybercrime.gov.in."** No fake submission anywhere. |
| Personal data leaks | **Nothing stored on a server**: no accounts, no analytics, localStorage only, one-tap delete. AI mode is opt-in and sends only masked text. |
| Wrong details extracted | Every field is visible and **editable**; a live checklist shows what was understood; missing items are marked, never invented. |
| Speech not available on the device | Text fallback with a kind message; the same pipeline handles typing. With a Sarvam key, server speech-to-text gives a mic even where the browser has none. |
| AI gives wrong or invented advice | AI replies may only contain official numbers (1930, 112, 1098, 181, 14416, 1915), are labelled "Written by AI, check before acting", and every reply reminds people to verify numbers on .gov.in sites. The offline playbooks are reviewed text. |

**Limitations:** Saathi cannot freeze money or file complaints. It prepares accurate information so the official channels can act faster.

---

## 6. Impact and success metrics

- **Under 3 minutes** from "I was cheated" to a complete complaint and call script (the sample flow finishes in about 30 seconds).
- **90%+ of 1930 calls** with amount, time, bank, UTR and fraudster ID on the first try.
- **Faster reporting means more money frozen.** The 1930 system already shows that speed saves crores; Saathi removes the "I can't find the details" delay.
- **Inclusion**: the same help in Hindi, Telugu, Kannada, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English, by voice, for people who cannot use an English form.

![Result screen: complaint, 1930 script, bank letter](screenshots/05-result-top.png)

### Built and tested

- 440 unit tests: 119 assistant utterances in 4 languages (with typos), multi-problem and unknown inputs, one problem in gives one answer out, "never the same reply twice", 55 complaint utterances and 12 bank-SMS formats, Sarvam speech / voice / translation / streaming chat with a mocked API; ~98% coverage
- 127 end-to-end browser tests (including every language on a small phone with large text): 6 different problems plus an unknown one, AI streaming and fallback, money → complaint hand-off, all three Indian-language samples, voice, typing, offline after the first visit, light and dark themes, 360 px at 1.5x text, golden-hour timer, send to family, call coach
- Lighthouse mobile: Accessibility 100 (contrast passes in light and dark), Best practices 100, SEO 100, Performance 84–97 (median 90)
- A narrated how-to video (2 min 41 s, voice-over and captions) on the website's demo-video page
- Starts on a clean clone with no keys

**Saathi: we prepare the complaint so the 1930 call succeeds the first time.**

---

*Sources for statistics:* 2025 complaint and loss figures as reported from MHA's reply in Parliament ([Free Press Journal](https://www.freepressjournal.in/amp/mumbai/over-24-lakh-cyber-complaints-22495-crore-fraud-reported-in-2025)); ₹11,158 crore saved across 32.80 lakh complaints till 30 June 2026 per I4C / MHA ([Outlook Money](https://www.outlookmoney.com/retirement/cyber-fraud-rs-11158-crore-saved-across-328-million-complaints-how-to-report-financial-fraud-on-cybercrime-portal), [Sarkaritel](https://www.sarkaritel.com/?p=413729)). Please re-check against the primary PIB / Rajya Sabha records before final submission.
