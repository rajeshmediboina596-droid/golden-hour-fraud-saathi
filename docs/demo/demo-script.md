# Demo video script (target 2:30, max 3:00)

**Setup before recording**
- Chrome on an Android phone (or desktop Chrome at 390 px width with device toolbar), volume on.
- Open the app, choose **हिन्दी**, and allow the microphone once.
- Keep this debit SMS ready in the clipboard:
  `Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI`
- Backup if live speech misbehaves: tap **नमूना देखें / Try a sample** (it plays the identical flow).
- A finished, narrated how-to video (2 min 41 s, male voice-over and captions) plays on `/demo-video`; the 1080p MP4 for YouTube is made with `npm run video:voice`, `video:record` and `video:mux` (see `docs/video/README.md`). A silent recording of the sample flow is in `docs/demo/demo-walkthrough.webm` for B-roll.
- Optional 10-second extra: turn on airplane mode, reload, and show the complaint still being prepared offline.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:20 | Home screen, trust banner, big mic | "Every day about 6,600 Indians report financial fraud. The money can be frozen only if they report within minutes. But panic makes people forget the details." |
| 0:20–0:50 | Scroll the trust banner; mention what 1930 asks for | "When you call 1930 they need the UTR number, the fraudster's UPI ID or phone, the exact time and amount. The online form is in English. An elderly victim in shock has none of this ready." |
| 0:50–1:20 | Tap the mic and say: **"Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye."** Saathi answers in Hindi, out loud: it quotes ₹24,999 and SBI back, lists what to do in order (block UPI, call 1930...) and asks one question | "Meet Saathi. You just say what happened, in Hindi, Telugu, Kannada or English. It understands your actual situation, repeats your details back, and tells you what to do first: protect, then report." |
| 1:20–1:35 | Quickly type a different problem in a new chat, e.g. **"my phone was stolen and someone did UPI transactions"** → one prioritised list for both problems; or **"నా వాట్సాప్ హ్యాక్ అయింది"** → a Telugu answer | "It isn't a form. Lost phones, hacked WhatsApp, loan-app harassment, a fake CBI call: every problem gets its own answer, never the same reply twice." |
| 1:35–1:50 | Back on the Hindi chat, tap **मेरी शिकायत तैयार करें / Prepare my complaint**. The checklist is already filled; answer the one question; paste the SMS → the UTR is found | "When money is involved, Saathi prepares the 1930 complaint. It asks only what's missing; paste the bank SMS and it finds the UTR." |
| 1:50–2:15 | Result: Call 1930 button, the Hindi call script, the complaint card, then tap **Call 1930 with Saathi listening** (the officer asks for the UTR: it appears large), then scroll to the **send kit** (portal fields with Copy buttons), the bank letter, and save an acknowledgement number | "A complete complaint, a script to read on the 1930 call in your own language, a companion that shows the answer to each question the officer asks, every portal field ready to copy, a letter for the bank, and a place to save the acknowledgement number." |
| 2:15–2:40 | Type "OTP 482913" to show masking; point at the badge **"Offline mode · AI key not set"**; optionally flip to dark mode | "Saathi never asks for an OTP; if one is said, it is hidden. It never pretends to file. It works with no API key, offline; with a Sarvam key it speaks and listens with natural Indian-language voices." |
| 2:40–3:00 | Back on the result screen, the red Call 1930 button | "Saathi doesn't replace 1930. We prepare the complaint so the 1930 call succeeds the first time." |
