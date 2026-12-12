/**
 * Saathi server: serves the built web app and three tiny APIs.
 *
 *   GET  /api/health   -> { ok: true, aiAvailable, aiProvider, sttAvailable, ttsAvailable, translateAvailable }
 *   POST /api/extract  -> optional AI extraction (Sarvam if SARVAM_API_KEY is set, else Claude if
 *                         ANTHROPIC_API_KEY is set). With no key it answers
 *                         { aiAvailable: false, message: "AI key not set" } and the app keeps
 *                         using its on-device parser.
 *   POST /api/stt      -> optional Sarvam speech-to-text (raw audio body, <= 30 s). With no key it
 *                         answers { sttAvailable: false } and the browser's own recognizer is used.
 *   POST /api/tts      -> optional Sarvam text-to-speech { text, lang } -> { audios: [base64 mp3] }.
 *                         With no key: { ttsAvailable: false } and the browser's speechSynthesis speaks.
 *   POST /api/assist   -> AI mode of the open-ended assistant: { lang, messages } -> server-sent
 *                         events { delta } ... { done }. With no key: { aiAvailable: false,
 *                         message: "AI key not set" } and the browser's offline playbooks answer.
 *   POST /api/translate-> optional Sarvam translation { text, source, target } -> { translatedText }.
 *                         With no key: { translateAvailable: false } and the UI hides translations.
 * Nothing is stored or logged.
 */
import { limitsFromEnv, rateLimit, type Limits } from './ratelimit.js';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import compression from 'compression';
import { SarvamError, probeSarvam, sarvamAvailable, sarvamJson, sarvamStatus, synthesize, transcribe, translate } from './sarvam.js';
import { assistSystem, readAssistBody, streamSarvam } from './assist.js';

const here = path.dirname(fileURLToPath(import.meta.url));
// Local dev convenience: read ./.env if present (Docker passes env vars instead). Never in tests.
if (!process.env.VITEST) {
  const envFile = path.resolve(here, '../.env');
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
}
const DIST = process.env.STATIC_DIR ?? path.resolve(here, '../dist');
const PORT = Number(process.env.PORT ?? 8080);
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-opus-5-5';
const API_KEY = process.env.ANTHROPIC_API_KEY?.trim() || '';

export const anthropicAvailable = (): boolean => API_KEY.length > 0;
export const aiProvider = (): 'sarvam' | 'anthropic' | null => (sarvamAvailable() ? 'sarvam' : anthropicAvailable() ? 'anthropic' : null);
export const aiAvailable = (): boolean => aiProvider() !== null;

const FRAUD_TYPES = [
  'fake_bank_call', 'otp_shared', 'upi_collect', 'fake_customer_care', 'qr_scam',
  'investment_scam', 'remote_access', 'phishing_link', 'lottery_job', 'other',
] as const;

const FIELD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    amount: { type: ['number', 'null'], description: 'Amount lost in rupees' },
    bank: { type: ['string', 'null'], description: 'Victim bank, e.g. "SBI", "HDFC"' },
    timeLabel: { type: ['string', 'null'], description: 'When it happened, short English phrase' },
    fraudType: { type: ['string', 'null'], enum: [...FRAUD_TYPES, null] },
    fraudsterPhone: { type: ['string', 'null'], description: '10-digit Indian mobile, digits only' },
    fraudsterUpi: { type: ['string', 'null'], description: 'UPI ID like name@ybl' },
    utr: { type: ['string', 'null'], description: 'UTR / UPI reference number' },
  },
  required: ['amount', 'bank', 'timeLabel', 'fraudType', 'fraudsterPhone', 'fraudsterUpi', 'utr'],
} as const;

const SYSTEM = `You extract facts from a fraud victim's account (Hindi, Telugu, Kannada, English or mixed) so a complaint can be filed with India's 1930 cybercrime helpline.
Return only a JSON object with exactly these keys: amount, bank, timeLabel, fraudType, fraudsterPhone, fraudsterUpi, utr.
fraudType is one of: ${FRAUD_TYPES.join(', ')}. Use null for anything not clearly stated. Never invent values.
Never output OTPs, PINs, CVVs, passwords or card numbers; masked values look like ••••••.`;

