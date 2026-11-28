import { extract, mergeFields } from './extract';
import type { AskField, Fields, Lang } from './types';
import { ASK_ORDER, REQUIRED_FIELDS } from './types';
import type { StrKey } from './i18n';

/**
 * Conversation state machine (pure reducer, no React):
 *   idle -> listening -> extracting -> asking(field) -> sms_optional -> review -> result
 * Rules: never ask for something already known, one question at a time, optional fields can be
 * skipped, later answers correct earlier ones ("no, it was 25,000").
 */

export type Phase = 'idle' | 'listening' | 'extracting' | 'asking' | 'sms_optional' | 'review' | 'result';

export interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  /** i18n key for assistant lines (so a language switch re-renders them) */
  key?: StrKey;
  params?: Record<string, string>;
  /** literal text (user lines, already masked; or an LLM reply) */
  text?: string;
  /** language of an LLM reply; on a language switch the i18n `key` is shown instead */
  aiLang?: Lang;
  tone?: 'info' | 'warn' | 'success';
}

/** One LLM turn from /api/chat: extra fields plus a natural reply that asks about `next`. */
export interface AiTurn {
  fields: Fields;
  reply?: string;
  next?: AskField | 'done';
  lang: Lang;
}

export interface FlowState {
  phase: Phase;
  /** phase to return to after listening / extracting */
  resume: Phase;
  fields: Fields;
  skipped: AskField[];
  asking?: AskField;
  messages: ChatMessage[];
  maskedTotal: number;
  /** fields filled by the latest input (for the checklist animation) */
  lastFilled: AskField[];
  misses: number;
  nextId: number;
}

export type FlowEvent =
  | { type: 'START_LISTENING' }
  | { type: 'STOP_LISTENING' }
  | { type: 'BEGIN_PROCESSING' }
  | { type: 'USER_INPUT'; text: string; now?: Date; ai?: AiTurn }
  | { type: 'SET_FIELD'; field: AskField; value: Partial<Fields>; label: string }
  | { type: 'SKIP'; label?: string }
  | { type: 'CONFIRM' }
  | { type: 'EDIT'; patch: Partial<Record<keyof Fields, Fields[keyof Fields] | null>> }
  | { type: 'BACK' }
  /** Optional AI result: fills only fields we don't already have. */
  | { type: 'ENRICH'; fields: Fields }
  | { type: 'RESET' }
  | { type: 'RESTORE'; state: FlowState };

export const initialState: FlowState = {
  phase: 'idle',
  resume: 'idle',
  fields: {},
  skipped: [],
  asking: undefined,
  messages: [],
  maskedTotal: 0,
  lastFilled: [],
  misses: 0,
  nextId: 1,
};

export function isCollected(fields: Fields, f: AskField): boolean {
  switch (f) {
    case 'amount':
      return typeof fields.amount === 'number' && fields.amount > 0;
    case 'bank':
      return Boolean(fields.bank);
    case 'time':
      return Boolean(fields.time?.label);
    case 'fraudType':
      return Boolean(fields.fraudType);
    case 'fraudsterId':
      return Boolean(fields.fraudsterPhone || fields.fraudsterUpi);
    case 'utr':
      return Boolean(fields.utr);
  }
}

export function requiredDone(fields: Fields): boolean {
  return REQUIRED_FIELDS.every((f) => isCollected(fields, f));
}

export function nextField(fields: Fields, skipped: AskField[]): AskField | undefined {
  return ASK_ORDER.find((f) => !isCollected(fields, f) && !skipped.includes(f));
}

const SKIP_RE =
  /^(?:skip|no|nope|none|i don'?t (?:have|know)(?: it)?|don'?t (?:have|know)|not sure|no idea|pata nahi|nahi pata|maloom nahi|nahi hai|nahin hai|nahi|mere paas nahi hai|मेरे पास नहीं है|पता नहीं|नहीं पता|मालूम नहीं|नहीं है|नहीं|telidu|teliyadu|ledu|naa daggara ledu|నా దగ్గర లేదు|తెలియదు|లేదు|nanna bali illa|ನನ್ನ ಬಳಿ ಇಲ್ಲ|gottilla|illa|ಗೊತ್ತಿಲ್ಲ|ಇಲ್ಲ)[\s.!।]*$/iu;

export function isSkipIntent(text: string): boolean {
  return SKIP_RE.test(text.trim());
}

