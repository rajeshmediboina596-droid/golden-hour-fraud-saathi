import { bankShort, extract, formatINR, formatPhone, mergeFields } from './extract';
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

/** A whole answer that is just "no" / "none". */
const SKIP_WHOLE = new RegExp(
  String.raw`^(?:skip|no|nope|none|nahi|nahin|नहीं|ledu|లేదు|illa|ಇಲ್ಲ|illai|இல்லை|ഇല്ല|नाही|না|নেই|નથી|ના|ਨਹੀਂ|ନା|ନାହିଁ)[\s.!।]*$`.normalize('NFC'),
  'iu',
);
/** "I don't know / have / remember" phrases, anywhere in a short answer ("mere paas SMS nahi hai", "నాకు తెలియదు"). */
const SKIP_PHRASE = new RegExp(
  `(?<![\\p{L}\\p{M}])(?:${[
    'skip(?: it| this)?', "(?:i )?don'?t (?:have|know|remember)", 'do not (?:have|know|remember)', 'no idea', 'not sure', "can'?t (?:find|remember)",
    'pata nahi', 'pata nahin', 'nahi pata', 'maloom nahi', 'yaad nahi', 'nahi hai', 'nahin hai', 'paas nahi', 'nahi mila', 'nahi pata hai',
    'पता नहीं', 'नहीं पता', 'मालूम नहीं', 'याद नहीं', 'नहीं है', 'पास नहीं', 'नहीं मिला',
    'telidu', 'teliyadu', 'teliyadhu', 'gurtu ledu', 'gurthu ledu', 'daggara ledu', 'ledu',
    'తెలియదు', 'తెలీదు', 'గుర్తు లేదు', 'దగ్గర లేదు', 'లేదు',
    'gottilla', 'gothilla', 'nenapilla', 'nenpilla', 'bali illa', 'illa',
    'ಗೊತ್ತಿಲ್ಲ', 'ನೆನಪಿಲ್ಲ', 'ಬಳಿ ಇಲ್ಲ', 'ಇಲ್ಲ',
    // Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia (script and romanised)
    'தெரியாது', 'தெரியலை', 'தெரியல', 'ஞாபகம் இல்லை', 'நினைவில்லை', 'இல்லை', 'theriyathu', 'theriyadhu', 'teriyadhu', 'theriyala', 'illai',
    'അറിയില്ല', 'ഓർമ്മയില്ല', 'ഓർമയില്ല', 'ഇല്ല', 'ariyilla', 'ormayilla',
    'माहित नाही', 'माहीत नाही', 'आठवत नाही', 'नाही', 'mahit nahi', 'mahiti nahi', 'aathvat nahi',
    'জানি না', 'মনে নেই', 'নেই', 'jani na', 'mone nei',
    'ખબર નથી', 'યાદ નથી', 'નથી', 'khabar nathi', 'yaad nathi',
    'ਪਤਾ ਨਹੀਂ', 'ਯਾਦ ਨਹੀਂ', 'ਨਹੀਂ',
    'ଜାଣିନି', 'ଜାଣେନା', 'ମନେ ନାହିଁ', 'ନାହିଁ', 'jani ni', 'jaanini',
  ].join('|')})(?![\\p{L}\\p{M}])`.normalize('NFC'),
  'iu',
);

export function isSkipIntent(text: string): boolean {
  const t = text.trim().normalize('NFC');
  if (SKIP_WHOLE.test(t)) return true;
  // a number or an ID in the answer means it is a real answer or a correction ("no, it was 25,000")
  if (/\d|@/.test(t) || t.split(/\s+/).length > 12) return false;
  return SKIP_PHRASE.test(t);
}

/** Fields whose change we echo back, with the value shown as-is in every language. */
const ECHO: Array<[keyof Fields, StrKey, (f: Fields) => string]> = [
  ['amount', 'fields.amount', (f) => formatINR(f.amount!)],
  ['bank', 'fields.bank', (f) => bankShort(f.bank!)],
  ['utr', 'fields.utr', (f) => f.utr!],
  ['fraudsterPhone', 'fields.phone', (f) => formatPhone(f.fraudsterPhone!)],
  ['fraudsterUpi', 'fields.upi', (f) => f.fraudsterUpi!],
];

/** "no, it was 25,000": a value the person already gave was replaced. */
function correctionOf(before: Fields, after: Fields): Omit<ChatMessage, 'id'> | undefined {
  for (const [k, label, show] of ECHO) {
    if (before[k] !== undefined && after[k] !== undefined && before[k] !== after[k]) {
      return { role: 'assistant', key: 'a.changed', params: { field: label, value: show(after) }, tone: 'success' };
    }
  }
  return undefined;
}

/** Bank, time and fraud type have tap-able chips; the "not found" line only mentions buttons for those. */
const notFoundKey = (f: AskField): StrKey => (f === 'utr' ? 'a.noUtr' : f === 'bank' || f === 'time' || f === 'fraudType' ? 'a.notFoundChips' : 'a.notFound');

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

  if (result.isCredit) {
    return push({ ...s, misses: s.misses + 1 }, { role: 'assistant', key: 'a.creditSms', tone: 'warn' });
  }

  const before = s.fields;
  const turn = ai ? mergeFields(aiGaps(before, result.fields, ai), result.fields) : result.fields;
  const merged = mergeFields(before, turn);
  const filled = filledBetween(before, merged);
  const changed = changedBetween(before, merged);
  s = { ...s, fields: merged, lastFilled: filled, skipped: s.skipped.filter((f) => !isCollected(merged, f)) };

  const correction = correctionOf(before, merged);
  if (s.phase === 'review' || s.phase === 'result') {
    if (correction) s = push(s, correction);
    else if (changed) s = push(s, { role: 'assistant', key: 'a.updated', tone: 'success' });
    else s = push(s, { role: 'assistant', key: 'a.notFoundReview' });
    // a correction might also reveal something missing again (unlikely) — stay in review
    return { ...s, phase: s.phase, resume: s.phase };
  }

  if (asking && !isCollected(merged, asking)) {
    if (isSkipIntent(trimmed)) return skip(s);
    if (filled.length === 0 && !changed) {
      s = push({ ...s, misses: s.misses + 1 }, { role: 'assistant', key: notFoundKey(asking), tone: 'warn' });
      return s;
    }
  }

  if (filled.includes('utr') && merged.utr) {
    s = push(s, { role: 'assistant', key: 'a.gotUtr', params: { utr: merged.utr }, tone: 'success' });
  } else if (correction) {
    s = push(s, correction);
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