/** Devanagari / Telugu / Kannada digits to ASCII, so "ओटीपी ४८२९१३" can't slip past the patterns below. */
function asciiDigits(text: string): string {
  return text.replace(/[०-९౦-౯೦-೯]/g, (c) => {
    const code = c.charCodeAt(0);
    const zero = code >= 0x0ce6 ? 0x0ce6 : code >= 0x0c66 ? 0x0c66 : 0x0966; // Kannada / Telugu / Devanagari zero
    return String(code - zero);
  });
}

const SECRET_WORD = String.raw`(?:otp|(?<![a-z])m?pin(?![a-z])|cvv|cvc|password|passcode|(?<![a-z])code(?![a-z])|ओटीपी|पिन|सीवीवी|ఓటీపీ|ఓటిపి|పిన్|ಒಟಿಪಿ|ಓಟಿಪಿ|ಪಿನ್)`;
const SECRET_AFTER = new RegExp(String.raw`(${SECRET_WORD}\D{0,12}?)\d(?:[ -]?\d){2,7}(?!\d)`, 'giu');
const DIGIT_WORD = String.raw`(?:zero|one|two|three|four|five|six|seven|eight|nine|shunya|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau)`;
/** "OTP four eight two nine one three": a secret read out as words */
const SECRET_WORDS_AFTER = new RegExp(String.raw`(${SECRET_WORD}(?:\s+\S+){0,2}?\s+)${DIGIT_WORD}(?:[\s,-]+${DIGIT_WORD}){2,7}(?![a-z])`, 'giu');
const SECRET_BEFORE = new RegExp(String.raw`(?<![\d,.₹])\d{4,8}(\s*(?:was|is|tha|thi|hai|था|है)?\s*${SECRET_WORD})`, 'giu');

/** Server-side safety net: the client already masks, but never forward an OTP/card number. */
export function scrub(text: string): string {
  return asciiDigits(text)
    .replace(/(?<![\w@])\d{4}([ -])\d{4}\1\d{4}\1\d{1,7}(?![\w@])/g, '••••••')
    .replace(/(?<![\w@])\d{13,19}(?![\w@])/g, '••••••')
    .replace(SECRET_AFTER, '$1••••••')
    .replace(SECRET_WORDS_AFTER, '$1••••••')
    .replace(SECRET_BEFORE, '••••••$1');
}

const FIELD_KEYS = ['amount', 'bank', 'timeLabel', 'fraudType', 'fraudsterPhone', 'fraudsterUpi', 'utr'] as const;

/** Only the expected keys, only finite numbers / short strings, and a string holding a secret is dropped. */
export function cleanFields(raw: unknown): Record<string, string | number | null> {
  const out: Record<string, string | number | null> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const k of FIELD_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'string' && v.trim()) {
      const clean = scrub(v.trim().slice(0, 120));
      out[k] = clean.includes('••••••') ? null : clean;
    } else out[k] = null;
  }
  return out;
}

let client: Anthropic | undefined;

/** One JSON answer from whichever LLM is configured (Sarvam first, then Claude). */
async function llmJson(system: string, user: string, schema: object, name: string, maxTokens: number): Promise<Record<string, unknown>> {
  if (sarvamAvailable()) return sarvamJson(system, user, schema, name, maxTokens);
  client ??= new Anthropic({ apiKey: API_KEY, timeout: 20_000, maxRetries: 1 });
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: Math.max(maxTokens, 1024),
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: schema as Record<string, unknown> } },
    messages: [{ role: 'user', content: user }],
  });
  if (response.stop_reason === 'refusal') throw new Error('refused');
  const block = response.content.find((b) => b.type === 'text');
  if (!block || block.type !== 'text') throw new Error('no text');
  return JSON.parse(block.text) as Record<string, unknown>;
}

const aiExtract = (text: string, lang: string) => llmJson(SYSTEM, `Language hint: ${lang}\n\nVictim said:\n${text}`, FIELD_SCHEMA, 'fraud_fields', 600);

// ---------------- chat: the LLM writes Saathi's replies ----------------

const ASK_ORDER = ['amount', 'bank', 'time', 'fraudType', 'fraudsterId', 'utr'] as const;
const NEXT = [...ASK_ORDER, 'done'] as const;
const LANG_NAMES: Record<string, string> = {
  hi: 'Hindi, in Devanagari script',
  te: 'Telugu, in Telugu script',
  kn: 'Kannada, in Kannada script',
  ta: 'Tamil, in Tamil script',
  ml: 'Malayalam, in Malayalam script',
  mr: 'Marathi, in Devanagari script',
  bn: 'Bengali, in Bengali script',
  gu: 'Gujarati, in Gujarati script',
  pa: 'Punjabi, in Gurmukhi script',
  or: 'Odia, in Odia script',
  en: 'simple Indian English',
};

