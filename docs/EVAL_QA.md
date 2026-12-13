# Questions mentors and the jury are likely to ask, with honest answers

Every answer below is limited to what is in the code and what was measured. Where the answer is "not done" or "not measured", it says so. Details and versions: [`TECH_SUMMARY.md`](TECH_SUMMARY.md).

---

## The idea and the problem

**Q: What does Saathi do in one sentence?**
It listens (or reads typing) in 11 Indian languages, tells the person what to do first for their kind of cyber problem, and, when money was lost, prepares the details, a script and a letter so the 1930 call and the portal form go quickly.

**Q: Does it file the complaint or call 1930 for the user?**
No. There is no code that submits to cybercrime.gov.in or places a call. This is deliberate: the portal needs the victim's own OTP login and captcha, and the 1930 officer must speak to the account holder. Saathi prepares the information; the person calls (`tel:1930`) and files on the official portal. The result screen and a permanent banner say so.

**Q: Why not just let the user type into ChatGPT or call the bank?**
The product's own comparison (in `docs/pitch/pitch-deck.md`): 1930 and the portal expect the details ready; the bank only helps on its own side; general chatbots need typing and an account, can invent phone numbers, and give no structured complaint. In our code: the assistant may only name six official numbers, masks OTPs and card numbers, and produces the complaint in the portal's field order. We have not run a side-by-side test against other products, so we make no measured claim of being better.

**Q: How do you know the problem is real?**
The figures used are from public reporting (MHA reply in Rajya Sabha, Feb 2026: 24,02,579 financial-fraud complaints in 2025, ₹22,495 crore; I4C/MHA: ₹11,158 crore saved across 32.80 lakh complaints to 30 June 2026), cited in the pitch deck and project document. We did not run our own user research.

**Q: Have real victims used it?**
No. It has been tested by automated tests and by our own off-script audits. There has been no pilot. The launch plan (NGOs, senior-citizen groups, bank awareness campaigns) is a plan, not something done.

---

## Voice

**Q: Is it really voice-first?**
Yes for input: the mic is the primary control on the home screen and in the complaint flow, and the assistant speaks replies aloud (browser voice, or Sarvam voice when a key works). Typing is a fallback, not the main path.

**Q: How does speech recognition work?**
By default the browser's Web Speech API (Chrome and Edge, needs internet), with the language set per UI language (for example `hi-IN`, `te-IN`, `kn-IN`). Chrome and Edge end a session after a pause, so `src/lib/speech.ts` restarts it automatically, keeps what was already heard, and stops after about 5 seconds of silence (up to 2 minutes). If a Sarvam key works and AI assist is on, audio is recorded in 25-second pieces and sent to Sarvam `saaras:v4` through our server.

**Q: How accurate is the voice recognition in Telugu, Kannada, etc.?**
We have not measured it. Automated tests use a fake recognizer to test the pipeline. In real Chrome and Edge the recognizer starts for all 11 locales, which shows they are accepted, not how accurate they are. Accuracy is whatever the browser's (or Sarvam's) service provides.

**Q: Which languages speak the answer back?**
It depends on the device's installed voices (or Sarvam voice when a key works). If a device has voices but none for the language, Saathi stays silent and shows text rather than reading it in an English voice. On our development laptop only English voices were installed, so we did not hear Indian-language replies spoken end to end there.

**Q: Does voice work offline?**
No. Browser recognition needs internet. Offline, the mic button says so and the text box takes over. Everything else (assistant, complaint, script, letter) works offline after the first visit.

**Q: What happens if the mic is denied or the browser has no speech recognition?**
A kind message appears ("We couldn't use your microphone. You can type instead.") and the same flow works by typing. This is covered by end-to-end tests and was checked on the live site.

**Q: Where is voice used beyond the first message?**
The complaint builder asks its questions aloud and takes spoken answers; the **call coach** reads the 1930 script line by line and reads the UTR and phone numbers digit by digit; the **call companion** listens to the officer during the call and shows the answer to the question asked.

