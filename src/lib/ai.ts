/**
 * Optional server LLM (Sarvam or Claude) for the chat. Everything here is best-effort:
 * any failure returns undefined and the deterministic parser + canned questions carry on.
 */
import { extract, maskSensitive } from './extract';
import { findTime } from './extract/time';
import type { AiTurn, ChatMessage, FlowState } from './flow';
import { ASK_ORDER, FRAUD_TYPES, type AskField, type Fields, type FraudType, type Lang } from './types';

/** Convert the server's raw JSON fields to Fields (only well-formed values pass). */
/** LLM filler that means "not stated": never let it count as a collected field. */
const PLACEHOLDER = /^(?:null|none|nil|n\/?a|na|unknown|not (?:mentioned|given|known|specified|stated|provided|clear)|unspecified|-+|\?+|pata nahi|नहीं पता|తెలియదు|ಗೊತ್ತಿಲ್ಲ)\.?$/iu;

function text(v: unknown, max: number): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  if (!s || PLACEHOLDER.test(s)) return undefined;
  // a free-text field must never carry an OTP / card number into the complaint
  const safe = maskSensitive(s);
  return safe.count > 0 ? undefined : s.slice(0, max);
}

export function aiToFields(raw: Record<string, unknown> | null | undefined): Fields {
  const f: Fields = {};
  if (!raw || typeof raw !== 'object') return f;
  // "1.5 lakh" / "Rs. 25000": reuse the on-device amount parser rather than stripping characters
  const amount = typeof raw.amount === 'string' ? extract(raw.amount, { expect: 'amount' }).fields.amount : raw.amount;
  if (typeof amount === 'number' && Number.isFinite(amount) && amount > 0 && amount < 1e9) f.amount = Math.round(amount * 100) / 100;
  const bank = text(raw.bank, 60);
  if (bank) f.bank = extract(bank, { expect: 'bank' }).fields.bank ?? bank;
  const timeLabel = text(raw.timeLabel, 80);
  // "kal raat 9 baje" -> the parser's English label (the complaint is in English); else keep the LLM's phrase
  if (timeLabel) f.time = findTime(timeLabel, new Date(), true)?.info ?? { label: timeLabel };
  if (typeof raw.fraudType === 'string' && FRAUD_TYPES.includes(raw.fraudType as FraudType)) f.fraudType = raw.fraudType as FraudType;
  const phone = typeof raw.fraudsterPhone === 'string' ? raw.fraudsterPhone.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '') : '';
  if (/^[6-9]\d{9}$/.test(phone)) f.fraudsterPhone = phone;
  if (typeof raw.fraudsterUpi === 'string' && /^[\w.-]{2,}@[a-z]{2,}$/i.test(raw.fraudsterUpi.trim())) f.fraudsterUpi = raw.fraudsterUpi.trim().toLowerCase();
  // a 16-digit "UTR" that looks like a card number is dropped, same as the on-device parser
  if (typeof raw.utr === 'string' && /^[A-Z0-9]{10,22}$/i.test(raw.utr.trim()) && maskSensitive(`UTR ${raw.utr.trim()}`).count === 0) f.utr = raw.utr.trim().toUpperCase();
  return f;
}

export interface ChatRequest {
  text: string;
  lang: Lang;
  asking?: AskField;
  known: Record<string, string | number>;
  skipped: AskField[];
  history: { role: 'user' | 'assistant'; text: string }[];
}

/** What the LLM needs to know: masked text, what we already have, and the last few lines. */
export function buildChatRequest(state: FlowState, text: string, lang: Lang, render: (m: ChatMessage) => string): ChatRequest {
  const f = state.fields;
  const known: Record<string, string | number> = {};
  if (f.amount) known.amount = f.amount;
  if (f.bank) known.bank = f.bank;
  if (f.time?.label) known.time = f.time.label;
  if (f.fraudType) known.fraudType = f.fraudType;
  if (f.fraudsterPhone) known.fraudsterPhone = f.fraudsterPhone;
  if (f.fraudsterUpi) known.fraudsterUpi = f.fraudsterUpi;
  if (f.utr) known.utr = f.utr;
  return {
    text: extract(text).safeText,
    lang,
    asking: state.phase === 'asking' || state.phase === 'sms_optional' || state.resume === 'asking' || state.resume === 'sms_optional' ? state.asking : undefined,
    known,
    skipped: state.skipped,
    history: state.messages.slice(-8).map((m) => ({ role: m.role, text: render(m).slice(0, 400) })),
  };
}

const NEXT: (AskField | 'done')[] = [...ASK_ORDER, 'done'];

export function parseChatResponse(j: unknown, lang: Lang): AiTurn | undefined {
  if (!j || typeof j !== 'object') return undefined;
  const o = j as { fields?: Record<string, unknown>; reply?: unknown; next?: unknown };
  if (!o.fields && typeof o.reply !== 'string') return undefined;
  const next = typeof o.next === 'string' && NEXT.includes(o.next as AskField) ? (o.next as AskField | 'done') : undefined;
  return { fields: aiToFields(o.fields), reply: typeof o.reply === 'string' ? o.reply : undefined, next, lang };
}

export async function askChat(req: ChatRequest, timeoutMs = 9000, endpoint = '/api/chat'): Promise<AiTurn | undefined> {
  try {
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) return undefined;
    return parseChatResponse(await r.json(), req.lang);
  } catch {
    return undefined;
  }
}
