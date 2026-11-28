/**
 * Offline cyber-safety assistant (no API key needed).
 *
 * Each turn: mask secrets -> read the person's details -> BM25 over 50+ playbooks ->
 * compose a reply that quotes their own words and details, gives the next steps they have not
 * been given yet (protect first, report second), and asks at most one question they have not been
 * asked. Several problems in one message become one prioritised list. Nothing matches -> triage.
 * A reply is never identical to an earlier one in the same conversation.
 */
import { PLAYBOOKS, PLAYBOOK_BY_ID, type ChannelId, type Playbook } from '../../data/playbooks';
import { questionSkipIf, questionText, type QuestionId } from '../../data/playbooks/questions';
import { stepPhase, stepText, type StepId } from '../../data/playbooks/steps';
import { maskSensitive } from '../extract';
import type { Lang } from '../types';
import { Bm25, tokenize, type Hit } from './bm25';
import { detailChips, emptyDetails, has, mergeDetails, readDetails, type Details } from './details';
import { OPENERS, T, channelLabel, fill } from './text';

export interface AssistReply {
  /** everything, as one plain string (spoken aloud, and used to guarantee no repeats) */
  text: string;
  intro: string[];
  steps: string[];
  question?: string;
  channels: string;
  note: string;
  /** offer the structured 1930 complaint builder */
  offerComplaint: boolean;
  playbooks: string[];
  danger: boolean;
  lang: Lang;
  source: 'offline' | 'ai';
}

export interface AssistMessage {
  id: number;
  role: 'user' | 'assistant';
  /** user text is stored masked */
  text: string;
  reply?: AssistReply;
}

export interface AssistState {
  messages: AssistMessage[];
  /** playbooks in play, most urgent first */
  active: string[];
  given: StepId[];
  asked: QuestionId[];
  details: Details;
  /** every reply text sent so far (no repeats) */
  sent: string[];
  turn: number;
  triage: number;
  offered: boolean;
  /** any money-related problem seen in this conversation */
  financial: boolean;
}

export const initialAssist = (): AssistState => ({
  messages: [],
  active: [],
  given: [],
  asked: [],
  details: emptyDetails(),
  sent: [],
  turn: 0,
  triage: 0,
  offered: false,
  financial: false,
});

let index: Bm25 | undefined;
const bm25 = (): Bm25 => (index ??= new Bm25(PLAYBOOKS.map((p) => ({ id: p.id, kw: [...p.kw, ...p.title] }))));

/** Minimum BM25 score for a playbook to count as a match. */
export const MIN_SCORE = 2.2;

/** Script tells us the language when the person writes in Devanagari / Telugu / Kannada. */
export function scriptLang(text: string): Lang | undefined {
  if (/[ऀ-ॿ]/.test(text)) return 'hi';
  if (/[ఀ-౿]/.test(text)) return 'te';
  if (/[ಀ-೿]/.test(text)) return 'kn';
  return undefined;
}

const DANGER =
  /(?<![\p{L}])(?:kill|murder|threat(?:en(?:ed|ing)?)?|beat me|at my (?:door|house|home)|outside my house|following me|kidnap|acid|rape|maar (?:denge|dalenge|dunga)|jaan se|ghar aa(?:kar| jayenge)|uthwa|मार दूँगा|मार देंगे|जान से|घर आ|अपहरण|champestam|చంపేస్తా|చంపుతా|ఇంటికి వస్తా|kolthivi|ಕೊಲ್ಲುತ್ತೇ|ಕೊಲ್ಲುವೆ|ಮನೆಗೆ ಬರುತ್ತೇ)/iu;