---

## The AI and the models

**Q: Which AI do you use?**
Optional and server-side only: Sarvam AI (`saaras:v4` speech to text, `bulbul:v3` voice, `mayura:v1` translation, `sarvam-105b-conversations` chat), or Anthropic Claude as an alternative chat/extraction model if there is no working Sarvam key. Browser speech is used otherwise. See section 4 of `TECH_SUMMARY.md`.

**Q: Does it work without any AI key?**
Yes, completely. With no key the assistant is the on-device engine, the complaint parser is rule-based, and with no key nothing about AI is shown. `docker compose up` needs no `.env`. This is tested (no-key paths in server tests and end-to-end).

**Q: Is the live site running AI?**
No, not currently. The live Vercel project has no `SARVAM_API_KEY`, and our Sarvam key returned HTTP 402 (no credits) at the last check. So the live site runs in offline mode. The AI paths are covered by tests with mocked Sarvam responses and were exercised earlier, but we have not shown a successful live Sarvam call since the credits ran out.

**Q: Isn't the offline assistant just canned text?**
It is written content, selected by ranking. It scores the user's words against 55 playbooks with BM25 (keywords in English, Hindi, Telugu, Kannada, plus romanised spellings and, for the other seven languages, script and romanised keywords for 16 playbooks), tolerates typos and word endings, and composes a reply from shared step and question libraries. It quotes the person's own details back, handles several problems in one message as one prioritised list, and never repeats a reply, step or question in a conversation. It is not a language model, and it can misclassify unusual phrasing.

**Q: What stops the AI from making things up?**
Three layers in the code: the system prompt (`server/assist.ts`) forbids inventing phone numbers, websites or laws, forbids claiming to file or freeze anything, and allows only 1930, 112, 1098, 181, 14416 and 1915; AI replies are labelled "Written by AI, check before acting"; and the offline guidance is always there as a fallback. We do not run an automatic check that rejects a reply that contains another phone number, so the prompt is the control. AI replies can still be wrong.

**Q: What if the AI is slow or fails?**
In AI mode the on-device engine first classifies the message, then the stream from the server is used only if it starts within 12 seconds and does not stall for more than 20. On any error, timeout or incomplete stream, the offline reply is shown instead. If Sarvam answers 402 or 401/403, the server remembers it for 5 minutes and stops calling.

**Q: What does the AI see?**
Masked text only: OTP-like and card-like numbers are replaced with `••••••` on the phone and again on the server before anything is forwarded, and the server accepts only small bodies (16 KB JSON, 3 MB audio). AI features run only when the server has a working key and the user keeps AI assist on. Audio sent to Sarvam for speech recognition cannot be masked, because it is audio; that is a real limit of that path.

---

## Safety, privacy and trust

**Q: What if the user says an OTP out loud or pastes a card number?**
It is masked as `••••••` as soon as it is read, a note says it was hidden, and it is excluded from the chat text, the complaint, the call scripts, the bank letter, stored data, translation, voice and AI requests. Tests feed OTPs, PINs, CVVs and card numbers through every output, plus a seeded stress test of 300+ random conversations that checks no OTP or card number appears anywhere. The assistant also tells people never to share an OTP, and the call companion shows a warning instead of a value if anyone, including the person on the phone, asks for an OTP, PIN or password.

**Q: Where is user data stored?**
On the device only (`localStorage`: language, theme, conversation, complaint in progress, acknowledgement number, settings). There are no accounts, no database and no analytics code, and nothing is written to server storage. The privacy note has a "Delete saved data" button. The server forwards text to Sarvam or Anthropic only when AI mode is on.

**Q: Could a scammer copy this and pretend to be a fraud-help app?**
Yes, anyone can build a fake. The pitch addresses it by design choices that are in the code: the app never asks for an OTP, PIN or password, never fakes filing, stores nothing on a server, and is open source with an MIT license. We do not have a verification or signing scheme for the real app beyond the public repository and the live link.