const CHAT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    fields: FIELD_SCHEMA,
    reply: { type: 'string', description: "Saathi's next message to the person" },
    next: { type: 'string', enum: [...NEXT], description: 'What the reply asks for, or "done"' },
  },
  required: ['fields', 'reply', 'next'],
} as const;

export function chatSystem(lang: string): string {
  return `You are Saathi, a calm, warm helper for someone in India who has just lost money to a UPI or fake-bank-call fraud. You help them get their details ready for the 1930 cybercrime helpline call. You do not file anything yourself.

Each turn you get the details already collected, the items the person chose to skip, the recent chat, and their latest message. Return JSON with:
- "fields": only details clearly stated in the LATEST message, else null. amount = rupees as a number; bank = the victim's bank; timeLabel = when it happened, short English phrase; fraudType = one of ${FRAUD_TYPES.join(', ')}; fraudsterPhone = 10-digit mobile, digits only; fraudsterUpi = UPI ID like name@ybl; utr = UTR / UPI reference number. Never invent values.
- "reply": ONE short message (at most 2 sentences, under 200 characters) in ${LANG_NAMES[lang] ?? LANG_NAMES.en}. Briefly and kindly acknowledge what they said, then ask ONE question about the first item in this order that is still missing and not skipped: amount, bank, time, fraudType (what happened: OTP shared, fake bank call, collect request, QR, link, app...), fraudsterId (the fraudster's phone number or UPI ID), utr (UTR / transaction reference; suggest pasting the bank's debit SMS). If nothing is missing, say you have everything and they can check the complaint below. If they asked a question, answer it in one short sentence first.
- "next": the item your question asks about (${NEXT.join(', ')}).

Rules: never ask for, repeat or mention digits of an OTP, PIN, CVV, password or card number (masked values look like ••••••). Never say the complaint is filed or the money is frozen; only 1930 / cybercrime.gov.in can do that. If they say they do not have an optional item (fraudType, fraudsterId, utr), treat it as skipped and move on. amount, bank and time are required: if they try to skip one, gently ask again. No markdown, no emojis.`;
}

export interface ChatBody {
  text: string;
  lang: string;
  asking?: string;
  known: Record<string, unknown>;
  skipped: string[];
  history: { role: string; text: string }[];
}

/** Validate and trim the request so only small, masked, expected data reaches the LLM. */
export function readChatBody(body: unknown): ChatBody | undefined {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = typeof b.text === 'string' ? scrub(b.text.slice(0, 2000)).trim() : '';
  if (!text) return undefined;
  const lang = typeof b.lang === 'string' && b.lang in LANG_NAMES ? b.lang : 'en';
  const asking = typeof b.asking === 'string' && (ASK_ORDER as readonly string[]).includes(b.asking) ? b.asking : undefined;
  const known: Record<string, unknown> = {};
  if (b.known && typeof b.known === 'object') {
    for (const [k, v] of Object.entries(b.known as Record<string, unknown>).slice(0, 12)) {
      if (typeof v === 'number' || typeof v === 'string') known[k.slice(0, 20)] = typeof v === 'string' ? scrub(v.slice(0, 80)) : v;
    }
  }
  const skipped = Array.isArray(b.skipped) ? b.skipped.filter((x): x is string => typeof x === 'string' && (ASK_ORDER as readonly string[]).includes(x)) : [];
  const history = Array.isArray(b.history)
    ? (b.history as unknown[])
        .slice(-8)
        .filter((m): m is { role: string; text: string } => !!m && typeof m === 'object' && typeof (m as { text?: unknown }).text === 'string')
        .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', text: scrub(m.text.slice(0, 400)) }))
    : [];
  return { text, lang, asking, known, skipped, history };
}

