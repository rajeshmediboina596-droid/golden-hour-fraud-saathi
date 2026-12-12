# Design and developer handoff checklist, applied to Saathi

Source: *How to Communicate Design with Developers – Checklist* (uxhints.com), the 12 groups in the file `communicate_design_developers_uxhints.com_.pdf`. For each group: what Saathi does today, where to see it, and what is **not** done. Checked against the code and an automated audit of every page on 13 Dec 2026.

## 1. Map out cross-platform experience

- **Platforms:** a responsive web app and an installable web app (manifest, service worker). Not a native iOS/Android app, not for wearables.
- **Design starting point:** a 360 px phone. Tested at 320, 360, 390, 768 and 1280 px (`e2e/responsive.spec.ts`, `e2e/phone.spec.ts`).
- **Breakpoints:** Tailwind's defaults (`sm` 640, `md` 768, `lg` 1024, `xl` 1280). Phones get one column; the header page links fold into the menu when they do not fit (even at 1280 px in Tamil).
- **Technology for mobile:** the same React-API code on Preact (`vite.config.ts` alias), not a separate mobile build.
- **Front-end frameworks:** React API on Preact 11, Tailwind 3, Vite 6, TypeScript 5.9.

## 2. Define technical feasibility

- **Limits that shaped the design:** browser speech recognition needs Chrome or Edge and internet; the browser usually cannot use the mic during a call on the same phone (so the call companion also offers tap tiles); device voices vary (Saathi stays silent rather than use the wrong voice).
- **Back-end data:** none stored. The server forwards masked text and audio to Sarvam or Claude only when a working key is set and AI assist is on.
- **Libraries:** very few at runtime (Preact, Express, compression, optional Anthropic SDK). Full list in `TECH_SUMMARY.md`.
- **Speed:** Lighthouse mobile on the live site 93–97 performance (12 Dec); the offline engine and result screen are lazy chunks; sections below the fold mount progressively.
- **Scalability:** the server is stateless; most work runs on the phone. Per-address rate limits and a daily cap on AI routes; no load test.

## 3. Clarify semantic structure

- **Checked automatically on all 6 pages and the complaint screen, in English and Tamil:** exactly one `h1`, no skipped heading levels, one `main` landmark, every image has `alt`, every button/link/field has an accessible name, `<html lang>` follows the chosen language.
- **SEO:** a title per page, meta description, Open Graph and Twitter tags with a 1200×630 image, `robots.txt` with a sitemap line, `sitemap.xml` (added 13 Dec). All pages are one single-page app, so the meta description and Open Graph tags are the same for every page; only the title changes.
- **No dark SEO patterns:** no hidden text, no keyword stuffing, no cloaking.

## 4. Consider all states

| State | What the user sees |
|---|---|
| Empty | Home: the voice card, language chips and the "Tell me what happened" prompt; empty complaint fields show "Not available" instead of a blank. |
| Loading | A "thinking" phase while the assistant works; streamed AI text appears as it arrives; the mic shows listening and processing. |
| Error | Mic blocked or unsupported: "We couldn't use your microphone. You can type instead." Copy failed: select-and-copy message. AI slow or failing: the offline reply is shown. Offline: a banner explains typing still works and calling 1930 only needs phone signal. |
| Other | Danger (112 first), skipped optional fields (amber), golden-hour timer hidden when the time is unknown, confirm sheet before wiping a conversation. |

## 5. Design for variable content

- **Variations of copy:** all 11 languages, some much longer than English. Every language is tested at 320 px and 130–150% text size with no page wider than the screen.
- **Progressive disclosure:** one question at a time; send-kit fields; "Show in my language"; the call coach shows one script line at a time.
- **Text truncation:** the app does **not** cut text with an ellipsis; long text wraps (`overflow-wrap`), because a truncated UTR or script line would be harmful.
- **Scalable layouts:** the layout reflows at every width down to a 195 px viewport (checked: no horizontal scroll on any page).

## 6. Agree on naming conventions

- **CSS variables / tokens:** Tailwind colour tokens in `tailwind.config.js` (`ink-900/800/700`, `brand-50…700`, semantic success/warning/danger).
- **Files and folders:** components in PascalCase (`ResultScreen.tsx`); libraries and data in lower camel (`flow.ts`); tests end `.test.ts`, browser tests `.spec.ts`; scripts grouped in `scripts/{docs,media,tools,i18n}`.
- **Test hooks:** stable `data-testid` names (for example `open-companion`, `portal-copy`).