**Q: Is the advice legally or medically safe?**
It is general guidance, not legal advice, and says so in the documentation. For threats to safety it leads with 112, and self-harm wording leads with 112 and Tele-MANAS 14416. Bank and operator helpline numbers are deliberately not stored; people are told to use the number on their card or in the official app.

---

## Languages

**Q: Do all 11 languages really work?**
All 11 have UI text, assistant replies, call scripts and complaint extraction with tests. They are not equal. Hindi, Telugu, Kannada and English are hand-written by us. Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi and Odia are machine-translated (Sarvam `mayura:v1` and AI-assisted drafts), checked automatically for placeholders, numbers and URLs, and **not reviewed by native speakers**. They are tagged "Beta" in the interface. Some wording errors in Tamil and Malayalam were found and fixed by reading; there may be more.

**Q: Does it understand Hinglish or mixed speech?**
Yes for the cases in the tests: keywords include romanised Hindi, Telugu and Kannada (for example "paise kat gaye"), and typos are tolerated (for example "mi phne stln yestrday" is read as a stolen phone). Coverage is by keyword lists, so unseen phrasing can be missed.

**Q: Why is the product name always in Latin letters?**
In several scripts the letters for "th" and "dh" look alike, and the local spelling was read as "saadhi". A test (`brand.test.ts`) guards this; voices still get the local spelling so the name is pronounced right.

---

## The complaint pipeline

**Q: What does the complaint contain, and in what format?**
Sections follow the cybercrime.gov.in order: incident (category, suggested sub-category, date and time), transaction (bank with account ending, UTR, transaction date, amount), suspect (mobile, UPI ID, beneficiary name), description, and a complainant block with placeholders (`[Your name]`, `[Your mobile]`, `[Your account number]`, `[Your address]`) that the person fills in themselves; Saathi never asks for or stores those. Missing items say "Not available"; nothing is invented. Dates are DD-MM-YYYY. The sub-category is a suggestion chosen from how the money moved, from the portal's list (UPI Related Frauds; Fraud Call/Vishing; Internet Banking Related Fraud; Debit/Credit Card Fraud/Sim Swap Fraud; E-Wallet Related Fraud). We built this from the portal's category names; the official form can change.

**Q: How accurate is the extraction?**
There is a fixed test set: 55 spoken stories and 12 bank-SMS formats (SBI, HDFC, ICICI, Axis, Kotak, PNB, BoB, Canara, Union, Paytm, IPPB and similar) asserted field by field, plus extraction tests in all 11 languages, all passing. That is a regression test set we wrote, not an accuracy score on unseen real speech, so we do not quote a percentage.

**Q: What are the minimum details, and can the user skip?**
Amount, time and bank are required; fraud type, fraudster phone or UPI ID and UTR are asked but can be skipped ("I don't have it"). One question at a time; corrections like "no, it was 25,000" work. Details are never asked twice.

**Q: What does the call companion actually do?**
During the 1930 call on speaker, it listens (continuous recognition with a short silence window), works out which detail the officer is asking for (UTR, amount, time, bank, account, fraudster phone or UPI ID, who received the money, what happened) in all 11 scripts and romanised speech, and shows that value large with a "Read it out" button. For OTP/PIN/password it shows a warning; for the person's own name or address it tells them to answer themselves. It cannot hear the officer well on the same phone that is making the call, because the browser usually does not give the mic during a call; tap tiles are the fallback. It is tested with a fake recognizer, not with a real 1930 officer.

**Q: What is the "golden-hour timer"?**
It shows how long ago the money was taken ("about 12 minutes ago: call 1930 now"), counted from the time in the story. It is hidden when the time is only a date or in the future, and never says "too late" (`src/lib/golden.ts`). The "golden hour" idea itself comes from the 1930 system's emphasis on fast reporting; we do not claim a precise recovery rate.

