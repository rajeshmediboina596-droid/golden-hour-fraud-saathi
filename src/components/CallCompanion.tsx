import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AssistReply, AssistState } from '../lib/assist/state';
import { answerFor, detectTopics, latestQuestion, TILE_TOPICS, type Answer, type Topic } from '../lib/companion';
import { extract, maskSensitive } from '../lib/extract';
import { fraudLabel, localizeTime, t, type StrKey } from '../lib/i18n';
import { listen, speak, stopSpeaking, type Listening } from '../lib/speech';
import { SPEECH_LOCALE, type Fields, type Lang } from '../lib/types';
import { spokenText } from './AssistBubble';
import { AlertIcon, CloseIcon, LockIcon, MicIcon, PhoneIcon, SpeakerIcon } from './Icons';

const LABEL: Record<Topic, StrKey> = {
  amount: 'fields.amount',
  time: 'fields.time',
  bank: 'fields.bank',
  utr: 'fields.utr',
  fraudsterPhone: 'fields.phone',
  fraudsterUpi: 'fields.upi',
  account: 'fields.account',
  payee: 'fields.payee',
  fraudType: 'fields.fraudType',
  otp: 'companion.topicOtp',
  personal: 'companion.topicPersonal',
  ack: 'companion.topicAck',
};

/** A detail the person just told Saathi, and the topic that shows it. */
const LEARNED: [keyof Fields, Topic][] = [
  ['amount', 'amount'],
  ['bank', 'bank'],
  ['time', 'time'],
  ['utr', 'utr'],
  ['fraudsterPhone', 'fraudsterPhone'],
  ['fraudsterUpi', 'fraudsterUpi'],
  ['accountLast4', 'account'],
  ['payeeName', 'payee'],
  ['fraudType', 'fraudType'],
];

interface Props {
  lang: Lang;
  fields: Fields;
  onClose: () => void;
}

/**
 * "Ask Saathi": a full-screen voice assistant. The person speaks; Saathi answers aloud and listens again.
 * - a question about their own details ("What is my UTR?") gets the value from the complaint, large;
 * - a new detail ("It was SBI, 5,000 rupees") is remembered for this session and confirmed;
 * - anything else ("What should I do now?") is answered by the offline assistant;
 * - an OTP / PIN / password is never given: a warning is.
 * If the mic cannot be used, the same answers are one tap away.
 */
