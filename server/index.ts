/**
 * Saathi server: serves the built web app and three tiny APIs.
 *
 *   GET  /api/health   -> { ok: true, aiAvailable, aiProvider, sttAvailable }
 *   POST /api/extract  -> optional AI extraction (Sarvam if SARVAM_API_KEY is set, else Claude if
 *                         ANTHROPIC_API_KEY is set). With no key it answers
 *                         { aiAvailable: false, message: "AI key not set" } and the app keeps
 *                         using its on-device parser.
 *   POST /api/stt      -> optional Sarvam speech-to-text (raw audio body, <= 30 s). With no key it
 *                         answers { sttAvailable: false } and the browser's own recognizer is used.
 * Nothing is stored or logged.
 */
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import compression from 'compression';
import { SarvamError, sarvamAvailable, sarvamExtract, transcribe } from './sarvam.js';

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

/** Server-side safety net: the client already masks, but never forward an OTP/card number. */
export function scrub(text: string): string {
  return text
    .replace(/(?<![\w@])\d{4}([ -])\d{4}\1\d{4}\1\d{1,7}(?![\w@])/g, '••••••')
    .replace(/(?<![\w@])\d{13,19}(?![\w@])/g, '••••••')
    .replace(/((?:otp|pin|cvv|password|passcode|ओटीपी|पिन|ఓటీపీ|ಒಟಿಪಿ)\D{0,12})\d{3,8}/giu, '$1••••••');
}

let client: Anthropic | undefined;

async function aiExtract(text: string, lang: string): Promise<Record<string, unknown>> {
  if (sarvamAvailable()) return sarvamExtract(text, lang, SYSTEM, FIELD_SCHEMA);
  client ??= new Anthropic({ apiKey: API_KEY, timeout: 20_000, maxRetries: 1 });
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 1024,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: SYSTEM,
    output_config: { effort: 'low', format: { type: 'json_schema', schema: FIELD_SCHEMA } },
    messages: [{ role: 'user', content: `Language hint: ${lang}\n\nVictim said:\n${text}` }],
  });
  if (response.stop_reason === 'refusal') throw new Error('refused');
  const block = response.content.find((b) => b.type === 'text');
  if (!block || block.type !== 'text') throw new Error('no text');
  return JSON.parse(block.text) as Record<string, unknown>;
}

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=()');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });
  app.use(compression());
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiAvailable: aiAvailable(),
      aiProvider: aiProvider(),
      sttAvailable: sarvamAvailable(),
      message: aiAvailable() ? 'AI available' : 'AI key not set',
    });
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
      const fields = await aiExtract(scrub(text), lang);
      res.json({ aiAvailable: true, fields });
    } catch {
      // Fall back quietly: the client keeps its own deterministic result.
      res.status(502).json({ aiAvailable: true, error: 'AI extraction failed, using on-device parser' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'not found' });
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
    console.log(`Saathi listening on http://localhost:${PORT} (AI ${aiAvailable() ? 'enabled' : 'key not set, using on-device parser'})`);
  });
}