---

## Engineering quality

**Q: How is it tested?**
700 unit and server tests (97.3% line coverage in `src/lib`) and 134 browser tests, all passing on 13 Dec; typecheck and lint clean. Browser tests include every language on a 320 px phone at large text, a fake speech recognizer driving the real voice pipeline, offline after first visit, mic denied, the call companion and the send kit.

**Q: What did you check on the live site?**
On 12 Dec: 30 off-script inputs (English, Hindi, Telugu, Kannada, typos, nonsense, greetings, emotional messages, mixed problems, OTP and card numbers) gave 30 distinct replies with secrets masked; eight misreads were found and fixed and re-checked live. Offline fallback, mic denied, call/copy/portal buttons and acknowledgement persistence were verified. Lighthouse mobile on the live site: accessibility 100, best practices 100, SEO 100, performance 93–97 (three runs).

**Q: Performance on cheap phones?**
Preact instead of React at runtime, inlined CSS, lazy-loaded assistant engine and result screen, per-script font loading, and a service worker for repeat visits. The Lighthouse figures above are simulated slow-4G mobile. We have not tested on a range of physical low-end phones.

**Q: Can it scale?**
The server is stateless and stores nothing, so it can run as several copies, and the Vercel deployment runs it as a serverless function. Most work (assistant, parser, generators) runs on the user's phone, so server load is only the optional AI calls. The server rate limits per client address (60 requests a minute) and caps AI calls per address (150) and in total (5000) per day; over the limit it answers 429 and the app falls back to the offline engine. On Vercel the counters are per serverless instance. We have not load-tested it.

**Q: What does it cost to run?**
With no key, only hosting for a small container or a Vercel project; no per-user cost. With Sarvam on, it is pay-per-use for speech, translation and chat; we have not modelled the per-complaint cost.

**Q: Does `docker compose up` really work with no setup?**
Yes: one container on port 8080, no `.env` needed, health check at `/api/health`. We re-ran it end to end on a clean clone of the `version-1.1` branch on 13 Dec with no `.env`: the page loads, `/api/health` is ok, `/api/extract` answers "AI key not set", the container reports healthy, and the rate limit answers 429 after 60 quick calls.

---

## Moat, market and what comes next

**Q: What is defensible?**
Honestly, mostly engineering depth and trust, not a patent: a rule-based Indic fraud-detail extractor that runs on the phone for free, 55 written playbooks that give safe answers with no AI, the portal-order complaint, and an open-source, no-storage design that a scam app cannot copy without giving up its own scam. Competitors with more money could build similar features; our edge is being focused, offline-capable and available now.

**Q: What if 1930 or the portal adds its own voice front end?**
The pitch's answer is that the engine and playbooks are open source and could plug into it. No such integration exists, and the code has no official API link to NCRP.

**Q: What are the main risks?**
Wrong or unclear advice (mitigated by written playbooks, labels, official numbers only); misclassification by the keyword engine; machine-translated language quality in seven languages; voice recognition quality depending on the browser; AI dependency (mitigated by full offline fallback); and a fake app imitating Saathi.

**Q: What would you build next?**
From the launch plan in the pitch (not yet built): native-speaker review of the seven Beta languages, an official 1930 deep link and approved integrations such as pre-filled portal fields, pilots with NGOs, senior-citizen groups and bank awareness campaigns, and more Indian languages.

**Q: What is still not working or not done?**
- Live AI mode (no key on Vercel, no Sarvam credits).
- No real-user pilot and no measured voice accuracy per language.
- Seven languages not reviewed by native speakers.
- Spoken Indian-language replies not verified on the development machine (device voices).
- Known misread: a landline typed with no space or hyphen ("08045678901") is read as a mobile with a 0 prefix.
- No load test; rate limits are per instance on Vercel.
