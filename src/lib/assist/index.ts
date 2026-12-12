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
import { getLocale, loadedLocales, onLocaleLoaded } from '../../locales';
import { isCoreLang, type Lang } from '../types';
import { Bm25, tokenize, type Hit } from './bm25';
import { detailChips, has, mergeDetails, readDetails, type Details } from './details';
import { OPENERS, channelLabel, fill, opener, tx } from './text';
import { ackFor, readTalk, talkText, type Talk } from './talk';

export type { AssistMessage, AssistReply, AssistState } from './state';
export { initialAssist, storyForComplaint } from './state';
import type { AssistReply, AssistState } from './state';

let index: Bm25 | undefined;
// playbook titles in every loaded extra language are searchable too; rebuilt when one loads
onLocaleLoaded(() => {
  index = undefined;
});
const localTitles = (p: Playbook): string[] => loadedLocales().map(([, l]) => l.titles[p.id]).filter((x): x is string => Boolean(x));
const bm25 = (): Bm25 => (index ??= new Bm25(PLAYBOOKS.map((p) => ({ id: p.id, kw: [...p.kw, ...p.title, ...localTitles(p)] }))));

/** Minimum BM25 score for a playbook to count as a match. */
export const MIN_SCORE = 2.2;
/** A hit strong enough to start a new problem on one rare word, or while the person is answering our question. */
const STRONG = MIN_SCORE * 2;
/** Everyday words that appear in many stories: never proof of a second problem on their own. */
const GENERIC = new Set(['bank', 'card', 'work', 'customer', 'dear', 'want', 'wants', 'withdraw', 'used', 'fake', 'paid', 'pay', 'money', 'call', 'called', 'phone', 'mobile', 'account', 'app', 'online', 'number', 'message', 'bus', 'sale', 'galti', 'mistake']);
/** Money actually left the account: "asked for my OTP (not shared)" no longer fits. */
const MONEY_GONE = /(?:₹|rs\.?\s*|rupees?\s*)\d|\d[\d,]{2,}|\d+\s*(?:k|thousand|hazaa?r|lakh|vel[ue]|saavira|savira)\b|हज़ार|हजार|लाख|వేలు|లక్ష|ಸಾವಿರ|ಲಕ್ಷ|ஆயிரம்|ലക്ഷം|ആയിരം|হাজার|હજાર|ਹਜ਼ਾਰ|ହଜାର|kat gaye|katt? gay|poyayi|poyindi|hoytu|పోయాయి|పోయింది|ಹೋಯಿತು|ಹೋಗಿದೆ|कट गए|निकल गए|debited|deducted|money (?:gone|taken|lost)|lost (?:all )?(?:my )?(?:money|savings)/iu;

/**
 * Script tells us the language when the person writes in an Indian script.
 * Devanagari is Hindi or Marathi: Marathi when that is the chosen language.
 */
export function scriptLang(text: string, uiLang?: Lang): Lang | undefined {
  if (/[ऀ-ॿ]/.test(text)) return uiLang === 'mr' ? 'mr' : 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0B00-\u0B7F]/.test(text)) return 'or';
  if (/[ఀ-౿]/.test(text)) return 'te';
  if (/[ಀ-೿]/.test(text)) return 'kn';
  return undefined;
}

const DANGER =
  /(?<![\p{L}])(?:kill|murder|threat(?:en(?:ed|ing)?)?|beat me|at my (?:door|house|home)|outside my house|following me|kidnap|acid|rape|maar (?:denge|dalenge|dunga)|jaan se|ghar aa(?:kar| jayenge)|uthwa|मार दूँगा|मार देंगे|जान से|घर आ|अपहरण|champestam|చంపేస్తా|చంపుతా|ఇంటికి వస్తా|kolthivi|ಕೊಲ್ಲುತ್ತೇ|ಕೊಲ್ಲುವೆ|ಮನೆಗೆ ಬರುತ್ತೇ|கொன்றுவிடுவேன்|கொன்னுடுவேன்|கொலை மிரட்டல்|വീട്ടിൽ വരും|കൊല്ലും|मारून टाकीन|जीवे मार|মেরে ফেলব|খুন করব|મારી નાખી|ਮਾਰ ਦੇਵਾਂਗੇ|ਜਾਨੋਂ ਮਾਰ|ମାରିଦେବି|ମାରିଦେବୁ)/iu;
