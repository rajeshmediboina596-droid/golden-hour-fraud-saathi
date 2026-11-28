/**
 * Optional Sarvam translation (mayura) through our server's /api/translate.
 * Best-effort only: any failure returns undefined and the UI simply shows no translation.
 * Input is masked on this device first (OTP / card numbers never leave the phone).
 */
import { maskSensitive } from './extract';
import { scrubOutput } from './extract/mask';
import { SPEECH_LOCALE, type Lang } from './types';

const cache = new Map<string, string>();

export interface TranslateOptions {
  /** a UI language, a BCP-47 code like "hi-IN", or "auto" (default) to let Sarvam detect it */
  source?: Lang | 'auto' | string;
  timeoutMs?: number;
  endpoint?: string;
}

const code = (l: string): string => (l in SPEECH_LOCALE ? SPEECH_LOCALE[l as Lang] : l);

export async function translateText(text: string, target: Lang, opts: TranslateOptions = {}): Promise<string | undefined> {
  const safe = maskSensitive(text).text.trim();
  if (!safe) return undefined;
  const source = code(opts.source ?? 'auto');
  const key = `${source}>${target}|${safe}`;
  const hit = cache.get(key);
  if (hit) return hit;
  try {
    const r = await fetch(opts.endpoint ?? '/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: safe, source, target: code(target) }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 12_000),
    });
    if (!r.ok) return undefined;
    const j = (await r.json().catch(() => ({}))) as { translatedText?: unknown };
    if (typeof j.translatedText !== 'string' || !j.translatedText.trim()) return undefined;
    // the reply is shown and may be copied into the complaint: mask anything secret-looking again
    const out = scrubOutput(j.translatedText.trim()).slice(0, 4000);
    if (cache.size >= 30) cache.delete(cache.keys().next().value as string);
    cache.set(key, out);
    return out;
  } catch {
    return undefined;
  }
}

/** For tests. */
export function clearTranslationCache(): void {
  cache.clear();
}
