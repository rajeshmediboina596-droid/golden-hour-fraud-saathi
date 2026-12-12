/**
 * Optional Sarvam AI provider (https://docs.sarvam.ai), used only when SARVAM_API_KEY is set.
 *
 *  - Speech-to-text: POST https://api.sarvam.ai/speech-to-text  (model saaras:v4, <= 30 s audio)
 *  - Text-to-speech: POST https://api.sarvam.ai/text-to-speech  (model bulbul:v3, mp3 out)
 *  - Translation:    POST https://api.sarvam.ai/translate       (model mayura:v1)
 *  - LLM extraction: POST https://api.sarvam.ai/v1/chat/completions (model sarvam-105b-conversations)
 *
 * With no key none of these are called: the browser's Web Speech API and the on-device
 * rule-based parser do the work instead.
 *
 * Plain fetch, no SDK. The key is read from the environment and never logged or returned.
 */

// Read lazily: the server loads .env after this module is imported.
const base = (): string => process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
export const sttModel = (): string => process.env.SARVAM_STT_MODEL || 'saaras:v4';
export const llmModel = (): string => process.env.SARVAM_LLM_MODEL || 'sarvam-105b-conversations';

const key = (): string => process.env.SARVAM_API_KEY?.trim() || '';

/**
 * What Sarvam's own answers say about the account. A key can be set and still useless:
 * 402 means the credits are used up, 401/403 means the key is wrong or revoked. Then every
 * Sarvam feature reports itself unavailable for HOLD_MS, so the badge tells the truth
 * ("AI credits used up", not "AI key not set") and the app goes straight to the offline
 * path instead of failing call after call. After the hold it is tried again, so a top-up
 * starts working without a restart.
 */
export type SarvamStatus = 'ok' | 'no-key' | 'no-credits' | 'bad-key';
const HOLD_MS = 5 * 60_000;
let blocked: { status: 'no-credits' | 'bad-key'; until: number } | null = null;

/** Record an HTTP status from any Sarvam endpoint. */
export function noteSarvamHttp(status: number): void {
  if (status === 402) blocked = { status: 'no-credits', until: Date.now() + HOLD_MS };
  else if (status === 401 || status === 403) blocked = { status: 'bad-key', until: Date.now() + HOLD_MS };
  else if (status >= 200 && status < 300) blocked = null;
}

export function sarvamStatus(): SarvamStatus {
  if (!key()) return 'no-key';
  if (blocked && Date.now() < blocked.until) return blocked.status;
  return 'ok';
}

export const sarvamAvailable = (): boolean => sarvamStatus() === 'ok';

/** Test hook: forget what was learned about the account. */
export function resetSarvamStatus(): void {
  blocked = null;
  lastProbe = 0;
}

let lastProbe = 0;
/**
 * Cheapest possible real request (two characters through the translator), at most once per
 * HOLD_MS, so /api/health can show the account's real state when the page opens rather than
 * after the person's first message fails. A network error or timeout counts as "ok": only an
 * explicit 401/402/403 switches Sarvam off.
 */
export async function probeSarvam(timeoutMs = 3000): Promise<void> {
  if (!key() || Date.now() - lastProbe < HOLD_MS) return;
  lastProbe = Date.now();
  try {
    const res = await fetch(`${base()}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-subscription-key': key() },
      body: JSON.stringify({ input: 'Hi', source_language_code: 'en-IN', target_language_code: 'hi-IN', model: translateModel() }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    noteSarvamHttp(res.status);
  } catch {
    // unreachable right now: keep the current state
  }
}

/** UI language -> Sarvam BCP-47 code. Anything else lets Sarvam auto-detect. */
// Odia is "or" in the app and in browsers, "od-IN" at Sarvam
const LANG_CODES: Record<string, string> = {
  hi: 'hi-IN', te: 'te-IN', kn: 'kn-IN', en: 'en-IN',
  ta: 'ta-IN', ml: 'ml-IN', mr: 'mr-IN', bn: 'bn-IN', gu: 'gu-IN', pa: 'pa-IN', or: 'od-IN', od: 'od-IN',
};
export function sarvamLanguage(lang: string | undefined): string {
  if (!lang) return 'unknown';
  if (lang === 'or-IN') return 'od-IN';
  if (/^[a-z]{2,3}-IN$/.test(lang)) return lang;
  return LANG_CODES[lang] ?? 'unknown';
}

/** Map a browser MIME type (may include ";codecs=opus") to a filename Sarvam can sniff. */
export function audioFilename(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes('webm')) return 'speech.webm';
  if (m.includes('ogg') || m.includes('opus')) return 'speech.ogg';
  if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'speech.m4a';
  if (m.includes('mpeg') || m.includes('mp3')) return 'speech.mp3';
  if (m.includes('wav')) return 'speech.wav';
  return 'speech.webm';
}

export class SarvamError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call(path: string, init: RequestInit, timeoutMs: number): Promise<unknown> {
  const res = await fetch(`${base()}${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string>), 'api-subscription-key': key() },
    signal: AbortSignal.timeout(timeoutMs),
  });
  noteSarvamHttp(res.status);
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: string } };
  if (!res.ok) throw new SarvamError(body.error?.code || body.error?.message || `HTTP ${res.status}`, res.status);
  return body;
}

export interface Transcript {
  transcript: string;
  languageCode: string | null;
}

export async function transcribe(audio: Buffer, mime: string, lang?: string): Promise<Transcript> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(audio)], { type: mime.split(';')[0] || 'audio/webm' }), audioFilename(mime));
  form.append('model', sttModel());
  form.append('mode', 'transcribe');
  form.append('language_code', sarvamLanguage(lang));
  const j = (await call('/speech-to-text', { method: 'POST', body: form }, 30_000)) as { transcript?: string; language_code?: string | null };
  return { transcript: (j.transcript ?? '').trim(), languageCode: j.language_code ?? null };
}

