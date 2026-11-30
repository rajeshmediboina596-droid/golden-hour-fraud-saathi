# How-to video: YouTube upload kit

Files (made by `node scripts/record-howto.mjs`, see the script header):

| File | Use |
|---|---|
| `saathi-how-to-use.webm` | the video: 1920×1080, VP9, 2 min 12 s, captions burned in (YouTube accepts WebM) |
| `saathi-how-to-use.srt` | the same captions as a subtitle file: YouTube Studio → Subtitles → Add → Upload file → "With timing" |
| `youtube-thumbnail-1920x1080.png` | custom thumbnail (the title card) |

After uploading, paste the video link into `YOUTUBE_URL` in `src/lib/video.ts`. The `/demo-video` and `/demo`
pages then show the YouTube player; until then they play the copy in `public/`.

## Title

Saathi: how to report a UPI or fake bank-call fraud in the golden hour (Build for Bharat)

## Description

Lost money to a UPI scam or a fake bank call? Money can often be frozen only if it is reported to the 1930 cyber-fraud helpline within minutes, with exact details. Saathi listens in your own language and prepares the complaint, a script for the 1930 call and a letter for your bank, in about a minute.

Free · 11 Indian languages · works offline · no app, no sign-up.
Saathi does not replace 1930 or cybercrime.gov.in and never asks for your OTP, PIN or password.

Try it: https://golden-hour-fraud-saathi.vercel.app
Source code: https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi

Built for the Wispr Flow × Scaler "Build for Bharat" hackathon. The microphone is simulated in this recording; everything else is the real app in offline mode.

Chapters
0:00 Saathi
0:05 Open Saathi
0:10 Pick your language
0:16 Say what happened
0:24 What to do first
0:32 Prepare the complaint
0:39 One question at a time
0:46 Paste the bank SMS
0:56 Your complaint is ready
1:06 On the call: script and call coach
1:23 Family, portal and bank letter
1:34 After the call
1:41 OTPs stay hidden
1:53 Learn more
2:06 We prepare the complaint so the 1930 call succeeds

## Tags

cyber fraud, UPI fraud, 1930 helpline, cybercrime.gov.in, fraud complaint, golden hour, Build for Bharat, voice assistant, Indian languages, Saathi