export function CallCompanion({ lang, fields, onClose }: Props) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [heard, setHeard] = useState('');
  const [mic, setMic] = useState<'on' | 'off'>('on');
  const [reading, setReading] = useState<Topic | null>(null);
  /** what the complaint holds, plus anything said here */
  const [known, setKnown] = useState<Fields>(fields);
  const knownRef = useRef(known);
  knownRef.current = known;
  /** details just learned from what the person said (shown as "Noted") */
  const [noted, setNoted] = useState(false);
  /** the offline assistant's answer to a general question */
  const [guide, setGuide] = useState<AssistReply | null>(null);
  const chat = useRef<AssistState | null>(null);
  /** handles one finished utterance (set below, read inside the listen loop) */
  const handle = useRef<((text: string) => void) | undefined>(undefined);
  const listening = useRef<Listening | undefined>(undefined);
  const open = useRef(true);
  const paused = useRef(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const locale = SPEECH_LOCALE[lang];

  const answer = useCallback(
    (topic: Topic): Answer => answerFor(topic, known, { fraudLabel: (ft) => fraudLabel(lang, ft), timeLabel: (l) => localizeTime(l, lang) }),
    [known, lang],
  );

  /** keep listening for as long as the screen is open: each turn ends after a short pause */
  const startListening = useCallback(() => {
    if (!open.current || paused.current) return;
    listening.current = listen({
      locale,
      silenceMs: 1800,
      onPartial: (text) => setHeard(latestQuestion(maskSensitive(text).text, 24)),
      onFinal: (text) => {
        if (text.trim()) handle.current?.(text);
        else window.setTimeout(startListening, 150);
      },
      onError: (code) => {
        if (code === 'not-allowed' || code === 'unsupported') {
          setMic('off');
          return;
        }
        // nothing said yet, or a network blip: just listen again
        window.setTimeout(startListening, 400);
      },
    });
  }, [locale]);

  useEffect(() => {
    open.current = true;
    closeBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    startListening();
    return () => {
      open.current = false;
      listening.current?.abort();
      stopSpeaking();
      document.body.style.overflow = prev;
    };
  }, [startListening]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'Tab' && box.current) {
        // keep keyboard focus inside the dialog
        const els = [...box.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
        if (!els.length) return;
        const first = els[0];
        const end = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          end.focus();
        } else if (!e.shiftKey && document.activeElement === end) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /** say a line, then go on: when the voice ends, or after a fallback wait if the device never reports the end */
  const say = (text: string, then: () => void) => {
    let finished = false;
    let timer = 0;
    const go = () => {
      if (finished) return;
      finished = true;
      window.clearTimeout(timer);
      then();
    };
    timer = window.setTimeout(go, Math.min(30000, 1500 + text.length * 90));
    if (!speak(text, locale, { rate: 0.95, onEnd: go })) go();
  };

  /** answer aloud, then listen again; the mic pauses meanwhile so Saathi does not hear itself */
  const sayThenListen = (text: string, topic: Topic | null = null) => {
    paused.current = true;
    listening.current?.abort();
    setReading(topic);
    say(text, () => {
      setReading(null);
      paused.current = false;
      startListening();
    });
  };

  const opts = { fraudLabel: (ft: NonNullable<Fields['fraudType']>) => fraudLabel(lang, ft), timeLabel: (l: string) => localizeTime(l, lang) };
  const lineFor = (topic: Topic, f: Fields): string => {
    const a = answerFor(topic, f, opts);
    if (a.kind === 'value') return `${t(lang, LABEL[topic])}: ${a.speak}`;
    return t(lang, a.kind === 'warning' ? 'companion.otp' : a.kind === 'yourself' ? 'companion.personal' : a.kind === 'note' ? 'companion.ack' : 'companion.missing');
  };

  /** the last answer spoken, so Saathi does not answer its own voice if the mic picks it up */
  const lastReply = useRef<{ topic: Topic; at: number } | null>(null);
  const show = (next: { topics?: Topic[]; noted?: boolean; guide?: AssistReply | null }) => {
    setTopics(next.topics ?? []);
    setNoted(next.noted ?? false);
    setGuide(next.guide ?? null);
  };

  handle.current = (raw) => {
    setHeard(latestQuestion(maskSensitive(raw).text, 24));
    const found = detectTopics(latestQuestion(raw));
    // safety first: an OTP / PIN / password is never given, whatever else was said
    if (found[0] === 'otp') {
      show({ topics: ['otp'] });
      sayThenListen(t(lang, 'companion.otp'), 'otp');
      return;
    }
    // a new detail ("it was SBI", "5,000 rupees"): remember it and say so
    const got = extract(raw).fields;
    const learned = LEARNED.filter(([k]) => got[k] !== undefined && JSON.stringify(got[k]) !== JSON.stringify(knownRef.current[k]));
    if (learned.length) {
      const next: Fields = { ...knownRef.current };
      for (const [k] of learned) (next as Record<string, unknown>)[k] = got[k];
      knownRef.current = next;
      setKnown(next);
      const learnedTopics = learned.map(([, topic]) => topic);
      show({ topics: learnedTopics, noted: true });
      sayThenListen(`${t(lang, 'companion.noted')}. ${learnedTopics.map((topic) => lineFor(topic, next)).join('. ')}`, learnedTopics[0]);
      return;
    }
    // a question about their own details
    if (found.length) {
      const prev = lastReply.current;
      if (prev && prev.topic === found[0] && Date.now() - prev.at < 4000) {
        window.setTimeout(startListening, 150); // our own voice, heard back
        return;
      }
      lastReply.current = { topic: found[0], at: Date.now() };
      show({ topics: found });
      sayThenListen(lineFor(found[0], knownRef.current), found[0]);
      return;
    }
    // anything else: what to do, is this a scam, ... the offline assistant answers
    paused.current = true;
    import('../lib/assist')
      .then(({ respond, initialAssist }) => {
        if (!open.current) return;
        const next = respond(chat.current ?? initialAssist(), raw, lang);
        chat.current = next;
        const r = [...next.messages].reverse().find((m) => m.role === 'assistant')?.reply;
        if (!r) throw new Error('no reply');
        show({ guide: r });
        sayThenListen(spokenText(r));
      })
      .catch(() => {
        paused.current = false;
        window.setTimeout(startListening, 400);
      });
  };

  /** a tile, or "Read it out" on a card */
  const pick = (topic: Topic) => {
    show({ topics: [topic] });
  };
  const readOut = (topic: Topic) => {
    if (reading === topic) {
      stopSpeaking();
      setReading(null);
      paused.current = false;
      startListening();
      return;
    }
    sayThenListen(lineFor(topic, knownRef.current), topic);
  };

  const card = (topic: Topic) => {
    const a = answer(topic);
    const label = t(lang, LABEL[topic]);
    if (a.kind === 'warning')
      return (
        <div key={topic} role="alert" className="flex items-start gap-3 rounded-2xl bg-danger-600 p-4 text-white" data-testid="companion-warning">
          <LockIcon size={26} className="mt-0.5 shrink-0" />
          <p className="text-lg font-semibold leading-snug">{t(lang, 'companion.otp')}</p>
        </div>
      );
    if (a.kind === 'yourself' || a.kind === 'note')
      return (
        <div key={topic} className="rounded-2xl bg-white/10 p-4" data-testid={`companion-${a.kind}`}>
          <p className="text-sm font-semibold text-brand-100">{label}</p>
          <p className="mt-1 text-lg font-semibold leading-snug text-white">{t(lang, a.kind === 'yourself' ? 'companion.personal' : 'companion.ack')}</p>
        </div>
      );
    return (
      <div key={topic} className="rounded-2xl bg-white p-4 text-ink-900 shadow-card" data-testid="companion-answer" data-topic={topic}>
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        {a.kind === 'value' ? (
          <>
            <p className="nums mt-1 break-words text-3xl font-bold leading-tight tracking-wide text-ink-900 sm:text-4xl" data-testid="companion-value">
              {a.value}
            </p>
            <button
              type="button"
              onClick={() => readOut(topic)}
              aria-pressed={reading === topic}
              className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-600/40"
            >
              <SpeakerIcon size={20} /> {t(lang, 'companion.read')}
            </button>
          </>
        ) : (
          <p className="mt-1 flex items-start gap-2 text-base font-semibold text-warn-700" data-testid="companion-missing">
            <AlertIcon size={20} className="mt-1 shrink-0" /> {t(lang, 'companion.missing')}
          </p>
        )}
      </div>
    );
  };

  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-labelledby="companion-title"
      data-testid="call-companion"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink-900 text-white"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center gap-3">
          <h2 id="companion-title" className="min-w-0 flex-1 text-lg font-semibold text-brand-100">
            {t(lang, 'companion.title')}
          </h2>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'companion.close')}
            data-testid="companion-close"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
          >
            <CloseIcon size={24} />
          </button>
        </div>

        <p className="mt-3 flex items-center gap-2 text-sm font-semibold" data-testid="companion-status" data-mic={mic}>
          {mic === 'on' ? (
            <>
              <span className="relative flex h-3 w-3" aria-hidden>
                <span className="absolute inline-flex h-full w-full rounded-full bg-ok-600 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-ok-600" />
              </span>
              <MicIcon size={18} /> {t(lang, 'companion.listening')}
            </>
          ) : (
            <span className="text-warn-500">{t(lang, 'companion.noMic')}</span>
          )}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-slate-300">{t(lang, 'companion.tip')}</p>

        {heard && (
          <p className="mt-4 text-base text-slate-200 [overflow-wrap:anywhere]" data-testid="companion-heard">
            <span className="text-sm font-semibold text-slate-400">{t(lang, 'companion.heard')}:</span> “{heard}”
          </p>
        )}

        <section className="mt-4 space-y-3" aria-live="polite" aria-atomic="true" data-testid="companion-answers">
          {guide ? (
            <div className="rounded-2xl bg-white p-4 text-ink-900 shadow-card" data-testid="companion-reply">
              {guide.intro.map((line, i) => (
                <p key={i} className="text-base leading-relaxed text-slate-700">
                  {line}
                </p>
              ))}
              {guide.steps.length > 0 && (
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-base leading-relaxed text-ink-900">
                  {guide.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              )}
              {guide.question && <p className="mt-2 text-base font-semibold text-ink-900">{guide.question}</p>}
            </div>
          ) : topics.length ? (
            <>
              <p className="text-sm font-semibold uppercase tracking-wide text-brand-100" data-testid={noted ? 'companion-noted' : undefined}>
                {t(lang, noted ? 'companion.noted' : 'companion.asked')}
              </p>
              {topics.map(card)}
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-white/25 p-5 text-base text-slate-200">{t(lang, 'companion.waiting')}</p>
          )}
        </section>

        <p className="mt-6 text-sm font-semibold text-brand-100">{t(lang, 'companion.tap')}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="companion-tiles">
          {TILE_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => pick(topic)}
              aria-pressed={topics[0] === topic}
              data-testid={`companion-tile-${topic}`}
              className={`min-h-[52px] rounded-xl px-3 py-2 text-left text-sm font-semibold leading-tight transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40 ${
                topics[0] === topic ? 'bg-brand-600 text-white' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {t(lang, LABEL[topic])}
            </button>
          ))}
        </div>

        <a
          href="tel:1930"
          data-testid="companion-call"
          className="mt-6 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-danger-600 px-4 text-lg font-bold text-white hover:bg-danger-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/40"
        >
          <PhoneIcon size={22} /> {t(lang, 'btn.call1930')}
        </a>
      </div>
    </div>,
    document.body,
  );
}
