# How-to video: YouTube upload kit

Made in three steps, all on this machine (no keys, nothing uploaded):

```bash
powershell -ExecutionPolicy Bypass -File scripts/howto-voice.ps1   # 1. narration: one WAV per line of scripts/howto-narration.json (Windows voice "Microsoft Zira")
npm run build && SARVAM_API_KEY= node dist-server/index.js         #    (in another terminal: the app in offline mode)
node scripts/record-howto.mjs                                      # 2. drives the real site, each scene timed to its narration; 1080p frames + captions
node scripts/howto-mux.mjs                                         # 3. H.264 + AAC MP4s with the voice mixed in at each caption (Edge WebCodecs)
```

The narration text is the caption text, so voice, captions and the action on screen stay in step (checked: every line starts within 0.16 s of its caption).

Files:

| File | Use |
|---|---|
| `saathi-how-to-use.mp4` | **upload this**: 1920×1080, 30 fps, H.264 + AAC stereo, 2 min 36 s, English voice-over, captions burned in (not in git: 80 MB; rebuild with the steps above) |
| `saathi-how-to-use.srt` | the same captions as a subtitle file: YouTube Studio → Subtitles → Add → Upload file → "With timing" |
| `youtube-thumbnail-1920x1080.png` | custom thumbnail (the title card) |

After uploading, paste the video link into `YOUTUBE_URL` in `src/lib/video.ts`. The `/demo-video` and `/demo`
pages then show the YouTube player; until then they play the 720p copy in `public/saathi-how-to-use.mp4` (same voice-over).

## Title

Saathi: how to report a UPI or fake bank-call fraud in the golden hour (Build for Bharat)

## Description

Lost money to a UPI scam or a fake bank call? Money can often be frozen only if it is reported to the 1930 cyber-fraud helpline within minutes, with exact details. Saathi listens in your own language and prepares the complaint, a script for the 1930 call and a letter for your bank, in about a minute.

Free · 11 Indian languages · works offline · no app, no sign-up.
Saathi does not replace 1930 or cybercrime.gov.in and never asks for your OTP, PIN or password.

Try it: https://golden-hour-fraud-saathi.vercel.app
Source code: https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi

Built for the Wispr Flow × Scaler "Build for Bharat" hackathon. The microphone is simulated in this recording; everything else is the real app in offline mode. Voice-over: a computer voice.

Chapters
0:00 Saathi
0:10 Open Saathi
0:21 Pick your language
0:27 Say what happened
0:35 What to do first
0:42 Prepare the complaint
0:53 One question at a time
0:59 Paste the bank SMS
1:12 Your complaint is ready
1:28 On the call: script and call coach
1:45 Family, portal and bank letter
1:59 After the call
2:05 OTPs stay hidden
2:16 Learn more
2:26 We prepare the complaint so the 1930 call succeeds

## Tags

cyber fraud, UPI fraud, 1930 helpline, cybercrime.gov.in, fraud complaint, golden hour, Build for Bharat, voice assistant, Indian languages, Saathi
