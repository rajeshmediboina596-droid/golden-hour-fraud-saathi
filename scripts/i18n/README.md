# Translations for the seven extra languages

Saathi speaks 11 languages. Four have hand-written text in the source:
Hindi, Telugu, Kannada and English (`src/lib/i18n.ts`, `src/data/playbooks/*`, `src/lib/assist/text.ts`,
`src/lib/generate/script.ts`). The other seven are Tamil, Malayalam, Marathi, Bengali, Gujarati,
Punjabi and Odia. Each one lives in its own file, `src/locales/<code>.ts`, which the app loads only
when someone picks that language. Anything missing falls back to English.

Those seven files are **machine-drafted** with Sarvam AI's `mayura:v1` translator in formal mode
(native script, official but warm). They have not been reviewed by native speakers yet, so the language picker, the language wall and
the demo samples tag them **Beta** (`lang.beta`, `BetaTag` in `src/components/LanguagePicker.tsx`), and the
Languages section says so.

The product name is always written **"Saathi"** in Latin letters. Written in a local script it was read as
"saadhi" (the letters for "th" and "dh" are near twins in Telugu, Kannada, Odia and others), so `translate.mjs`
runs a brand pass (`BRAND`) over every string after all other fixes, hand-written text included. The voice gets
the local spelling back (`spokenName` in `src/lib/speech.ts`).

## Regenerate

```bash
npx tsx scripts/i18n/build-corpus.ts          # 1. every English string the seven need -> corpus.json
node scripts/i18n/translate.mjs               # 2. translate all seven (or: node scripts/i18n/translate.mjs ta ml)
node scripts/i18n/translate.mjs --retry-rejected   # try again strings an earlier run rejected
```

The script needs `SARVAM_API_KEY` in the environment or in `.env`, and never prints it.

## Checks

Every translation is checked before it is used:

- every `{placeholder}` in the English is still there, exactly once
- every number survives: helplines 1930 / 112, amounts, the sample phone number. Digit grouping may change ("98765 43210" or "9876543210").
- every URL survives (`cybercrime.gov.in`, `sancharsaathi.gov.in`, ...)

A string that fails twice stays in English and is listed at the end of the run.

## Caching and cost

Results are cached per language in `scripts/i18n/cache/<code>.json`, keyed by the English text.
A re-run only sends new or changed strings. A full run is about 22,700 characters per language.

## Fixes

Put hand corrections in `overrides.json` as `{ "<lang>": { "<section>": { "<key>": "text" } } }`.
They always win over the machine draft. The sample stories are written there by hand, so the demo
parses the same way in every language: SBI, OTP and ₹24,999, plus the language's own word for
"just now".

Strings that exist in the app but not yet in the corpus can also be written by hand in
`manual/<code>.json` (flat keys such as `"ui.lang.beta"`, `"steps.officialChallan"`). Never edit
`src/locales/*.ts` directly: they are overwritten. After any change, rebuild without calling the API:

```bash
npx tsx scripts/i18n/build-corpus.ts        # refresh corpus.json from the English strings
node scripts/i18n/translate.mjs --offline   # apply cache + manual + overrides, no network, no key
```
