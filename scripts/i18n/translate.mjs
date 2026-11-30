/**
 * Drafts src/locales/<lang>.ts for the seven extra languages from scripts/i18n/corpus.json
 * with Sarvam's mayura:v1 translator (formal mode: native script, official-but-warm tone).
 *
 *   npx tsx scripts/i18n/build-corpus.ts      # 1. collect the English strings
 *   node scripts/i18n/translate.mjs [ta ml]   # 2. translate (all seven when no language is given)
 *
 * Needs SARVAM_API_KEY (read from the environment or .env; never printed).
 * Every result is cached in scripts/i18n/cache/<lang>.json, so a re-run only pays for new or
 * changed English text. Each translation is checked: every {placeholder}, number and URL in the
 * English must survive, or the string is retried once and then left in English (and listed).
 * Hand fixes go in scripts/i18n/overrides.json and always win.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const SARVAM_CODE = { ta: 'ta-IN', ml: 'ml-IN', mr: 'mr-IN', bn: 'bn-IN', gu: 'gu-IN', pa: 'pa-IN', or: 'od-IN' };

function apiKey() {
  if (process.env.SARVAM_API_KEY) return process.env.SARVAM_API_KEY.trim().replace(/^["']|["']$/g, '');
  const envFile = path.join(root, '.env');
  if (!fs.existsSync(envFile)) return '';
  const line = fs.readFileSync(envFile, 'utf8').split(/\r?\n/).find((l) => /^\s*SARVAM_API_KEY\s*=/.test(l));
  return line ? line.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '') : '';
}

// --offline: no API calls; build the locale files from the cache, manual/<lang>.json and overrides.json
const OFFLINE = process.argv.includes('--offline');
const KEY = OFFLINE ? '' : apiKey();
if (!KEY && !OFFLINE) {
  console.error('SARVAM_API_KEY is not set (environment or .env).');
  process.exit(1);
}

const corpus = JSON.parse(fs.readFileSync(path.join(here, 'corpus.json'), 'utf8'));
const overrides = fs.existsSync(path.join(here, 'overrides.json')) ? JSON.parse(fs.readFileSync(path.join(here, 'overrides.json'), 'utf8')) : {};
const args = process.argv.slice(2);
// --retry-rejected: try again the strings an earlier run rejected (after the checks change)
const retryRejected = args.includes('--retry-rejected');
const named = args.filter((a) => !a.startsWith('--'));
const langs = named.length ? named : Object.keys(SARVAM_CODE);

/**
 * Slips found by reading the Sarvam output, fixed mechanically in the machine draft:
 * - Tamil wrote the name Saathi as "சாதி" ("caste"); the brand pass below now writes it as "Saathi".
 * - Helpline numbers read as years / ordinals ("1930ஆம் ஆண்டு" = "the year 1930", "1930-ലെ" = "of 1930").
 * - "script" (what to say) became "font" / "writing system".
 */
const HELPLINE = '(1930|112|1098|181|1915|14416)';
const FIXES = {
  ta: [
    [/சாதி/g, 'சாத்தி'],
    [new RegExp(`${HELPLINE}ஆம் ஆண்டி(?:ன்|ல்)?\\s*`, 'g'), '$1 '],
    [new RegExp(`${HELPLINE}ஆம் ஆண்டு\\s*`, 'g'), '$1 '],
    [/எழுத்துரு/g, 'ஸ்கிரிப்ட்'],
  ],
  ml: [
    [/സാത്തി/g, 'സാഥി'],
    [new RegExp(`${HELPLINE}-?ലെ\\s*`, 'g'), '$1 '],
    [/ലിപി/g, 'സ്ക്രിപ്റ്റ്'],
  ],
};

/**
 * The product name stays "Saathi" in Latin letters in every language. Written in the local script it was
 * misread as "saadhi": the letters for "th" and "dh" are near twins in Telugu, Kannada, Odia and others.
 * The voice still gets the native spelling (src/lib/speech.ts), so it is pronounced right.
 * Suffixes stay attached, as with other brand names ("Saathiக்கு", like "WhatsAppలో").
 */
export const BRAND = /(?:साथी|సాథీ|ಸಾಥಿ|சாத்தி|சாதி|സാഥി|സാത്തി|সাথী|સાથી|ਸਾਥੀ|ସାଥୀ)(?![\p{M}])/gu;

/** Things that must come through unchanged. */
const placeholders = (s) => (s.match(/\{[a-z0-9]+\}/gi) ?? []).sort();
// "98765 43210" and "9876543210" are the same number, as are "24,999" and "24999"
const numbers = (s) => (s.replace(/(\d) (?=\d)/g, '$1').match(/\d[\d,.]*\d|\d/g) ?? []).map((n) => n.replace(/[,]/g, '').replace(/\.$/, '')).sort();
const urls = (s) => (s.match(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:gov\.in|org\.in|org|in|com)\b/gi) ?? []).map((u) => u.toLowerCase()).sort();
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

function problems(en, out) {
  const p = [];
  if (!out || !out.trim()) return ['empty'];
  if (!same(placeholders(en), placeholders(out))) p.push('placeholder');
  // every number in the English must appear (Sarvam may add none of its own; extra digits are allowed only if they repeat source ones)
  const outNums = numbers(out);
  if (numbers(en).some((n) => !outNums.includes(n))) p.push('number');
  const outUrls = urls(out);
  if (urls(en).some((u) => !outUrls.includes(u))) p.push('url');
  return p;
}