const SELF_HARM =
  /(?<![\p{L}])(?:suicide|kill myself|end my life|want to die|don'?t want to live|khudkushi|aatmahatya|jeena nahi|mar jaunga|mar jaungi|आत्महत्या|मर जाऊँ|जीना नहीं|ఆత్మహత్య|చనిపోవాలని|chachipota|chanipovali|ಆತ್ಮಹತ್ಯೆ|ಸಾಯಬೇಕು|saayabeku|sattu hogtini|no reason to live|better off dead|end it all|jeene ka (?:mann|man) nahi|தற்கொலை|சாக வேண்டும்|செத்துப் போக|ആത്മഹത്യ|മരിക്കണം|मरायचं|মরে যেতে চাই|আত্মহত্যা|આત્મહત્યા|મરી જવું|ਖੁਦਕੁਸ਼ੀ|ਖ਼ੁਦਕੁਸ਼ੀ|ਮਰ ਜਾਣਾ|ଆତ୍ମହତ୍ୟା|ମରିଯିବି)/iu;

/** Fear / panic words: the reply opens with "Don't worry, we'll go step by step." */
const SCARED =
  /(?<![\p{L}])(?:scared|afraid|panic|frightened|worried|tension|dar lag|darr? lag|ghabra|bhayam|bhaya|bayama|pedi|bhiti|bhoy|bik|darr|डर|घबरा|భయం|భయంగా|ಭಯ|பயம்|பயமா|പേടി|भीती|ভয়|બીક|ડર|ਡਰ|ଡର)/iu;

/**
 * "Someone hacked my account" with no app named matches the Instagram / Facebook playbook only through the
 * word "hacked". These are the platform names that make that playbook the right one.
 */
const SOCIAL_PLATFORM =
  /instagram|insta(?![a-z])|facebook|(?<![\p{L}])fb(?![\p{L}])|snapchat|twitter|(?<![\p{L}])x account|youtube|telegram|इंस्टा|इन्स्टा|फेसबुक|ఇన్‌స్టా|ఇన్స్టా|ఫేస్‌బుక్|ఫేస్బుక్|ಇನ್‌ಸ್ಟಾ|ಇನ್ಸ್ಟಾ|ಫೇಸ್‌ಬುಕ್|ಫೇಸ್ಬುಕ್|இன்ஸ்டா|ஃபேஸ்புக்|பேஸ்புக்|ഇൻസ്റ്റ|ഫേസ്ബുക്ക്|ইনস্টা|ফেসবুক|ઇન્સ્ટા|ફેસબુક|ਇੰਸਟਾ|ਫੇਸਬੁੱਕ|ଇନଷ୍ଟା|ଫେସବୁକ/iu;
const HACK_IDS = new Set(['social_hacked', 'whatsapp_hacked', 'email_hacked', 'netbanking_hacked', 'phone_hacked']);

/** A hacked "account" where nothing says which: ask which one instead of assuming social media. */
export function isVagueHack(cls: { playbooks: Playbook[] }, text: string, active: string[]): boolean {
  return cls.playbooks.length === 1 && cls.playbooks[0].id === 'social_hacked' && !SOCIAL_PLATFORM.test(text) && !active.some((id) => HACK_IDS.has(id));
}

/** The answer to "which account was it?" when it is not an app the playbooks already know by name. */
const BANK_ACCOUNT = /bank|banking|upi|paytm|phonepe|phone pe|gpay|google pay|bhim|wallet|card|खाता|बैंक|यूपीआई|బ్యాంక్|ఖాతా|యూపీఐ|ಬ್ಯಾಂಕ್|ಖಾತೆ|ಯುಪಿಐ|வங்கி|கணக்கு|ബാങ്ക്|അക്കൗണ്ട്|बँक|खाते|ব্যাংক|হিসাব|બેંક|ખાતું|ਬੈਂਕ|ਖਾਤਾ|ବ୍ୟାଙ୍କ|ଖାତା/iu;
const EMAIL_ACCOUNT = /e-?mail|gmail|yahoo|outlook|मेल|ఈమెయిల్|ಇಮೇಲ್|மின்னஞ்சல்|ഇമെയിൽ|ইমেইল|ઈમેલ|ਈਮੇਲ|ଇମେଲ/iu;
export function hackedAccountAnswer(text: string): string | undefined {
  if (EMAIL_ACCOUNT.test(text)) return 'email_hacked';
  if (BANK_ACCOUNT.test(text)) return 'netbanking_hacked';
  return undefined;
}

/**
 * Problems where a rupee figure is usually a demand ("send 50,000 or I leak the video"), not money already lost.
 * An amount in these only counts as a loss when the person says they paid.
 */
const DEMAND_ONLY = new Set(['sextortion', 'blackmail_threat', 'deepfake', 'loan_app_harassment', 'harassment_stalking', 'child_safety']);
const PAID =
  /(?<![\p{L}])(?:paid|pay(?:ed|ment)? (?:done|made)|sent (?:him|her|them|it|the money|money)|already (?:paid|sent)|i (?:sent|paid|transferred|gave)|transferred|gave (?:him|her|them)|bhej (?:diye|diya|di)|bheja|de diye|de diya|pay kar diya|paise diye|भेज (?:दिए|दिया|दी)|दे दिए|दे दिया|पे कर दिया|पैसे दिए|పంపాను|ఇచ్చాను|కట్టాను|ಕಳುಹಿಸಿದೆ|ಕೊಟ್ಟೆ|ಕಟ್ಟಿದೆ)(?![\p{L}])/iu;

/** True when the amount in the message looks like money that is gone (so the 1930 complaint is worth offering). */
export function amountMeansLoss(ids: string[], text: string, hasAmount: boolean): boolean {
  if (!hasAmount) return false;
  if (ids.length && ids.every((id) => DEMAND_ONLY.has(id))) return PAID.test(text);
  return true;
}

export interface Classification {
  playbooks: Playbook[];
  hits: Hit[];
  danger: boolean;
  selfHarm: boolean;
}

/** Best 1-3 playbooks for a message. Extra ones must add something the first did not explain. */
/** "no OTP came", "without OTP", "didn't share the OTP": the word OTP there is not evidence of a shared OTP */
const NO_OTP = /\b(?:without (?:any |an |the )?otp|(?:no|not any) otp|(?:did not|didn'?t|never) (?:get|receive|got|share|give|tell) (?:any |an |the |my )?otp|otp (?:nahi|nahin) (?:aaya|aya|mila|diya|bataya)|otp (?:raledu|baralilla|varala|vannilla))\b/giu;

export function classify(text: string): Classification {
  const safe = maskSensitive(text).text.replace(NO_OTP, ' ');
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
    // a second problem needs its own evidence: a matching phrase the first one doesn't explain,
    // or a rare word ("anydesk", "instagram")
    const named = new Set(tokenize(p.title[0]));
    const distinctive = adds.some((t) => !GENERIC.has(t) && (bm25().docFreq(t) <= 1 || (named.has(t) && bm25().docFreq(t) <= 6)));
    if (h.score < top * (distinctive ? 0.25 : 0.45)) continue;
    // generic words ("cannot", "login", "account") never prove a second problem on their own,
    // and one rare word ("bus" in "phone stolen in the bus") needs a strong hit
    const phraseAdds = h.phrases.some((ph) => ph.split(' ').some((w) => !covered.has(w)));
    if (!phraseAdds && !(distinctive && h.score >= STRONG)) continue;
    if (adds.length === 0) continue;
    picked.push(p);
    own.forEach((t) => covered.add(t));
  }
  // "they asked for my OTP ... and 10,000 went": not the "nothing shared, all safe" playbook
  const safeIdx = picked.findIndex((p) => p.id === 'pin_asked_safe');
  if (safeIdx >= 0 && MONEY_GONE.test(safe)) {
    picked.splice(safeIdx, 1);
    const otp = PLAYBOOK_BY_ID.get('otp_shared')!;
    if (hits.some((h) => h.id === 'otp_shared') && !picked.includes(otp)) picked.unshift(otp);
    else if (!picked.length) picked.push(PLAYBOOK_BY_ID.get('upi_fraud')!);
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

const title = (p: Playbook, lang: Lang): string =>
  isCoreLang(lang) ? p.title[{ en: 0, hi: 1, te: 2, kn: 3 }[lang]] : (getLocale(lang)?.titles[p.id] ?? p.title[0]);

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
  return fill(tx('channels', lang), { c: ids.slice(0, 4).map((c) => channelLabel(c, lang)).join(', ') });
}

const firstUnasked = (ids: QuestionId[], asked: Set<QuestionId>, d: Details): QuestionId | undefined =>
  ids.find((q) => !asked.has(q) && !questionSkipIf(q).some((k) => has(d, k)));

/** Rotate an opener in front, then "going over it again", until the text is new. */
function unique(state: AssistState, lines: string[], build: (lines: string[]) => string, lang: Lang, openLine?: string): { text: string; intro: string[] } {
  let intro = lines;
  let text = build(intro);
  for (let i = 1; state.sent.includes(text) && i <= OPENERS.length + 1; i++) {
    const o = opener((state.turn + i) % OPENERS.length, lang);
    intro = i > OPENERS.length ? [tx('again', lang), ...lines] : openLine ? lines.map((l) => (l === openLine ? o : l)) : [o, ...lines];
    text = build(intro);
  }
  return { text, intro };
}

/**
 * A purely conversational turn (greeting, thanks, frustration, a common question, or a bare
 * "yes" with nothing in play): a short, direct answer and at most one question, no step list.
 */
function chat(state: AssistState, safe: string, lang: Lang, talk: Talk, d: Details): AssistState {
  const asked = new Set(state.asked);
  const active = state.active.map((id) => PLAYBOOK_BY_ID.get(id)).filter((p): p is Playbook => Boolean(p) && p!.id !== 'general_unknown');
  const financial = state.financial || talk.faq.includes('refund');
  const lines: string[] = [];
  let question: QuestionId | undefined;
  if (talk.faq.length) {
    lines.push(...talk.faq.map((f) => talkText(f, lang)));
    question = active.length
      ? nextQuestion(active, asked, d)
      : firstUnasked(talk.faq.some((f) => f === 'refund' || f === 'call1930') ? ['when', 'whatHappened'] : ['whatHappened', 'moneyLost'], asked, d);
  } else if (talk.abuse) {
    lines.push(talkText('abuse', lang));
    question = active.length ? nextQuestion(active, asked, d) : firstUnasked(['whatHappened', 'moneyLost'], asked, d);
  } else if (talk.thanks) {
    lines.push(talkText(financial ? 'thanksMoney' : 'thanks', lang));
  } else {
    lines.push(talkText('greet', lang));
    question = firstUnasked(['whatHappened', 'moneyLost', 'whoClaimed'], asked, d);
  }
  const qText = question && questionText(question, lang);
  const channels = channelsFor(active, false, lang);
  const offerComplaint = financial && !state.offered;
  const outro = offerComplaint ? [tx('offer', lang)] : [];
  const note = tx('verify', lang);
  const { text, intro } = unique(state, lines, (ls) => [...ls, qText, ...outro, channels, note].filter(Boolean).join('\n'), lang);
  const reply: AssistReply = {
    text,
    intro,
    steps: [],
    question: qText,
    channels,
    note,
    offerComplaint,
    playbooks: active.map((p) => p.id),
    danger: false,
    lang,
    source: 'offline',
  };
  const id = (state.messages.at(-1)?.id ?? 0) + 1;
  return {
    ...state,
    messages: [...state.messages, { id, role: 'user', text: safe }, { id: id + 1, role: 'assistant', text, reply }],
    asked: question ? [...state.asked, question] : state.asked,
    details: d,
    sent: [...state.sent, text],
    turn: state.turn + 1,
    offered: state.offered || offerComplaint,
    financial,
    lastQ: question,
  };
}

/**
 * One assistant turn. Pure: returns the new state; the reply is the last message.
 * `uiLang` is used unless the person writes in another Indian script.
 */
export function respond(state: AssistState, userText: string, uiLang: Lang, now: Date = new Date()): AssistState {
  const { text: safe, count: maskedNow } = maskSensitive(userText.trim());
  const lang = scriptLang(safe, uiLang) ?? uiLang;
  const turnDetails = readDetails(userText, now);
  const details = mergeDetails(state.details, turnDetails);
  const talk = readTalk(safe);
  const chips = detailChips({ ...turnDetails, masked: 0 }, lang);
  const masked = maskedNow > 0 || turnDetails.masked > 0;
  // nothing but small talk / a question: no new facts, no hidden numbers
  const pure = talk.pure && chips.length === 0 && !masked;
  // a question ("what is UTR?") is answered; only what is left of the message is a story
  const full = classify(talk.faq.length ? talk.rest : safe);
  const danger = full.danger || DANGER.test(safe);
  const selfHarm = full.selfHarm || SELF_HARM.test(safe);

  const conversational = talk.greet ? !state.active.length : talk.thanks || talk.abuse || talk.faq.length > 0 || ((talk.yes || talk.no || talk.ok) && !state.active.length && !state.lastQ);
  if (pure && conversational && !danger && !selfHarm) return chat(state, safe, lang, talk, details);

  // answering our own question ("yes, google pay was on it", "SBI"): only strong evidence starts a new problem
  // (and what is left around a question, "1930 kaise call karu", is not a new problem either)
  const answering = (Boolean(state.lastQ) && (talk.yes || talk.no || tokenize(safe).length <= 3)) || talk.faq.length > 0;
  const found: Playbook[] = pure
    ? []
    : full.playbooks.filter(
        (p) =>
          !answering ||
          state.active.includes(p.id) ||
          full.hits.some((h) => h.id === p.id && (h.score >= (talk.faq.length ? STRONG * 1.5 : STRONG) || h.phrases.length > 0)),
      );
  // we asked "which account was hacked?" and the answer is a bank or email, not an app the playbooks name
  if (state.lastQ === 'whichApp' && !found.some((p) => HACK_IDS.has(p.id))) {
    const id = hackedAccountAnswer(safe);
    if (id) found.splice(0, found.length, PLAYBOOK_BY_ID.get(id)!);
  }
  // a question with a few leftover words ("kya aap complaint file kar doge?"): just answer it
  if (talk.faq.length && !found.length && !chips.length && !masked && !danger && !selfHarm) return chat(state, safe, lang, talk, details);
  const cls = { ...full, playbooks: found, danger, selfHarm };
  const ack = talk.noMoney ? ackFor('moneyLost', false, lang) : state.lastQ && (talk.yes || talk.no) ? ackFor(state.lastQ, talk.yes, lang) : undefined;
  // "no" to "are you safe?" only means danger when that is all they said (not "no, I didn't pay")
  const unsafeNow = state.lastQ === 'safeNow' && talk.no && !talk.noMoney && (pure || /safe|surakshit|सुरक्षित|danger|khatra|खतरा/iu.test(safe));
  const given = new Set(state.given);
  const asked = new Set(state.asked);
  // "no money was taken" answers "has any money left your account?" even when we asked something else
  if (talk.noMoney) asked.add('moneyLost');

  const intro: string[] = [];
  const scared = SCARED.test(safe);
  const openLine = opener(scared ? OPENERS.length - 1 : (state.turn + (state.sent.length % 2)) % OPENERS.length, lang);
  if (cls.selfHarm) intro.push(tx('selfHarm', lang));
  else if (cls.danger || unsafeNow) intro.push(tx('danger', lang));
  intro.push(openLine);
  // quoting a bare "yes" back is noise; an answer to our question gets a real acknowledgement
  if (!pure) intro.push(fill(tx('youSaid', lang), { q: quote(safe) }));
  if (ack && !unsafeNow) intro.push(ack);
  intro.push(...talk.faq.map((f) => talkText(f, lang)));
  if (chips.length) intro.push(fill(tx('noted', lang), { d: chips.join(', ') }));
  if (masked) intro.push(tx('masked', lang));

  let current: Playbook[];
  let active = state.active;
  let steps: StepId[] = [];
  let question: QuestionId | undefined;
  let triage = state.triage;
  const force: StepId[] = cls.danger || cls.selfHarm || unsafeNow ? ['call112'] : [];
  if (cls.selfHarm) force.push('teleManas');
  // "not sure what happened" is not a problem to carry on with: keep asking what happened
  const carry = state.active.filter((id) => id !== 'general_unknown');

  const vagueHack = isVagueHack(cls, safe, state.active);
  if (cls.playbooks.length && !vagueHack) {
    // in a follow-up, the problem we were working on stays first; a new one joins it
    const keep = carry.length && !cls.playbooks.some((p) => p.id === carry[0]) ? [PLAYBOOK_BY_ID.get(carry[0])!] : [];
    current = [...keep, ...cls.playbooks].slice(0, 3);
    const fresh = current.filter((p) => !state.active.includes(p.id));
    active = [...current.map((p) => p.id), ...state.active.filter((id) => !current.some((p) => p.id === id))];
    const multi = current.length > 1;
    intro.push(
      multi
        ? fill(tx('many', lang), { n: current.length, t: current.map((p) => title(p, lang)).join(', ') })
        : fresh.length
          ? fill(tx('one', lang), { t: title(current[0], lang) })
          : fill(tx('next', lang), { t: title(current[0], lang) }),
    );
    steps = nextSteps(current, given, multi ? 5 : 4, force);
    question = nextQuestion(current, asked, details);
  } else if (carry.length) {
    // an answer to our question, or a follow-up: carry on with what we were working on
    current = carry.slice(0, 2).map((id) => PLAYBOOK_BY_ID.get(id)!);
    steps = nextSteps(current, given, 3, force);
    question = nextQuestion(current, asked, details);
    intro.push(steps.length ? fill(tx('next', lang), { t: title(current[0], lang) }) : fill(tx('allGiven', lang), { t: title(current[0], lang) }));
  } else {
    // nothing matched and nothing in play: reflect, ask targeted questions, give safe steps
    current = [];
    if (vagueHack) {
      // "someone hacked my account": which one? Safe first steps work for any of them
      steps = [...force, ...(['changePasswords', 'keepEvidence'] as StepId[]).filter((s) => !given.has(s))].slice(0, 4);
      question = asked.has('whichApp') ? undefined : 'whichApp';
    } else {
      // skip rounds whose steps and questions were all used already (e.g. after a greeting)
      for (let i = 0; i < TRIAGE_Q.length; i++) {
        const round = triage % TRIAGE_Q.length;
        triage += 1;
        steps = [...force, ...TRIAGE_STEPS[round].filter((s) => !given.has(s))].slice(0, 4);
        question = firstUnasked(TRIAGE_Q[round], asked, details);
        if (question || steps.length > force.length) break;
      }
    }
    intro.push(tx('triage', lang));
    if (steps.length) intro.push(tx('triageSafe', lang));
  }

  const extraQ =
    current.length === 0 && !vagueHack ? TRIAGE_Q[(triage - 1) % TRIAGE_Q.length]?.find((q) => q !== question && !asked.has(q) && !questionSkipIf(q).some((k) => has(details, k))) : undefined;
  const moneyGone = talk.yes && (state.lastQ === 'moneyLost' || state.lastQ === 'investedTotal');
  const financial = state.financial || moneyGone || talk.faq.includes('refund') || current.some((p) => p.financial) || amountMeansLoss([...current.map((p) => p.id), ...state.active.filter((id) => id !== 'general_unknown')], safe, Boolean(details.fields.amount));
  const offerComplaint = financial && !state.offered;

  const stepLines = steps.map((s) => stepText(s, lang));
  const qText = [question && questionText(question, lang), extraQ && `${tx('alsoAsk', lang)} ${questionText(extraQ, lang)}`].filter(Boolean).join(' ') || undefined;
  const channels = channelsFor(current, cls.danger || cls.selfHarm || unsafeNow, lang);
  const note = tx('verify', lang);
  const outro = offerComplaint ? [tx('offer', lang)] : [];

  const build = (lines: string[]): string => [...lines, ...stepLines.map((s, i) => `${i + 1}. ${s}`), qText, ...outro, channels, note].filter(Boolean).join('\n');
  // never the same reply twice: rotate the opener, then say we're going over it again
  const { text, intro: introLines } = unique(state, intro, build, lang, openLine);

  const reply: AssistReply = {
    text,
    intro: introLines,
    steps: stepLines,
    question: qText,
    channels,
    note,
    offerComplaint,
    playbooks: current.map((p) => p.id),
    danger: cls.danger || cls.selfHarm || unsafeNow,
    lang,
    source: 'offline',
  };
  const id = (state.messages.at(-1)?.id ?? 0) + 1;
  return {
    messages: [...state.messages, { id, role: 'user', text: safe }, { id: id + 1, role: 'assistant', text, reply }],
    active,
    given: [...state.given, ...steps],
    asked: [...state.asked, ...([talk.noMoney && !state.asked.includes('moneyLost') && 'moneyLost', question, extraQ].filter(Boolean) as QuestionId[])],
    details,
    sent: [...state.sent, text],
    turn: state.turn + 1,
    triage,
    offered: state.offered || offerComplaint,
    financial,
    lastQ: question,
  };
}

/** Record an AI-written reply (AI mode) while keeping offline bookkeeping for the offer and badge. */
export function recordAiTurn(state: AssistState, userText: string, aiText: string, uiLang: Lang): AssistState {
  const { text: safe } = maskSensitive(userText.trim());
  const cls = classify(safe);
  const details = mergeDetails(state.details, readDetails(userText));
  const financial = state.financial || cls.playbooks.some((p) => p.financial) || amountMeansLoss([...cls.playbooks.map((p) => p.id), ...state.active.filter((id) => id !== 'general_unknown')], safe, Boolean(details.fields.amount));
  const offerComplaint = financial && !state.offered;
  const lang = scriptLang(safe, uiLang) ?? uiLang;
  const clean = maskSensitive(aiText).text.trim();
  const reply: AssistReply = {
    text: clean,
    intro: [clean],
    steps: [],
    channels: '',
    note: tx('verify', lang),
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
    lastQ: undefined,
  };
}