export function chatUserPrompt(c: ChatBody): string {
  const lines = c.history.map((m) => `${m.role === 'user' ? 'Person' : 'Saathi'}: ${m.text}`).join('\n');
  return [
    `Already collected: ${Object.keys(c.known).length ? JSON.stringify(c.known) : 'nothing yet'}`,
    `Skipped by the person: ${c.skipped.length ? c.skipped.join(', ') : 'none'}`,
    c.asking ? `Saathi's last question was about: ${c.asking}` : "This is the person's first message.",
    lines ? `Recent chat:\n${lines}` : '',
    `Latest message from the person:\n${c.text}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Clean the LLM reply: short, one paragraph, and no OTP/card-like numbers. */
export function cleanReply(reply: unknown): string | undefined {
  if (typeof reply !== 'string') return undefined;
  const r = scrub(reply.replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim());
  return r && r.length <= 400 ? r : undefined;
}

export function createApp(limits?: Limits): express.Express {
  const app = express();
  app.disable('x-powered-by');
  // behind Vercel / Render the client address is in X-Forwarded-For (one proxy hop); never trust it when exposed directly
  const hops = process.env.TRUST_PROXY ?? (process.env.VERCEL || process.env.RENDER ? '1' : '');
  if (hops) app.set('trust proxy', Number.isInteger(Number(hops)) ? Number(hops) : hops);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });
  app.use(compression());
  // unit tests make hundreds of calls from one address: limits apply there only when a test passes them in
  const active = limits ?? (process.env.VITEST ? undefined : limitsFromEnv());
  if (active) app.use('/api', rateLimit(active));
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', async (_req, res) => {
    // a key that is set but out of credits must not show "AI mode" (one tiny real request, cached)
    if (!process.env.VITEST) await probeSarvam();
    const status = sarvamStatus();
    const sarvamText = { ok: 'Sarvam AI available', 'no-key': 'Sarvam key not set', 'no-credits': 'Sarvam credits used up', 'bad-key': 'Sarvam key not accepted' }[status];
    res.json({
      ok: true,
      aiAvailable: aiAvailable(),
      aiProvider: aiProvider(),
      sttAvailable: sarvamAvailable(),
      ttsAvailable: sarvamAvailable(),
      translateAvailable: sarvamAvailable(),
      /** why AI is off: 'no-key' | 'no-credits' | 'bad-key' (Sarvam's own answer), or 'ok' */
      sarvamStatus: status,
      message: aiAvailable() ? 'AI available' : status === 'no-key' ? 'AI key not set' : sarvamText,
      sarvam: sarvamText,
    });
  });

  app.post('/api/assist', async (req, res) => {
    if (!aiAvailable()) {
      res.json({ aiAvailable: false, message: 'AI key not set' });
      return;
    }
    const body = readAssistBody(req.body, scrub);
    if (!body) {
      res.status(400).json({ aiAvailable: true, error: 'messages are required' });
      return;
    }
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    const send = (o: object) => {
      res.write(`data: ${JSON.stringify(o)}

`);
      (res as unknown as { flush?: () => void }).flush?.(); // compression middleware buffers otherwise
    };
    const ctrl = new AbortController();
    res.on('close', () => ctrl.abort());
    try {
      let full: string;
      if (sarvamAvailable()) {
        full = await streamSarvam(body, (d) => send({ delta: d }), ctrl.signal);
      } else {
        client ??= new Anthropic({ apiKey: API_KEY, timeout: 20_000, maxRetries: 1 });
        const r = await client.messages.create({
          model: MODEL,
          max_tokens: 1024,
          system: assistSystem(body.lang, body.context),
          messages: body.messages.map((m) => ({ role: m.role, content: m.text })),
        });
        full = r.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
        send({ delta: full });
      }
      if (!full.trim()) throw new Error('empty');
      send({ done: true, provider: aiProvider() });
    } catch {
      if (!res.writableEnded) send({ error: 'AI reply failed, using offline guidance' });
    }
    res.end();
  });

  app.post('/api/tts', async (req, res) => {
    if (!sarvamAvailable()) {
      res.json({ ttsAvailable: false, message: 'Sarvam key not set' });
      return;
    }
    // never read an OTP / card number aloud through a third-party voice
    const text = typeof req.body?.text === 'string' ? scrub(req.body.text.slice(0, 6000)).trim() : '';
    const lang = typeof req.body?.lang === 'string' ? req.body.lang.slice(0, 8) : 'en';
    if (!text) {
      res.status(400).json({ ttsAvailable: true, error: 'text is required' });
      return;
    }
    try {
      const out = await synthesize(text, lang);
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ttsAvailable: true, audios: out.audios, mime: out.mime });
    } catch (e) {
      const status = e instanceof SarvamError && e.status === 429 ? 429 : 502;
      res.status(status).json({ ttsAvailable: true, error: 'Voice service failed, using the device voice' });
    }
  });

  app.post('/api/translate', async (req, res) => {
    if (!sarvamAvailable()) {
      res.json({ translateAvailable: false, message: 'Sarvam key not set' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? scrub(req.body.text.slice(0, 4000)).trim() : '';
    const source = typeof req.body?.source === 'string' ? req.body.source.slice(0, 8) : 'auto';
    const target = typeof req.body?.target === 'string' ? req.body.target.slice(0, 8) : '';
    if (!text || !target) {
      res.status(400).json({ translateAvailable: true, error: 'text and target are required' });
      return;
    }
    try {
      const out = await translate(text, source, target);
      res.json({ translateAvailable: true, translatedText: scrub(out.text), sourceLanguageCode: out.sourceLanguageCode });
    } catch (e) {
      const status = e instanceof SarvamError && (e.status === 429 || e.status === 400) ? e.status : 502;
      res.status(status).json({ translateAvailable: true, error: 'Translation failed' });
    }
  });

  app.post('/api/chat', async (req, res) => {
    if (!aiAvailable()) {
      res.json({ aiAvailable: false, message: 'AI key not set' });
      return;
    }
    const body = readChatBody(req.body);
    if (!body) {
      res.status(400).json({ aiAvailable: true, error: 'text is required' });
      return;
    }
    try {
      const out = await llmJson(chatSystem(body.lang), chatUserPrompt(body), CHAT_SCHEMA, 'saathi_turn', 700);
      const next = typeof out.next === 'string' && (NEXT as readonly string[]).includes(out.next) ? out.next : undefined;
      const fields = cleanFields(out.fields);
      res.json({ aiAvailable: true, provider: aiProvider(), fields, reply: cleanReply(out.reply), next });
    } catch {
      res.status(502).json({ aiAvailable: true, error: 'AI chat failed, using on-device parser' });
    }
  });

  app.post('/api/stt', express.raw({ type: ['audio/*', 'video/webm', 'application/octet-stream'], limit: '3mb' }), async (req, res) => {
    if (!sarvamAvailable()) {
      res.json({ sttAvailable: false, message: 'Sarvam key not set' });
      return;
    }
    const audio = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (audio.length < 200) {
      res.status(400).json({ sttAvailable: true, error: 'audio is required' });
      return;
    }
    const lang = typeof req.query.lang === 'string' ? req.query.lang.slice(0, 8) : undefined;
    try {
      const out = await transcribe(audio, req.get('content-type') ?? 'audio/webm', lang);
      res.json({ sttAvailable: true, transcript: out.transcript, languageCode: out.languageCode });
    } catch (e) {
      const status = e instanceof SarvamError && e.status === 429 ? 429 : 502;
      res.status(status).json({ sttAvailable: true, error: 'Speech service failed, please try again or type' });
    }
  });

  app.post('/api/extract', async (req, res) => {
    if (!aiAvailable()) {
      res.json({ aiAvailable: false, message: 'AI key not set' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.slice(0, 4000) : '';
    const lang = typeof req.body?.lang === 'string' ? req.body.lang.slice(0, 8) : 'en';
    if (!text.trim()) {
      res.status(400).json({ aiAvailable: true, error: 'text is required' });
      return;
    }
    try {
      const fields = cleanFields(await aiExtract(scrub(text), lang));
      res.json({ aiAvailable: true, fields });
    } catch {
      // Fall back quietly: the client keeps its own deterministic result.
      res.status(502).json({ aiAvailable: true, error: 'AI extraction failed, using on-device parser' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not found' });
  });

  // Malformed / oversized JSON: a small JSON answer, no stack trace, nothing logged (the body may hold personal data).
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const raw = (err as { status?: unknown } | null)?.status;
    const status = typeof raw === 'number' && raw >= 400 && raw < 600 ? raw : 500;
    res.status(status).json({ error: status === 413 ? 'request too large' : status < 500 ? 'bad request' : 'server error' });
  });

  if (fs.existsSync(DIST)) {
    app.use(
      express.static(DIST, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(DIST, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.type('text').send('Saathi API is running. Build the web app with "npm run build".');
    });
  }
  return app;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  createApp().listen(PORT, () => {
    console.log(`Saathi listening on http://localhost:${PORT} (AI ${aiAvailable() ? `enabled: ${aiProvider()}` : 'key not set, using on-device parser'}; Sarvam ${sarvamAvailable() ? 'speech + translation on' : 'key not set, using browser Web Speech API'})`);
  });
}