// ---------------- text-to-speech (bulbul) ----------------

export const ttsModel = (): string => process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
/** Optional fixed speaker; when unset Sarvam's default voice for the model is used. */
const ttsSpeaker = (): string | undefined => process.env.SARVAM_TTS_SPEAKER?.trim() || undefined;

/** Languages bulbul speaks. Anything else (or "unknown") is spoken as Indian English. */
const TTS_LANGS = new Set(['bn-IN', 'en-IN', 'gu-IN', 'hi-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN']);
export function ttsLanguage(lang: string | undefined): string {
  const code = sarvamLanguage(lang);
  return TTS_LANGS.has(code) ? code : 'en-IN';
}

/**
 * Split text into pieces of at most `max` characters, preferring sentence ends
 * (".", "?", "!", "।", newline), then spaces. Never returns empty pieces.
 */
export function chunkText(text: string, max: number): string[] {
  const out: string[] = [];
  let rest = text.replace(/\s+/g, ' ').trim();
  while (rest.length > max) {
    const window = rest.slice(0, max + 1);
    let cut = Math.max(...['. ', '? ', '! ', '। ', '\n'].map((p) => window.lastIndexOf(p)));
    if (cut < max * 0.4) cut = window.lastIndexOf(' ');
    if (cut <= 0) cut = max;
    else cut += 1;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

export interface Speech {
  /** base64 audio pieces, played one after another */
  audios: string[];
  mime: string;
}

/** Speak `text` in `lang` with bulbul. Long text is split (Sarvam takes <= 2,500 characters per call). */
export async function synthesize(text: string, lang?: string): Promise<Speech> {
  const pieces = chunkText(text, 1500).slice(0, 4);
  const language_code = ttsLanguage(lang);
  const speaker = ttsSpeaker();
  const audios = await Promise.all(
    pieces.map(async (piece) => {
      const j = (await call(
        '/text-to-speech',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: piece,
            language_code,
            model: ttsModel(),
            ...(speaker ? { speaker } : {}),
            pace: 0.95,
            output_audio_codec: 'mp3',
            enable_preprocessing: true,
          }),
        },
        20_000,
      )) as { audios?: unknown };
      const a = Array.isArray(j.audios) ? j.audios.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
      if (!a.length) throw new SarvamError('no audio', 502);
      return a.join('');
    }),
  );
  return { audios, mime: 'audio/mpeg' };
}

// ---------------- translation (mayura) ----------------

export const translateModel = (): string => process.env.SARVAM_TRANSLATE_MODEL || 'mayura:v1';

export interface Translation {
  text: string;
  sourceLanguageCode: string | null;
}

/**
 * Translate between Indian languages and English. `source` may be "auto" (mayura detects
 * romanized Hinglish too). Long input is split into <= 900-character pieces.
 */
export async function translate(text: string, source: string | undefined, target: string): Promise<Translation> {
  const src = source === 'auto' || !source ? 'auto' : sarvamLanguage(source);
  const tgt = sarvamLanguage(target);
  if (tgt === 'unknown') throw new SarvamError('unsupported target language', 400);
  const pieces = chunkText(text, 900).slice(0, 5);
  let detected: string | null = null;
  const parts = await Promise.all(
    pieces.map(async (input) => {
      const j = (await call(
        '/translate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            input,
            source_language_code: src === 'unknown' ? 'auto' : src,
            target_language_code: tgt,
            model: translateModel(),
            mode: 'formal',
            numerals_format: 'international',
          }),
        },
        20_000,
      )) as { translated_text?: unknown; source_language_code?: unknown };
      if (typeof j.translated_text !== 'string') throw new SarvamError('no translation', 502);
      if (!detected && typeof j.source_language_code === 'string') detected = j.source_language_code;
      return j.translated_text.trim();
    }),
  );
  return { text: parts.join(' ').trim(), sourceLanguageCode: detected };
}

/**
 * Ask sarvam-105b-conversations for a strict-JSON answer.
 * `system`, `user` and `schema` come from the caller so both providers share one contract.
 */
export async function sarvamJson(system: string, user: string, schema: object, name = 'answer', maxTokens = 600): Promise<Record<string, unknown>> {
  const ask = (responseFormat: object) =>
    call(
      '/v1/chat/completions',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: llmModel(),
          temperature: 0.1,
          max_tokens: maxTokens,
          reasoning_effort: null,
          response_format: responseFormat,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      },
      20_000,
    ) as Promise<{ choices?: { message?: { content?: string | null } }[] }>;
  let j;
  try {
    j = await ask({ type: 'json_schema', json_schema: { name, schema, strict: true } });
  } catch (e) {
    // If the strict schema is rejected, fall back to plain JSON mode (the system prompt lists the keys).
    if (!(e instanceof SarvamError) || e.status !== 400) throw e;
    j = await ask({ type: 'json_object' });
  }
  const content = j.choices?.[0]?.message?.content;
  if (!content) throw new SarvamError('empty reply', 502);
  return parseJsonObject(content);
}

/** Tolerate ```json fences or stray prose around the object. */
export function parseJsonObject(content: string): Record<string, unknown> {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start < 0 || end < start) throw new SarvamError('reply was not JSON', 502);
  const parsed = JSON.parse(content.slice(start, end + 1)) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new SarvamError('reply was not a JSON object', 502);
  return parsed as Record<string, unknown>;
}