const SELF_HARM =
  /(?<![\p{L}])(?:suicide|kill myself|end my life|want to die|don'?t want to live|khudkushi|aatmahatya|jeena nahi|mar jaunga|mar jaungi|आत्महत्या|मर जाऊँ|जीना नहीं|ఆత్మహత్య|చనిపోవాలని|ಆತ್ಮಹತ್ಯೆ|ಸಾಯಬೇಕು)/iu;

export interface Classification {
  playbooks: Playbook[];
  hits: Hit[];
  danger: boolean;
  selfHarm: boolean;
}

/** Best 1-3 playbooks for a message. Extra ones must add something the first did not explain. */
export function classify(text: string): Classification {
  const safe = maskSensitive(text).text;
  const hits = bm25().search(safe).filter((h) => h.score >= MIN_SCORE);
  const picked: Playbook[] = [];
  const covered = new Set<string>();
  const qTokens = new Set(tokenize(safe).map((w) => bm25().snap(w)).filter((w): w is string => w !== null));
  const tokensOf = (p: Playbook) => new Set(tokenize([...p.kw, ...p.title].join(' ')));
  const top = hits[0]?.score ?? 0;
  for (const h of hits) {
    if (picked.length >= 3) break;
    const p = PLAYBOOK_BY_ID.get(h.id)!;
    if (picked.length === 0) {
      picked.push(p);
      tokensOf(p).forEach((t) => covered.add(t));
      continue;
    }
    if (p.id === 'general_unknown') continue;
    const own = tokensOf(p);
    const adds = [...qTokens].filter((t) => own.has(t) && !covered.has(t));
    // a second problem needs its own evidence: a phrase, a very distinctive word ("anydesk"),
    // or two words the first one doesn't explain
    const named = new Set(tokenize(p.title[0]));
    const distinctive = adds.some((t) => bm25().docFreq(t) <= 2 || (named.has(t) && bm25().docFreq(t) <= 6));
    if (h.score < top * (distinctive ? 0.25 : 0.45)) continue;
    if (h.phrases.length === 0 && adds.length < 2 && !distinctive) continue;
    if (adds.length === 0) continue;
    picked.push(p);
    own.forEach((t) => covered.add(t));
  }
  // "I don't know what happened" never sits next to a real match
  const real = picked.filter((p) => p.id !== 'general_unknown');
  const playbooks = (real.length ? real : picked).sort((a, b) => a.urgency - b.urgency);
  const danger = DANGER.test(safe) || playbooks.some((p) => p.danger);
  return { playbooks, hits, danger, selfHarm: SELF_HARM.test(safe) };
}

function quote(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim().replace(/[.!?।]+$/u, '');
  return t.length > 90 ? `${t.slice(0, 87).trimEnd()}…` : t;
}

const title = (p: Playbook, lang: Lang): string => p.title[{ en: 0, hi: 1, te: 2, kn: 3 }[lang]];

/** Next unseen steps across the playbooks: protect first, then report, recover, prevent. */
function nextSteps(pbs: Playbook[], given: Set<StepId>, max: number, force: StepId[] = []): StepId[] {
  const seen = new Set<StepId>();
  const pool: { id: StepId; phase: number; order: number }[] = [];
  force.forEach((id, i) => {
    if (!given.has(id) && !seen.has(id)) {
      seen.add(id);
      pool.push({ id, phase: -1, order: i });
    }
  });
  pbs.forEach((p, pi) =>
    p.steps.forEach((id, si) => {
      if (given.has(id) || seen.has(id)) return;
      seen.add(id);
      pool.push({ id, phase: stepPhase(id), order: pi * 0.1 + si });
    }),
  );
  // within the first playbook keep its own order; across playbooks interleave by phase
  return pool
    .sort((a, b) => a.phase - b.phase || a.order - b.order)
    .slice(0, max)
    .map((x) => x.id);
}

function nextQuestion(pbs: Playbook[], asked: Set<QuestionId>, d: Details): QuestionId | undefined {
  for (const p of pbs) for (const q of p.questions) if (!asked.has(q) && !questionSkipIf(q).some((k) => has(d, k))) return q;
  return undefined;
}

const TRIAGE_Q: QuestionId[][] = [
  ['whatHappened', 'moneyLost'],
  ['whoClaimed', 'clickedOrInstalled'],
  ['sharedCode', 'when'],
  ['pasteMessage', 'whichApp'],
];
const TRIAGE_STEPS: StepId[][] = [
  ['stopPaying', 'noOtp', 'keepEvidence'],
  ['verifyOfficial', 'dontClickLinks', 'call1930'],
  ['changePasswords', 'chakshu', 'portal'],
  ['endCall', 'noApk', 'talkTrusted'],
];

function channelsFor(pbs: Playbook[], danger: boolean, lang: Lang): string {
  const ids: ChannelId[] = [];
  if (danger) ids.push('112');
  for (const p of pbs) for (const c of p.channels) if (!ids.includes(c)) ids.push(c);
  if (!ids.length) ids.push('1930', 'portal');
  return fill(T.channels[lang], { c: ids.slice(0, 4).map((c) => channelLabel(c, lang)).join(' · ') });
}

/**
 * One assistant turn. Pure: returns the new state; the reply is the last message.
 * `uiLang` is used unless the person writes in another Indian script.
 */
export function respond(state: AssistState, userText: string, uiLang: Lang, now: Date = new Date()): AssistState {
  const { text: safe, count: maskedNow } = maskSensitive(userText.trim());
  const lang = scriptLang(safe) ?? uiLang;
  const turnDetails = readDetails(userText, now);
  const details = mergeDetails(state.details, turnDetails);
  const cls = classify(safe);
  const given = new Set(state.given);
  const asked = new Set(state.asked);

  const intro: string[] = [];
  const opener = OPENERS[(state.turn + (state.sent.length % 2)) % OPENERS.length][lang];
  if (cls.selfHarm) intro.push(T.selfHarm[lang]);
  else if (cls.danger) intro.push(T.danger[lang]);
  intro.push(opener, fill(T.youSaid[lang], { q: quote(safe) }));
  const chips = detailChips({ ...turnDetails, masked: 0 }, lang);
  if (chips.length) intro.push(fill(T.noted[lang], { d: chips.join(' · ') }));
  if (maskedNow > 0 || turnDetails.masked > 0) intro.push(T.masked[lang]);

  let current: Playbook[];
  let active = state.active;
  let steps: StepId[] = [];
  let question: QuestionId | undefined;
  let triage = state.triage;
  const force: StepId[] = cls.danger || cls.selfHarm ? ['call112'] : [];
  if (cls.selfHarm) force.push('teleManas');

  if (cls.playbooks.length) {
    // in a follow-up, the problem we were working on stays first; a new one joins it
    const keep = state.active.length && !cls.playbooks.some((p) => p.id === state.active[0]) ? [PLAYBOOK_BY_ID.get(state.active[0])!] : [];
    current = [...keep, ...cls.playbooks].slice(0, 3);
    const fresh = current.filter((p) => !state.active.includes(p.id));
    active = [...current.map((p) => p.id), ...state.active.filter((id) => !current.some((p) => p.id === id))];
    const multi = current.length > 1;
    intro.push(
      multi
        ? fill(T.many[lang], { n: current.length, t: current.map((p) => title(p, lang)).join(', ') })
        : fresh.length
          ? fill(T.one[lang], { t: title(current[0], lang) })
          : fill(T.next[lang], { t: title(current[0], lang) }),
    );
    steps = nextSteps(current, given, multi ? 5 : 4, force);
    question = nextQuestion(current, asked, details);
  } else if (state.active.length) {
    // an answer to our question, or a follow-up: carry on with what we were working on
    current = state.active.slice(0, 2).map((id) => PLAYBOOK_BY_ID.get(id)!);
    steps = nextSteps(current, given, 3, force);
    question = nextQuestion(current, asked, details);
    intro.push(steps.length ? fill(T.next[lang], { t: title(current[0], lang) }) : fill(T.allGiven[lang], { t: title(current[0], lang) }));
  } else {
    // nothing matched and nothing in play: reflect, ask targeted questions, give safe steps
    current = [];
    const round = state.triage % TRIAGE_Q.length;
    triage = state.triage + 1;
    intro.push(T.triage[lang]);
    steps = [...force, ...TRIAGE_STEPS[round].filter((s) => !given.has(s))].slice(0, 4);
    if (steps.length) intro.push(T.triageSafe[lang]);
    question = TRIAGE_Q[round].find((q) => !asked.has(q) && !questionSkipIf(q).some((k) => has(details, k)));
  }

  const extraQ =
    current.length === 0 ? TRIAGE_Q[(triage - 1) % TRIAGE_Q.length]?.find((q) => q !== question && !asked.has(q) && !questionSkipIf(q).some((k) => has(details, k))) : undefined;
  const financial = state.financial || current.some((p) => p.financial) || Boolean(details.fields.amount);
  const offerComplaint = financial && !state.offered;

  const stepLines = steps.map((s) => stepText(s, lang));
  const qText = [question && questionText(question, lang), extraQ && `${T.alsoAsk[lang]} ${questionText(extraQ, lang)}`].filter(Boolean).join(' ') || undefined;
  const channels = channelsFor(current, cls.danger || cls.selfHarm, lang);
  const note = T.verify[lang];
  const outro = offerComplaint ? [T.offer[lang]] : [];

  const build = (lines: string[]): string => [...lines, ...stepLines.map((s, i) => `${i + 1}. ${s}`), qText, ...outro, channels, note].filter(Boolean).join('\n');
  let introLines = intro;
  let text = build(introLines);
  // never the same reply twice: rotate the opener, then say we're going over it again
  for (let i = 1; state.sent.includes(text) && i <= OPENERS.length + 1; i++) {
    introLines = i <= OPENERS.length ? intro.map((l) => (l === opener ? OPENERS[(state.turn + i) % OPENERS.length][lang] : l)) : [T.again[lang], ...intro];
    text = build(introLines);
  }

  const reply: AssistReply = {
    text,
    intro: introLines,
    steps: stepLines,
    question: qText,
    channels,
    note,
    offerComplaint,
    playbooks: current.map((p) => p.id),
    danger: cls.danger || cls.selfHarm,
    lang,
    source: 'offline',
  };
  const id = (state.messages.at(-1)?.id ?? 0) + 1;
  return {
    messages: [...state.messages, { id, role: 'user', text: safe }, { id: id + 1, role: 'assistant', text, reply }],
    active,
    given: [...state.given, ...steps],
    asked: [...state.asked, ...([question, extraQ].filter(Boolean) as QuestionId[])],
    details,
    sent: [...state.sent, text],
    turn: state.turn + 1,
    triage,
    offered: state.offered || offerComplaint,
    financial,
  };
}

/** Record an AI-written reply (AI mode) while keeping offline bookkeeping for the offer and badge. */
export function recordAiTurn(state: AssistState, userText: string, aiText: string, uiLang: Lang): AssistState {
  const { text: safe } = maskSensitive(userText.trim());
  const cls = classify(safe);
  const details = mergeDetails(state.details, readDetails(userText));
  const financial = state.financial || cls.playbooks.some((p) => p.financial) || Boolean(details.fields.amount);
  const offerComplaint = financial && !state.offered;
  const lang = scriptLang(safe) ?? uiLang;
  const clean = maskSensitive(aiText).text.trim();
  const reply: AssistReply = {
    text: clean,
    intro: [clean],
    steps: [],
    channels: '',
    note: T.verify[lang],
    offerComplaint,
    playbooks: cls.playbooks.map((p) => p.id),
    danger: cls.danger || cls.selfHarm,
    lang,
    source: 'ai',
  };
  const id = (state.messages.at(-1)?.id ?? 0) + 1;
  return {
    ...state,
    messages: [...state.messages, { id, role: 'user', text: safe }, { id: id + 1, role: 'assistant', text: clean, reply }],
    active: [...cls.playbooks.map((p) => p.id), ...state.active.filter((x) => !cls.playbooks.some((p) => p.id === x))],
    details,
    sent: [...state.sent, clean],
    turn: state.turn + 1,
    offered: state.offered || offerComplaint,
    financial,
  };
}

/** The person's own messages, joined: the seed for the structured complaint builder. */
export function storyForComplaint(state: AssistState): string {
  return state.messages
    .filter((m) => m.role === 'user')
    .map((m) => m.text)
    .join('. ')
    .slice(0, 1500);
}