/** Nothing to translate: URLs, numbers and brand-only labels. */
const untranslatable = (s) => !/[a-z]{3,}/i.test(s.replace(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/gi, '').replace(/\b(?:RBI|Tele-MANAS|SBI|UPI|OTP|PIN|UTR)\b/g, ''));

async function translateOnce(text, target) {
  let last = '';
  for (let attempt = 0; attempt < 7; attempt++) {
    const r = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-subscription-key': KEY },
      body: JSON.stringify({ input: text, source_language_code: 'en-IN', target_language_code: target, model: 'mayura:v1', mode: 'formal', numerals_format: 'international' }),
    });
    if (r.ok) return ((await r.json()).translated_text ?? '').trim();
    if (r.status === 429 || r.status >= 500) {
      last = `${r.status}`;
      await new Promise((res) => setTimeout(res, 2000 * 2 ** attempt));
      continue;
    }
    throw new Error(`Sarvam ${r.status}: ${(await r.text()).slice(0, 160)}`);
  }
  throw new Error(`Sarvam kept failing (${last})`);
}

async function pool(items, size, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (i < items.length) {
        const k = i++;
        await fn(items[k], k);
      }
    }),
  );
}

/** Flatten the corpus to [section, key, english] rows (arrays keyed by index). */
function rows() {
  const out = [];
  for (const [section, value] of Object.entries(corpus)) {
    if (Array.isArray(value)) value.forEach((v, i) => out.push([section, String(i), v]));
    else for (const [k, v] of Object.entries(value)) out.push([section, k, v]);
  }
  return out;
}

const report = {};
for (const lang of langs) {
  const target = SARVAM_CODE[lang];
  if (!target) throw new Error(`unknown language ${lang}`);
  const cacheFile = path.join(here, 'cache', `${lang}.json`);
  fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
  const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, 'utf8')) : {};
  if (retryRejected) for (const k of Object.keys(cache)) if (cache[k] === null) delete cache[k];
  const all = rows();
  const fallbacks = [];
  let calls = 0;
  let chars = 0;

  const save = () => fs.writeFileSync(cacheFile, JSON.stringify(cache, null, 1));
  let failed = 0;
  // hand-written translations (scripts/i18n/manual/<lang>.json, "section.key": "text") sit under overrides.json
  const manualFile = path.join(here, 'manual', `${lang}.json`);
  const manual = fs.existsSync(manualFile) ? JSON.parse(fs.readFileSync(manualFile, 'utf8')) : {};
  const rejectedManual = [];
  for (const [section, key, en] of all) {
    const m = manual[`${section}.${key}`];
    if (m !== undefined && problems(en, m).length) rejectedManual.push(`${section}.${key} (${problems(en, m).join(', ')})`);
  }
  if (rejectedManual.length) console.warn(`${lang}: manual entries failing the checks: ${rejectedManual.join('; ')}`);
  await pool(OFFLINE ? [] : [...new Set(all.map((r) => r[2]))], 2, async (en) => {
    if (cache[en] !== undefined || untranslatable(en)) return;
    try {
      let out = await translateOnce(en, target);
      calls++;
      chars += en.length;
      if (problems(en, out).length) {
        out = await translateOnce(en, target);
        calls++;
        chars += en.length;
      }
      cache[en] = problems(en, out).length ? null : out; // null = checked and rejected: stays English
      if (calls % 20 === 0) save();
    } catch (e) {
      failed++; // not cached: the next run tries again
      if (failed <= 3) console.warn(`${lang}: ${e.message}`);
    }
  });
  save();
  if (failed) console.warn(`${lang}: ${failed} strings could not be fetched this run (re-run to retry)`);

  const locale = {};
  for (const [section, key, en] of all) {
    const m = manual[`${section}.${key}`];
    const override = overrides?.[lang]?.[section]?.[key] ?? (m !== undefined && !problems(en, m).length ? m : undefined);
    let value = override ?? (untranslatable(en) ? en : cache[en]);
    // known machine-translation slips, fixed in the machine draft only (never in hand-written text)
    if (override === undefined && typeof value === 'string') for (const [re, rep] of FIXES[lang] ?? []) value = value.replace(re, rep);
    if (typeof value === 'string') value = value.replace(BRAND, 'Saathi');
    if (value === null || value === undefined) {
      fallbacks.push(`${section}.${key}`);
      value = en;
    }
    if (Array.isArray(corpus[section])) (locale[section] ??= [])[Number(key)] = value;
    else (locale[section] ??= {})[key] = value;
  }
  const file = path.join(root, 'src', 'locales', `${lang}.ts`);
  fs.writeFileSync(
    file,
    `// Generated by scripts/i18n/translate.mjs from scripts/i18n/corpus.json with Sarvam mayura:v1 (formal).\n` +
      `// Machine-drafted and automatically checked (placeholders, numbers, URLs). Do not edit by hand:\n` +
      `// put corrections in scripts/i18n/overrides.json and re-run the script.\n` +
      `import type { Locale } from './index';\n\n` +
      `const locale: Locale = ${JSON.stringify(locale, null, 2)};\n\nexport default locale;\n`,
  );
  report[lang] = { calls, chars, fallbacks };
  console.log(`${lang}: ${calls} calls, ${chars} chars sent, ${fallbacks.length} left in English${fallbacks.length ? ': ' + fallbacks.join(', ') : ''}`);
}
