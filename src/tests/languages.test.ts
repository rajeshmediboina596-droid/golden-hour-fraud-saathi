import { beforeAll, describe, expect, it } from 'vitest';
import { questionText, QUESTION_IDS } from '../data/playbooks/questions';
import { stepText, STEP_IDS } from '../data/playbooks/steps';
import { initialAssist, respond, scriptLang } from '../lib/assist';
import { extract } from '../lib/extract';
import { toAsciiDigits } from '../lib/extract/normalize';
import { generateCallScript } from '../lib/generate/script';
import { EN_STRINGS, LANG_NAMES, localizeTime, missingKeys, t, type StrKey } from '../lib/i18n';
import { getSample } from '../lib/samples';
import { EXTRA_LANGS, LANGS, SPEECH_LOCALE, type ExtraLang } from '../lib/types';
import { getLocale, loadLocale } from '../locales';

const SCRIPT: Record<ExtraLang, RegExp> = {
  ta: /[஀-௿]/,
  ml: /[ഀ-ൿ]/,
  mr: /[ऀ-ॿ]/,
  bn: /[ঀ-৿]/,
  gu: /[઀-૿]/,
  pa: /[਀-੿]/,
  or: /[଀-୿]/,
};
const placeholders = (s: string) => (s.match(/\{[a-z0-9]+\}/gi) ?? []).sort();

beforeAll(async () => {
  for (const l of EXTRA_LANGS) await loadLocale(l);
});

describe('11 languages', () => {
  it('lists 11 languages, each with its own name, a speech locale and a loaded locale for the extra seven', () => {
    expect(LANGS).toHaveLength(11);
    expect(new Set(Object.values(LANG_NAMES)).size).toBe(11);
    for (const l of LANGS) expect(SPEECH_LOCALE[l]).toMatch(/^[a-z]{2}-IN$/);
    for (const l of EXTRA_LANGS) expect(getLocale(l), l).toBeDefined();
  });

  it.each(EXTRA_LANGS)('%s: every UI string exists, is in its own script and keeps its {placeholders}', (l) => {
    expect(missingKeys(l)).toEqual([]);
    const ui = getLocale(l)!.ui;
    let native = 0;
    for (const key of Object.keys(EN_STRINGS) as StrKey[]) {
      if (key === 'app.name') continue;
      expect(placeholders(ui[key] ?? ''), `${l}/${key}`).toEqual(placeholders(EN_STRINGS[key]));
      if (SCRIPT[l].test(ui[key] ?? '')) native++;
    }
    // almost everything is translated (a few brand / number-only labels stay as they are)
    expect(native / (Object.keys(EN_STRINGS).length - 1)).toBeGreaterThan(0.9);
    expect(SCRIPT[l].test(t(l, 'hero.title'))).toBe(true);
  });

  it.each(EXTRA_LANGS)('%s: advice steps and questions come in that language', (l) => {
    const stepsNative = STEP_IDS.filter((id) => SCRIPT[l].test(stepText(id, l))).length;
    const qNative = QUESTION_IDS.filter((id) => SCRIPT[l].test(questionText(id, l))).length;
    expect(stepsNative / STEP_IDS.length).toBeGreaterThan(0.9);
    expect(qNative / QUESTION_IDS.length).toBeGreaterThan(0.9);
  });

  it.each(EXTRA_LANGS)('%s: the sample story fills amount, bank, time and fraud type', (l) => {
    const s = getSample(l);
    expect(s.lang).toBe(l);
    const r = extract(s.story);
    expect(r.fields.amount).toBe(24999);
    expect(r.fields.bank).toBe('SBI');
    expect(r.fields.time?.label).toMatch(/^Just now/);
    expect(r.fields.fraudType).toBeDefined();
    expect(extract(s.answers.fraudsterId!).fields.fraudsterPhone).toBe('9876543210');
  });

  it.each(EXTRA_LANGS)('%s: the 1930 script is in that language with grouped numbers and no OTP', (l) => {
    const lines = generateCallScript({ amount: 24999, bank: 'SBI', utr: '633112345678', fraudsterPhone: '9876543210', time: { label: 'Just now (around 2:05 PM)' } }, l);
    const all = lines.join(' ');
    expect(SCRIPT[l].test(lines[0])).toBe(true);
    expect(all).toContain('6331 1234 5678');
    expect(all).toContain('₹24,999');
    expect(all).toContain('+91 98765 43210');
    expect(all).not.toMatch(/\{[a-z]+\}/);
  });

  it.each(EXTRA_LANGS)('%s: time labels are localised', (l) => {
    expect(localizeTime('Just now (around 2:05 PM)', l)).not.toMatch(/Just now|around/);
  });

  it('detects each script, and Devanagari as Marathi when Marathi is chosen', () => {
    expect(scriptLang('இப்போது பணம் போனது')).toBe('ta');
    expect(scriptLang('പണം പോയി')).toBe('ml');
    expect(scriptLang('টাকা কেটে নিয়েছে')).toBe('bn');
    expect(scriptLang('પૈસા કપાઈ ગયા')).toBe('gu');
    expect(scriptLang('ਪੈਸੇ ਕੱਟ ਗਏ')).toBe('pa');
    expect(scriptLang('ଟଙ୍କା କଟିଗଲା')).toBe('or');
    expect(scriptLang('पैसे गेले', 'mr')).toBe('mr');
    expect(scriptLang('पैसे कट गए', 'hi')).toBe('hi');
  });

  it('reads native digits in every new script', () => {
    expect(toAsciiDigits('௨௪௯௯௯ ൨൪ ২৪ ૨૪ ੨੪ ୨୪')).toBe('24999 24 24 24 24 24');
  });

  it('understands thousand / lakh in the new languages', () => {
    expect(extract('என் கணக்கிலிருந்து 25 ஆயிரம் போய்விட்டது').fields.amount).toBe(25000);
    expect(extract('എന്റെ അക്കൗണ്ടിൽ നിന്ന് 2 ലക്ഷം പോയി').fields.amount).toBe(200000);
    expect(extract('আমার অ্যাকাউন্ট থেকে 25 হাজার টাকা কেটে নিয়েছে').fields.amount).toBe(25000);
  });

  it.each(EXTRA_LANGS)('%s: the offline assistant answers in that language', (l) => {
    const state = respond(initialAssist(), getSample(l).story, l, new Date('2026-11-29T10:00:00+05:30'));
    const reply = state.messages[state.messages.length - 1];
    expect(reply.role).toBe('assistant');
    expect(SCRIPT[l].test(reply.text)).toBe(true);
    expect(reply.text).not.toMatch(/\b\d{6}\b/); // no OTP-like number echoed back
  });
});
