/**
 * Optional Sarvam AI provider (https://docs.sarvam.ai), used only when SARVAM_API_KEY is set.
 *
 *  - Speech-to-text: POST https://api.sarvam.ai/speech-to-text  (model saaras:v4, <= 30 s audio)
 *  - LLM extraction: POST https://api.sarvam.ai/v1/chat/completions (model sarvam-105b-conversations)
 *
 * Plain fetch, no SDK. The key is read from the environment and never logged or returned.
 */

// Read lazily: the server loads .env after this module is imported.
const base = (): string => process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
export const sttModel = (): string => process.env.SARVAM_STT_MODEL || 'saaras:v4';
export const llmModel = (): string => process.env.SARVAM_LLM_MODEL || 'sarvam-105b-conversations';

const key = (): string => process.env.SARVAM_API_KEY?.trim() || '';
export const sarvamAvailable = (): boolean => key().length > 0;

/** UI language -> Sarvam BCP-47 code. Anything else lets Sarvam auto-detect. */
const LANG_CODES: Record<string, string> = { hi: 'hi-IN', te: 'te-IN', kn: 'kn-IN', en: 'en-IN' };
export function sarvamLanguage(lang: string | undefined): string {
  if (!lang) return 'unknown';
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

/**
 * Ask sarvam-105b-conversations for the complaint fields as strict JSON.
 * `system` and `schema` come from the caller so both providers share one contract.
 */
export async function sarvamExtract(text: string, lang: string, system: string, schema: object): Promise<Record<string, unknown>> {
  const ask = (responseFormat: object) =>
    call(
      '/v1/chat/completions',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: llmModel(),
          temperature: 0.1,
          max_tokens: 600,
          reasoning_effort: null,
          response_format: responseFormat,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: `Language hint: ${lang}\n\nVictim said:\n${text}` },
          ],
        }),
      },
      20_000,
    ) as Promise<{ choices?: { message?: { content?: string | null } }[] }>;
  let j;
  try {
    j = await ask({ type: 'json_schema', json_schema: { name: 'fraud_fields', schema, strict: true } });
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
