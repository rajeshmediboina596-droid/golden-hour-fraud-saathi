# Demo video script (target 2:30, max 3:00)

**Setup before recording**
- Chrome on an Android phone (or desktop Chrome at 390 px width with device toolbar), volume on.
- Open the app, choose **हिन्दी**, and allow the microphone once.
- Keep this debit SMS ready in the clipboard:
  `Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI`
- Backup if live speech misbehaves: tap **नमूना देखें / Try a sample** (it plays the identical flow).
- A silent screen recording of the sample flow is in `docs/demo-walkthrough.webm` (re-record with `npm run demo:record <url>`). You can use it as B-roll under the voice-over.
- Optional 10-second extra: turn on airplane mode, reload, and show the complaint still being prepared offline.

| Time | On screen | Voice-over |
|---|---|---|
| 0:00–0:20 | Home screen, trust banner, big mic | "Every day about 6,600 Indians report financial fraud. The money can be frozen only if they report within minutes. But panic makes people forget the details." |
| 0:20–0:50 | Scroll the trust banner; mention what 1930 asks for | "When you call 1930 they need the UTR number, the fraudster's UPI ID or phone, the exact time and amount. The online form is in English. An elderly victim in shock has none of this ready." |
| 0:50–1:20 | Tap the mic and say: **"Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye."** The checklist ticks amount, bank, time and fraud type | "Meet Saathi. You just speak, in Hindi, Telugu, Kannada or English. It understood the amount, the bank, the time and the kind of fraud, and it hid nothing sensitive because no OTP digits were spoken." |
| 1:20–1:45 | Saathi asks (and speaks) one question; answer **"Jis number se call aaya wo 98765 43210 tha."** Then paste the SMS → "Found the reference number 633112345678" | "It asks only what's missing, one question at a time. Paste the bank SMS and it pulls out the UTR automatically." |
| 1:45–2:15 | Tap **Prepare my complaint**. Show the result: Call 1930 button, the Hindi call script, the complaint card, the bank letter, then type an acknowledgement number and save | "Now the victim has a complete complaint, a script to read on the 1930 call in their own language, a letter for the bank to block the card and hold the money, and a place to save the acknowledgement number." |
| 2:15–2:40 | Type "OTP 482913" to show masking; switch language to తెలుగు and ಕನ್ನಡ; show "AI key not set · using on-device parser" | "Saathi never asks for an OTP; if one is said, it is hidden. It never pretends to file: real reporting happens only on 1930 or cybercrime.gov.in. Nothing is stored on a server, and it works with no API key at all." |
| 2:40–3:00 | Back on the result screen, the red Call 1930 button | "Saathi doesn't replace 1930. We prepare the complaint so the 1930 call succeeds the first time." |
