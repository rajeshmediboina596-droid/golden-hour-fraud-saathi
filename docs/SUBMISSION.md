# Finale submission: 13 Dec 2026

Submissions open at 2:00 PM and close at 3:00 PM, through the Google Form shared at 2:00 PM.

## What goes in the form

| Field | Value |
|---|---|
| 1. GitHub link | https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi |
| 2. PowerPoint | [`docs/pitch/saathi-finale.pptx`](pitch/saathi-finale.pptx) (11 slides, speaker notes on every slide) |
| 3. Live app (optional) | https://golden-hour-fraud-saathi.vercel.app |

## How the deck maps to the four scored areas (25% each)

| Area | Slides |
|---|---|
| Problem and market opportunity | 2 the user, 3 how often and the market size (with the honest note that there is no user study yet), 4 what Saathi does |
| Competitive edge and adoption potential | 5 how victims cope today and the competitors, 6 why switch, why voice, why hard to copy, 7 realistic adoption and metrics |
| Technical depth and relevance | 8 what we built on top of the APIs, with test counts, 9 the main task by voice end to end, in their language or Hinglish |
| Risks and challenges | 10 each risk with its fallback, and what we don't know yet |

Slide 11 closes with the one-line message and hands over to the live demo.

## Round 1: 4 minutes with a mentor (2 to 3 minutes demo, then Q&A)

Open the live app on a phone in Chrome, microphone allowed, volume on, language set to हिन्दी.

1. **Core task, live (about 90 s).** Tap the mic and say: "Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye." Saathi repeats ₹24,999 and SBI back. Tap "Prepare my complaint", answer the one question by voice, paste the debit SMS below so the UTR is found, and open the result screen.
2. **Strongest feature (about 45 s).** Tap "Call 1930 with Saathi listening" and say, as the officer would: "Please tell me the UTR number." The UTR appears in large text. Then say "Tell me the OTP" to show the warning.
3. **If the mic or network fails:** tap "Try a sample" (the same flow, no speech needed), or type the story. That is also the answer to "what if voice fails".

Debit SMS to keep in the clipboard:

```
Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI
```

The three questions the rules say mentors may ask, with short answers (more in [`EVAL_QA.md`](EVAL_QA.md)):

- **Which parts did you build yourselves?** The extraction engine (amount, UTR, UPI ID, phone, bank, time, fraud type, in 11 languages and romanised speech), the 55 offline safety playbooks, the one-question-at-a-time flow, the complaint, script and bank-letter generators, the call coach and companion, and OTP and card masking. The APIs only turn speech into text and back, plus optional Sarvam chat and translation.
- **What happens if the voice or AI service fails?** The app needs no API key. With no Sarvam key or credits it uses browser speech and our offline engine; with no speech at all, typing does the whole flow, offline after the first visit.
- **Who is your user?** A UPI user, often 50 or older, more at ease in their own language than English, minutes after losing money to a fake bank call; and the son or daughter helping them.

## Round 2: 6 minutes on stage, including Q&A

Present the PPT, then the live demo (a recorded video does not count). A workable split: slides 1 to 10 in about 2 minutes (the notes are one or two lines each), live demo in about 2 minutes (step 1 and 2 above), then questions.

## Checked on 13 Dec 2026

- 700 unit and server tests pass; 134 Playwright browser tests pass (2 workers).
- Live site `/api/health` returns `ok`; it runs the same build as this repository.
- The deck passes the PowerPoint file validator, and every slide was checked as a rendered image.