function push(state: FlowState, msg: Omit<ChatMessage, 'id'>): FlowState {
  return { ...state, messages: [...state.messages, { ...msg, id: state.nextId }], nextId: state.nextId + 1 };
}

function filledBetween(before: Fields, after: Fields): AskField[] {
  return ASK_ORDER.filter((f) => !isCollected(before, f) && isCollected(after, f));
}

function changedBetween(before: Fields, after: Fields): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

/** Move to the next question, the SMS step, or review. */
function advance(state: FlowState, opts: { repeat?: boolean } = {}): FlowState {
  if (state.phase === 'result') return state;
  const f = nextField(state.fields, state.skipped);
  if (!f) {
    if (state.phase === 'review') return state;
    return push({ ...state, phase: 'review', resume: 'review', asking: undefined, misses: 0 }, { role: 'assistant', key: 'a.done', tone: 'success' });
  }
  const phase: Phase = f === 'utr' ? 'sms_optional' : 'asking';
  if (state.asking === f && !opts.repeat && state.phase === phase) return state;
  const next = { ...state, phase, resume: phase, asking: f, misses: state.asking === f ? state.misses : 0 };
  return push(next, { role: 'assistant', key: `q.${f}` as StrKey });
}

/** AI values only fill gaps: never override what the user already gave or the parser found this turn. */
function aiGaps(before: Fields, det: Fields, ai: Fields): Fields {
  const out: Fields = {};
  const has = (f: Fields, k: keyof Fields) => f[k] !== undefined;
  for (const k of Object.keys(ai) as (keyof Fields)[]) {
    if (k === 'fraudTags' || has(before, k) || has(det, k)) continue;
    if ((k === 'fraudsterPhone' || k === 'fraudsterUpi') && (before.fraudsterPhone || before.fraudsterUpi)) continue;
    (out as Record<string, unknown>)[k] = ai[k];
  }
  return out;
}

/**
 * Swap this turn's canned assistant lines for the LLM reply, but only when the LLM asked about the
 * same thing the state machine decided to ask next. Safety notes (masked numbers) always stay.
 */
function applyAiReply(before: FlowState, after: FlowState, ai: AiTurn): FlowState {
  const reply = ai.reply?.trim();
  if (!reply || reply.length > 400) return after;
  const expected = after.phase === 'review' || after.phase === 'result' ? 'done' : after.asking;
  if (!ai.next || ai.next !== expected) return after;
  const fresh = after.messages.slice(before.messages.length);
  const canned = fresh.filter((m) => m.role === 'assistant' && m.key !== 'a.masked');
  if (canned.length === 0) return after;
  const fallback = canned[canned.length - 1];
  const kept = fresh.filter((m) => !canned.includes(m));
  const msg: ChatMessage = { id: fallback.id, role: 'assistant', key: fallback.key, params: fallback.params, tone: fallback.tone, text: reply, aiLang: ai.lang };
  return { ...after, messages: [...before.messages, ...kept, msg] };
}

function handleInput(state: FlowState, text: string, now: Date, ai?: Fields): FlowState {
  const trimmed = text.trim();
  if (!trimmed) return { ...state, phase: state.resume };
  let s: FlowState = { ...state, phase: state.resume };
  const asking = s.phase === 'asking' || s.phase === 'sms_optional' ? s.asking : undefined;
  const result = extract(trimmed, { now, expect: asking });

  s = push(s, { role: 'user', text: result.safeText });
  if (result.maskedCount > 0) {
    s = push({ ...s, maskedTotal: s.maskedTotal + result.maskedCount }, { role: 'assistant', key: 'a.masked', tone: 'warn' });
  }

  const before = s.fields;
  const turn = ai ? mergeFields(aiGaps(before, result.fields, ai), result.fields) : result.fields;
  const merged = mergeFields(before, turn);
  const filled = filledBetween(before, merged);
  const changed = changedBetween(before, merged);
  s = { ...s, fields: merged, lastFilled: filled, skipped: s.skipped.filter((f) => !isCollected(merged, f)) };

  if (s.phase === 'review' || s.phase === 'result') {
    if (changed) s = push(s, { role: 'assistant', key: 'a.updated', tone: 'success' });
    else s = push(s, { role: 'assistant', key: 'a.notFoundReview' });
    // a correction might also reveal something missing again (unlikely) — stay in review
    return { ...s, phase: s.phase, resume: s.phase };
  }

  if (asking && !isCollected(merged, asking)) {
    if (isSkipIntent(trimmed)) return skip(s);
    if (filled.length === 0 && !changed) {
      s = push({ ...s, misses: s.misses + 1 }, { role: 'assistant', key: asking === 'utr' ? 'a.noUtr' : 'a.notFound', tone: 'warn' });
      return s;
    }
  }

  if (filled.includes('utr') && merged.utr) {
    s = push(s, { role: 'assistant', key: 'a.gotUtr', params: { utr: merged.utr }, tone: 'success' });
  } else if (filled.length > 0 || changed) {
    s = push(s, { role: 'assistant', key: s.messages.some((m) => m.key === 'a.noted') ? 'a.ack' : 'a.noted', tone: 'success' });
  }
  return advance(s, { repeat: asking !== undefined && !isCollected(merged, asking) });
}

