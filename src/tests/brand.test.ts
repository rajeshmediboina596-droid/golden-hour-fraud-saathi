import { beforeAll, describe, expect, it } from 'vitest';
import { questionText, QUESTION_IDS } from '../data/playbooks/questions';
import { stepText, STEP_IDS } from '../data/playbooks/steps';
import { EN_STRINGS, t, type StrKey } from '../lib/i18n';
import { spokenName } from '../lib/speech';
import { EXTRA_LANGS, LANGS, SPEECH_LOCALE } from '../lib/types';
import { loadLocale } from '../locales';

// The name written in a local script was read as "saadhi" (the "th" and "dh" letters are near twins in
// Telugu, Kannada, Odia...), so the screen always shows "Saathi"; only the voice gets the local spelling.
const LOCAL_NAME = /(?:साथी|సాథీ|ಸಾಥಿ|சாத்தி|சாதி|സാഥി|സാത്തി|সাথী|સાથી|ਸਾਥੀ|ସାଥୀ)(?![\p{M}])/u;

beforeAll(async () => {
  for (const l of EXTRA_LANGS) await loadLocale(l);
});

describe('the product name on screen', () => {
  it('is "Saathi" in Latin letters in every language, never a local spelling', () => {
    const keys = Object.keys(EN_STRINGS) as StrKey[];
    for (const lang of LANGS) {
      const named = keys.filter((k) => EN_STRINGS[k].includes('Saathi'));
      for (const k of keys) expect(t(lang, k), `${lang} ${k}`).not.toMatch(LOCAL_NAME);
      // wherever the English string names the product, the translation does too
      for (const k of named) expect(t(lang, k), `${lang} ${k}`).toContain('Saathi');
    }
  });

  it('is never written in a local script in the assistant steps and questions', () => {
    for (const lang of LANGS) {
      for (const id of STEP_IDS) expect(stepText(id, lang)).not.toMatch(LOCAL_NAME);
      for (const id of QUESTION_IDS) expect(questionText(id, lang)).not.toMatch(LOCAL_NAME);
    }
  });
});

describe('the product name spoken aloud', () => {
  it('gets the local spelling for Indian-language voices, so it is pronounced "saathi"', () => {
    expect(spokenName('Saathi आपकी बात समझ रहा है', SPEECH_LOCALE.hi)).toBe('साथी आपकी बात समझ रहा है');
    expect(spokenName('Saathi సహాయం చేస్తుంది', SPEECH_LOCALE.te)).toBe('సాథీ సహాయం చేస్తుంది');
    expect(spokenName('Saathiக்கு', 'ta-IN')).toBe('சாத்திக்கு');
    expect(spokenName('ସାହାଯ୍ୟ Saathi', 'od-IN')).toBe('ସାହାଯ୍ୟ ସାଥୀ');
    for (const lang of LANGS) if (lang !== 'en') expect(spokenName('Saathi', SPEECH_LOCALE[lang])).toMatch(LOCAL_NAME);
  });

  it('stays "Saathi" for English voices', () => {
    expect(spokenName('Saathi helps you', SPEECH_LOCALE.en)).toBe('Saathi helps you');
  });
});