## 7. Create placeholders

- **Avatars:** none; there are no accounts or user pictures.
- **Images:** the site shows few images; the how-to video has a poster frame (`saathi-video-poster.png`).
- **Default backgrounds:** a warm neutral page (`#F3F2EF`), charcoal header and hero, light and dark themes.
- **Complaint placeholders:** `[Your name]`, `[Your mobile]`, `[Your account number]`, `[Your address]` are left for the person to fill in.

## 8. Define CSS units and resizing

- **Base text:** 18 px, line-height 1.6. Spacing and sizing mix Tailwind rem-based classes with pixel values; there is no single unit system and no `vw`/`ch` fluid type.
- **Text size control:** a header button (100% / 115% / 130%) that applies CSS `zoom` to the page container and is remembered on the device.
- **Browser zoom:** a 195 px-wide viewport (about 200% zoom on a 390 px phone) has no horizontal scroll on any page.
- **Browser support:** build target ES2020. Automated tests run only in Chromium (Chrome/Edge engine). Firefox and Safari have not been tested by us; the code falls back to typing where speech recognition is missing. Voice input needs Chrome or Edge (or a working Sarvam key). Old browsers are untested.

## 9. Flesh out file formats

- **Icons:** SVG favicon; PNG app icons (192, 512, maskable, Apple touch).
- **Images:** PNG (screenshots, link-preview image).
- **Fonts:** self-hosted WOFF2, Latin subset plus per-script files loaded only for the chosen language.
- **Video:** H.264 + AAC MP4 (720p on the site), WebVTT captions.
- **Streaming:** AI replies stream as server-sent events (`POST /api/assist`); audio is recorded in 25-second pieces for Sarvam speech-to-text.
- **Optimization:** gzip, hashed immutable assets, service-worker precache, lazy chunks. Images are not converted to WebP/AVIF.

## 10. Verify accessibility compliance

- **Targeted level:** WCAG 2.1 AA. Lighthouse accessibility is 100 on the live site; text contrast is designed to AA in both themes (the rust `#87482D` is about 7:1 on white).
- **In the code:** 44 px minimum touch targets, visible `:focus-visible` rings on controls, `aria-live` regions for assistant messages and status, keyboard-operable dialogs (Escape closes, focus returns), labelled controls, no colour-only meaning, `prefers-reduced-motion` respected.
- **Impairments:** large-text button for low vision; spoken questions and read-aloud for people who struggle to read; one question at a time to reduce cognitive load; voice input for people who cannot type.
- **Localization:** 11 languages (four hand-written, seven machine-translated "Beta"); dates in Indian-language text are numeric.
- **Not done:** a manual screen-reader pass (TalkBack, NVDA, VoiceOver), AAA conformance, and testing with real users with impairments.

## 11. Explain microinteractions

- **Transitions:** short (about 150–300 ms) and limited to opacity/transform; the mic pulse and waveform show listening; all of it is disabled under `prefers-reduced-motion`.
- **Desktop vs touch:** language chips swipe sideways on phones and wrap on wider screens; tap targets stay 44 px on desktop; nothing is hover-only (hover is an extra, not the only way).
- **Complex interactions:** the call companion (continuous listening during a call) and the speech auto-restart were built as separate, tested modules (`companion.ts`, `speech.ts`) and exercised with a fake recognizer in unit and browser tests; they have not been tried with a real 1930 call.
- **Framework for interactions:** no animation library; CSS transitions and small React state machines (`flow.ts`).

## Gaps this audit found and what happened

| Gap | Status |
|---|---|
| No `sitemap.xml`, no sitemap line in `robots.txt` | Fixed 13 Dec (`public/sitemap.xml`, `public/robots.txt`) |
| Same meta description / Open Graph text on every page | Open: only the page title differs |
| No manual screen-reader test | Open |
| Mixed units, no fluid type scale | Open (works; reflow tested) |
| Images not in WebP/AVIF | Open (few images on the site) |
| Rate limiting | Done 13 Dec (per instance on Vercel); load test still open |
