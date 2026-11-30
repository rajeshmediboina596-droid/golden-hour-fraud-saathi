/**
 * Locale registry for the seven "extra" languages (Tamil, Malayalam, Marathi, Bengali,
 * Gujarati, Punjabi, Odia). Each lives in its own lazily loaded chunk, so the first load
 * stays small; every lookup falls back to English for anything missing.
 *
 * The text in these files was machine-drafted with Sarvam (mayura, formal mode) by
 * scripts/i18n/translate.mjs and then checked automatically: every {placeholder}, number,
 * helpline and brand name in the English source must survive. See scripts/i18n/README.md.
 */
import type { ChannelId } from '../data/playbooks';
import type { QuestionId } from '../data/playbooks/questions';
import type { StepId } from '../data/playbooks/steps';
import type { PhraseKey } from '../lib/assist/text';
import type { ScriptKey } from '../lib/generate/script';
import type { StrKey, TimeWord } from '../lib/i18n';
import { isCoreLang, type ExtraLang, type Lang } from '../lib/types';

export interface Locale {
  ui: Partial<Record<StrKey, string>>;
  time: Partial<Record<TimeWord, string>>;
  steps: Partial<Record<StepId, string>>;
  questions: Partial<Record<QuestionId, string>>;
  /** playbook id -> title */
  titles: Record<string, string>;
  phrases: Partial<Record<PhraseKey, string>>;
  openers: string[];
  channels: Partial<Record<ChannelId, string>>;
  script: Partial<Record<ScriptKey, string>>;
  sample: { story: string; fraudsterId: string };
}

// one chunk per language (plain dynamic imports work in Vite, Vitest and Node alike)
const loaders: Record<ExtraLang, () => Promise<{ default: Locale }>> = {
  ta: () => import('./ta'),
  ml: () => import('./ml'),
  mr: () => import('./mr'),
  bn: () => import('./bn'),
  gu: () => import('./gu'),
  pa: () => import('./pa'),
  or: () => import('./or'),
};
const cache: Partial<Record<ExtraLang, Locale>> = {};
const listeners = new Set<() => void>();

/** The loaded locale for an extra language, or undefined (core languages, or not loaded yet). */
export function getLocale(lang: Lang): Locale | undefined {
  return isCoreLang(lang) ? undefined : cache[lang];
}

export const loadedLocales = (): Array<[ExtraLang, Locale]> => Object.entries(cache) as Array<[ExtraLang, Locale]>;

/** Load an extra language's text (no-op for the core four). Resolves when it can be used. */
export async function loadLocale(lang: Lang): Promise<void> {
  if (isCoreLang(lang) || cache[lang]) return;
  const load = loaders[lang];
  try {
    cache[lang] = (await load()).default;
    listeners.forEach((fn) => fn());
  } catch {
    // offline before the chunk was cached: the UI stays in English for that language
  }
}

/** Called after any locale finishes loading (the assistant's search index uses it). */
export function onLocaleLoaded(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Test helper: register a locale synchronously. */
export function registerLocale(lang: ExtraLang, locale: Locale): void {
  cache[lang] = locale;
  listeners.forEach((fn) => fn());
}
