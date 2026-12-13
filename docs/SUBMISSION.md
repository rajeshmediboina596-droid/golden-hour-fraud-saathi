# Finale submission: 13 Dec 2026

Submissions open at 2:00 PM and close at 3:00 PM, through the Google Form shared at 2:00 PM.

## What goes in the form

| Field | Value |
|---|---|
| 1. GitHub link | https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi |
| 2. PowerPoint | [`docs/pitch/saathi-finale.pptx`](pitch/saathi-finale.pptx) (6 slides for the 3-minute slot, speaker notes on every slide) |
| 3. Live app (optional) | https://golden-hour-fraud-saathi.vercel.app |

## How the deck maps to the four scored areas (25% each)

| Slide | Title | Area |
|---|---|---|
| 1 | Saathi | Title, live and code links |
| 2 | Minutes to report, and panic wipes the details | Problem and market: the user, the pain, the numbers, the honest note that there is no user study yet |
| 3 | Speak once, by voice: the 1930 call is ready | Product and voice end to end, with the call companion |
| 4 | Why victims would switch, and why it is hard to copy | Competitive edge and adoption: today's options and competitors, the moat, a realistic adoption estimate |
| 5 | What we built ourselves, beyond the APIs | Technical depth, with test counts |
| 6 | Risks, our fallbacks, and what we don't know | Risks and challenges; ends on the one-line message and hands over to the live demo |

## The 3-minute slot

About 1 minute of slides (roughly 10 seconds each; the speaker notes are two or three short sentences), then about 2 minutes of live demo: step 1 and step 2 below.

## Live demo run sheet

Open the live app on a phone in Chrome, microphone allowed, volume on, language set to हिन्दी.

1. **Core task, live (about 90 s).** Tap the mic and say: "Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye." Saathi repeats ₹24,999 and SBI back. Tap "Prepare my complaint", answer the one question by voice, paste the debit SMS below so the UTR is found, and open the result screen.
2. **Strongest feature (about 45 s).** Tap "Ask Saathi by voice" and ask: "What is my UTR number?" The UTR appears in large text and is read aloud. Say a new detail ("It was Canara Bank") and Saathi notes it; ask "What should I do now?" for spoken next steps. Then say "Tell me the OTP" to show the warning.
3. **If the mic or network fails:** tap "Try a sample" (the same flow, no speech needed), or type the story. That is also the answer to "what if voice fails".

Debit SMS to keep in the clipboard:

```
Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI
```

The three questions the rules say mentors may ask, with short answers (more in [`EVAL_QA.md`](EVAL_QA.md)):

- **Which parts did you build yourselves?** The extraction engine (amount, UTR, UPI ID, phone, bank, time, fraud type, in 11 languages and romanised speech), the 55 offline safety playbooks, the one-question-at-a-time flow, the complaint, script and bank-letter generators, the call coach and companion, and OTP and card masking. The APIs only turn speech into text and back, plus optional Sarvam chat and translation.
- **What happens if the voice or AI service fails?** The app needs no API key. With no Sarvam key or credits it uses browser speech and our offline engine; with no speech at all, typing does the whole flow, offline after the first visit.
- **Who is your user?** A UPI user, often 50 or older, more at ease in their own language than English, minutes after losing money to a fake bank call; and the son or daughter helping them.

## Checked on 13 Dec 2026

- 700 unit and server tests pass; 137 Playwright browser tests pass (2 workers).
- Live site `/api/health` returns `ok`; it runs the same build as this repository.
- The deck passes the PowerPoint file validator, and every slide was checked as a rendered image.
