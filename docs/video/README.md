# How-to video: YouTube upload kit

Made in three steps, all on this machine (no keys, nothing uploaded):

```bash
powershell -ExecutionPolicy Bypass -File scripts/media/howto-voice.ps1   # 1. narration: one WAV per line of scripts/media/howto-narration.json (Windows male voice "Microsoft Mark", rate 0.92)
npm run build && SARVAM_API_KEY= node dist-server/index.js         #    (in another terminal: the app in offline mode)
node scripts/media/record-howto.mjs                                      # 2. drives the real site, each scene timed to its narration; 1080p frames + captions
node scripts/media/howto-mux.mjs                                         # 3. H.264 + AAC MP4s with the voice mixed in at each caption (Edge WebCodecs)
```

The narration text is the caption text, so voice, captions and the action on screen stay in step (checked: every line starts within 0.16 s of its caption).

Clarity: the narration uses SSML so acronyms are spelled out (U-P-I, U-T-R, O-T-P) and Saathi gets its Hindi sound.
The audio chain is an 80 Hz high-pass, a +2.5 dB presence lift at 3 kHz and peak normalisation, with no compressor.
It was chosen with a test: Windows speech recognition transcribes each line, and we count the words it gets right.
Results: 93% with EQ only, 88% with a limiter, 85% with compression. The finished MP4 scores 92%;
most misses are names and homophones ("Saathi", "for/four").

Files:

| File | Use |
|---|---|
| `saathi-how-to-use.mp4` | **upload this**: 1920×1080, 30 fps, H.264 + AAC stereo, 2 min 41 s, English male voice-over, captions burned in (not in git: 80 MB; rebuild with the steps above) |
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
0:11 Open Saathi
0:23 Pick your language
0:29 Say what happened
0:37 What to do first
0:44 Prepare the complaint
0:57 One question at a time
1:03 Paste the bank SMS
1:18 Your complaint is ready
1:34 On the call: script and call coach
1:50 Family, portal and bank letter
2:04 After the call
2:11 OTPs stay hidden
2:21 Learn more
2:32 We prepare the complaint so the 1930 call succeeds

## Tags

cyber fraud, UPI fraud, 1930 helpline, cybercrime.gov.in, fraud complaint, golden hour, Build for Bharat, voice assistant, Indian languages, Saathi
