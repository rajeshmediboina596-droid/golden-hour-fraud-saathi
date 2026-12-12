# Scripts

Run from the repository root (they use paths relative to it). None of them is needed to build or run the app.

| Folder | Script | npm | What it does |
|---|---|---|---|
| `i18n/` | `build-corpus.ts`, `translate.mjs` | | Translations for the seven extra languages. See [`i18n/README.md`](i18n/README.md). |
| `docs/` | `build-deck.mjs` | `npm run deck:pdf` | Pitch deck PDF (`docs/pitch/pitch-deck.pdf`) from `docs/pitch/source/deck.html` |
| `docs/` | `build-doc.mjs` | `npm run doc:pdf` | Project document PDF (`docs/pitch/project-document.pdf`) from `docs/pitch/source/document.html` |
| `media/` | `screenshots.mjs` | `npm run screenshots` | README / deck screenshots into `docs/screenshots/` |
| `media/` | `og-image.mjs` | `npm run og:image` | 1200x630 link-preview image `public/og-image.png` |
| `media/` | `make-icons.mjs` | `npm run icons` | App icons in `public/` |
| `media/` | `record-demo.mjs` | `npm run demo:record` | Silent walkthrough recording `docs/demo/demo-walkthrough.webm` |
| `media/` | `howto-voice.ps1`, `howto-narration.json` | `npm run video:voice` | Narration for the how-to video (Windows voice, offline) |
| `media/` | `record-howto.mjs` | `npm run video:record` | Frames and captions for the how-to video |
| `media/` | `howto-mux.mjs` | `npm run video:mux` | Encodes the how-to MP4 with the voice-over. See [`../docs/video/README.md`](../docs/video/README.md). |
| `tools/` | `sarvam-check.mjs` | `npm run sarvam:check` | Checks the Sarvam key and each Sarvam API once (never prints the key) |
