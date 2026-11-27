# Golden-Hour Fraud Saathi

**We prepare the complaint so the 1930 call succeeds the first time.**

Voice-first, works in Hindi · తెలుగు · ಕನ್ನಡ · English, no API key needed, nothing leaves the phone.

Wispr Flow x Scaler, Build for Bharat, Round 2 · Theme: Public infrastructure and civic services

---

## 1. Problem and solution

### The problem: the first minutes decide everything

- When money is stolen by a UPI scam or a fake "bank call", it can usually be **frozen only if the victim reports within minutes** on the **1930 helpline** or **cybercrime.gov.in**, with exact transaction details.
- India's cybercrime portal recorded **over 24 lakh financial-fraud complaints in 2025**, with **₹22,495 crore** reported lost. That is roughly **6,600 complaints every day**.
- Fast reporting works: by 30 June 2026 the 1930 system had **saved ₹11,158 crore across 32.80 lakh complaints**.
- But in panic, victims (often elderly, often not comfortable with English) **cannot find the UTR**, forget the fraudster's **UPI ID or number**, mix up the **time and bank**, and cannot fill an English web form. Every lost minute lowers the chance of recovery.

### The solution: Saathi

1. **Listen**: the victim taps one big button and speaks in their own language, in any order.
2. **Structure**: Saathi pulls out amount, bank, time, fraud type, fraudster phone or UPI ID, and UTR, and ticks them off on a live checklist.
3. **Ask only what is missing**: one short question at a time, spoken aloud, with tap-chips. Paste the bank SMS and the UTR is found automatically.
4. **Report**: a ready English complaint for the portal, a **"say this when they answer" script for the 1930 call in the victim's language**, a **bank block-request letter**, one-tap **Call 1930**, and an acknowledgement tracker.

![Home screen in Hindi](screenshots/01-home-hindi.png)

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
| Browser speech recognition (Chrome / Android) | Free, no key | The typing path is always available, and the full flow works by typing. Can swap to **Bhashini** or on-device speech models. |
| Browser speech synthesis (read-aloud) | Free | Everything is also shown as text; read-aloud is a bonus. |
| Deterministic parser (our code) | Free, offline | No external dependency. This is the core and it always works. |
| Optional LLM (Claude) for harder sentences | Pay per use, **off by default** | Without a key the app says "AI key not set" and uses the parser. No feature is lost. |
| Hosting | One small container | Static files plus a tiny Node server; it runs on any host, or offline in Docker. |

**Design principle:** the app must work fully with **zero API keys and zero personal-data storage**. Costs can only go down.

---

## 4. Launch plan

**Pilot (months 0–3)**
- Partner with **cyber-awareness NGOs**, **senior-citizen associations** and **state cyber cells** for supervised pilots.
- Distribute a **WhatsApp-shareable link** and **QR posters in bank branches and post offices**: "Cheated? Scan before you call 1930."
- Run **bank customer-awareness campaigns** (the bank letter is already in the app).

**Scale (months 3–12)**
- Add an official **1930 deep link** and more languages (Tamil, Marathi, Bengali) through the same i18n and parser modules.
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
| Speech not available on the device | Text fallback with a kind message; the same pipeline handles typing. |

**Limitations:** Saathi cannot freeze money or file complaints. It prepares accurate information so the official channels can act faster.

---

## 6. Impact and success metrics

- **Under 3 minutes** from "I was cheated" to a complete complaint and call script (the sample flow finishes in about 30 seconds).
- **90%+ of 1930 calls** with amount, time, bank, UTR and fraudster ID on the first try.
- **Faster reporting means more money frozen.** The 1930 system already shows that speed saves crores; Saathi removes the "I can't find the details" delay.
- **Inclusion**: the same help in Hindi, Telugu, Kannada and English, by voice, for people who cannot use an English form.

![Result screen: complaint, 1930 script, bank letter](screenshots/05-result-top.png)

### Built and tested

- 121 unit tests (54 real-world utterances, 12 bank-SMS formats), ~98% coverage of the core library
- 26 end-to-end browser tests (all three Indian-language samples, voice, typing, skip, correction, copy, mic denied)
- Lighthouse mobile: Accessibility 100, Performance median 86
- `docker compose up` on a clean clone with no keys

**Saathi: we prepare the complaint so the 1930 call succeeds the first time.**

---

*Sources for statistics:* 2025 complaint and loss figures as reported from MHA's reply in Parliament ([Free Press Journal](https://www.freepressjournal.in/amp/mumbai/over-24-lakh-cyber-complaints-22495-crore-fraud-reported-in-2025)); ₹11,158 crore saved across 32.80 lakh complaints till 30 June 2026 per I4C / MHA ([Outlook Money](https://www.outlookmoney.com/retirement/cyber-fraud-rs-11158-crore-saved-across-328-million-complaints-how-to-report-financial-fraud-on-cybercrime-portal), [Sarkaritel](https://www.sarkaritel.com/?p=413729)). Please re-check against the primary PIB / Rajya Sabha records before final submission.