function skip(state: FlowState, label?: string): FlowState {
  const f = state.asking;
  if (!f) return state;
  if (REQUIRED_FIELDS.includes(f)) {
    return push(state, { role: 'assistant', key: 'a.required', tone: 'warn' });
  }
  let s = state;
  if (label) s = push(s, { role: 'user', text: label });
  s = { ...s, skipped: [...s.skipped, f] };
  return advance(s);
}

export function reducer(state: FlowState, event: FlowEvent): FlowState {
  switch (event.type) {
    case 'START_LISTENING':
      if (state.phase === 'result') return state;
      return {
        ...state,
        phase: 'listening',
        resume: state.phase === 'listening' || state.phase === 'extracting' ? state.resume : state.phase,
      };
    case 'STOP_LISTENING':
      return state.phase === 'listening' ? { ...state, phase: state.resume } : state;
    case 'BEGIN_PROCESSING':
      return state.phase === 'result'
        ? state
        : {
            ...state,
            phase: 'extracting',
            resume: state.phase === 'listening' || state.phase === 'extracting' ? state.resume : state.phase,
          };
    case 'USER_INPUT': {
      const next = handleInput(state, event.text, event.now ?? new Date(), event.ai?.fields);
      return event.ai ? applyAiReply(state, next, event.ai) : next;
    }
    case 'SET_FIELD': {
      let s = push(
        { ...state, phase: state.phase === 'listening' || state.phase === 'extracting' ? state.resume : state.phase },
        { role: 'user', text: event.label },
      );
      const merged = mergeFields(s.fields, event.value);
      s = { ...s, fields: merged, lastFilled: filledBetween(state.fields, merged), skipped: s.skipped.filter((f) => !isCollected(merged, f)) };
      if (s.phase === 'review' || s.phase === 'result') return s;
      return advance(s);
    }
    case 'SKIP':
      return skip(state, event.label);
    case 'CONFIRM':
      if (!requiredDone(state.fields)) return advance({ ...state, skipped: state.skipped.filter((f) => !REQUIRED_FIELDS.includes(f)) });
      return { ...state, phase: 'result', resume: 'result', asking: undefined };
    case 'EDIT': {
      const fields: Fields = { ...state.fields };
      for (const [k, v] of Object.entries(event.patch)) {
        if (v === null || v === undefined || v === '') delete (fields as Record<string, unknown>)[k];
        else (fields as Record<string, unknown>)[k] = v;
      }
      return { ...state, fields, lastFilled: filledBetween(state.fields, fields) };
    }
    case 'BACK': {
      if (state.phase !== 'result') return state;
      const s: FlowState = { ...state, phase: 'review', resume: 'review' };
      const f = nextField(s.fields, s.skipped);
      return f ? advance({ ...s, phase: 'asking' }, { repeat: true }) : s;
    }
    case 'ENRICH': {
      const merged = mergeFields(event.fields, state.fields);
      merged.fraudTags = state.fields.fraudTags ?? event.fields.fraudTags;
      if (merged.fraudTags === undefined) delete merged.fraudTags;
      const filled = filledBetween(state.fields, merged);
      if (filled.length === 0) return state;
      let s: FlowState = { ...state, fields: merged, lastFilled: filled, skipped: state.skipped.filter((f) => !isCollected(merged, f)) };
      if (s.phase === 'asking' || s.phase === 'sms_optional') {
        s = push(s, { role: 'assistant', key: 'a.ack', tone: 'success' });
        return advance(s);
      }
      return s;
    }
    case 'RESET':
      return { ...initialState };
    case 'RESTORE':
      return { ...event.state, phase: event.state.phase === 'listening' || event.state.phase === 'extracting' ? event.state.resume : event.state.phase };
  }
}
