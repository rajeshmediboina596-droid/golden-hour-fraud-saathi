import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { answerFor, detectTopics, latestQuestion, TILE_TOPICS, type Answer, type Topic } from '../lib/companion';
import { fraudLabel, localizeTime, t, type StrKey } from '../lib/i18n';
import { listen, speak, stopSpeaking, type Listening } from '../lib/speech';
import { SPEECH_LOCALE, type Fields, type Lang } from '../lib/types';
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

/** Practice call: Saathi plays the 1930 officer and asks what the real call asks, in this order. The OTP question is the trap. */
const PRACTICE: Topic[] = ['amount', 'time', 'bank', 'utr', 'fraudsterPhone', 'fraudType', 'otp'];
const QUESTION: Partial<Record<Topic, StrKey>> = {
  amount: 'companion.q.amount',
  time: 'companion.q.time',
  bank: 'companion.q.bank',
  utr: 'companion.q.utr',
  fraudsterPhone: 'companion.q.fraudsterPhone',
  fraudType: 'companion.q.fraudType',
  otp: 'companion.q.otp',
};
type Practice = { step: number; phase: 'speaking' | 'listening' | 'done' };

interface Props {
  lang: Lang;
  fields: Fields;
  onClose: () => void;
}

/**
 * Full-screen companion for the 1930 call. It listens to the officer (the call on speaker),
 * works out what is being asked, and shows that answer large. The person still speaks for
 * themselves. If the mic cannot be used (same phone as the call, permission, browser), the
 * same answers are one tap away.
 */
export function CallCompanion({ lang, fields, onClose }: Props) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [heard, setHeard] = useState('');
  const [mic, setMic] = useState<'on' | 'off'>('on');
  const [reading, setReading] = useState<Topic | null>(null);
  const [practice, setPractice] = useState<Practice | null>(null);
  /** bumps on every practice step, so a late voice or mic callback from an earlier step does nothing */
  const run = useRef(0);
  /** speaks the answer to what the officer just asked (set below, read inside the listen loop) */
  const reply = useRef<((topic: Topic) => boolean) | undefined>(undefined);
  const listening = useRef<Listening | undefined>(undefined);
  const open = useRef(true);
  const paused = useRef(false);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const locale = SPEECH_LOCALE[lang];

  const answer = useCallback(
    (topic: Topic): Answer => answerFor(topic, fields, { fraudLabel: (ft) => fraudLabel(lang, ft), timeLabel: (l) => localizeTime(l, lang) }),
    [fields, lang],
  );

  const onHeard = useCallback((text: string) => {
    const q = latestQuestion(text);
    setHeard(q);
    const found = detectTopics(q);
    if (found.length) setTopics(found);
  }, []);

  /** keep listening for as long as the companion is open: each turn ends after a short pause */
  const startListening = useCallback(() => {
    if (!open.current || paused.current) return;
    listening.current = listen({
      locale,
      silenceMs: 1800,
      onPartial: onHeard,
      onFinal: (text) => {
        onHeard(text);
        // answer out loud; the mic resumes when Saathi has finished speaking
        const found = detectTopics(latestQuestion(text));
        if (found.length && reply.current?.(found[0])) return;
        window.setTimeout(startListening, 150);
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
  }, [locale, onHeard]);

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

  /** read one answer aloud; the mic pauses meanwhile so Saathi does not hear itself */
  const readOut = (topic: Topic, a: Answer) => {
    if (reading === topic) {
      stopSpeaking();
      setReading(null);
      paused.current = false;
      startListening();
      return;
    }
    paused.current = true;
    listening.current?.abort();
    setReading(topic);
    const ok = speak(`${t(lang, LABEL[topic])}: ${a.speak}`, locale, {
      rate: 0.85,
      onEnd: () => {
        setReading(null);
        paused.current = false;
        startListening();
      },
    });
    if (!ok) {
      setReading(null);
      paused.current = false;
      startListening();
    }
  };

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
    timer = window.setTimeout(go, Math.min(12000, 1500 + text.length * 90));
    speak(text, locale, { rate: 0.95, onEnd: go });
  };

  /** the last answer spoken, so Saathi does not answer its own voice if the mic picks it up */
  const lastReply = useRef<{ topic: Topic; at: number } | null>(null);
  reply.current = (topic) => {
    const prev = lastReply.current;
    if (prev && prev.topic === topic && Date.now() - prev.at < 4000) return false;
    const a = answer(topic);
    const text =
      a.kind === 'value'
        ? `${t(lang, LABEL[topic])}: ${a.speak}`
        : t(lang, a.kind === 'warning' ? 'companion.otp' : a.kind === 'yourself' ? 'companion.personal' : a.kind === 'note' ? 'companion.ack' : 'companion.missing');
    paused.current = true;
    listening.current?.abort();
    setReading(topic);
    say(text, () => {
      lastReply.current = { topic, at: Date.now() };
      setReading(null);
      paused.current = false;
      startListening();
    });
    return true;
  };

  /** one practice step: the pretend officer asks, Saathi shows the answer, then listens to the person say it */
  function askStep(i: number) {
    if (!open.current) return;
    const my = ++run.current;
    listening.current?.abort();
    setHeard('');
    if (i >= PRACTICE.length) {
      setTopics([]);
      setPractice({ step: i, phase: 'done' });
      say(t(lang, 'companion.done'), () => undefined);
      return;
    }
    const topic = PRACTICE[i];
    setTopics([topic]);
    setPractice({ step: i, phase: 'speaking' });
    say(t(lang, QUESTION[topic] ?? 'companion.waiting'), () => {
      if (run.current !== my || !open.current) return;
      setPractice({ step: i, phase: 'listening' });
      listenTurn(i, my);
    });
  }

  /** listen for the person's answer; keep listening through silence and network blips until they say something */
  function listenTurn(i: number, my: number) {
    if (run.current !== my || !open.current) return;
    listening.current = listen({
      locale,
      silenceMs: 1800,
      onPartial: (text) => {
        if (run.current === my) setHeard(text);
      },
      onFinal: (text) => {
        if (run.current !== my) return;
        if (!text.trim()) {
          window.setTimeout(() => listenTurn(i, my), 150);
          return;
        }
        setHeard(text);
        window.setTimeout(() => run.current === my && askStep(i + 1), 900);
      },
      onError: (code) => {
        if (run.current !== my) return;
        // no mic: the person reads the answer and taps "Next question"
        if (code === 'not-allowed' || code === 'unsupported') setMic('off');
        else if (code !== 'aborted') window.setTimeout(() => listenTurn(i, my), 400);
      },
    });
  }

  const startPractice = () => {
    paused.current = true;
    stopSpeaking();
    setReading(null);
    askStep(0);
  };

  const stopPractice = () => {
    run.current++;
    stopSpeaking();
    listening.current?.abort();
    setPractice(null);
    setTopics([]);
    setHeard('');
    paused.current = false;
    startListening();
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
              onClick={() => readOut(topic, a)}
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
          {practice ? (
            <span data-testid="companion-practice-status">
              {t(lang, practice.phase === 'speaking' ? 'companion.speaking' : practice.phase === 'listening' ? 'companion.yourTurn' : 'companion.done')}
            </span>
          ) : mic === 'on' ? (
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

        {practice ? (
          <section className="mt-4 rounded-2xl border border-white/20 bg-white/5 p-4" data-testid="companion-practice-box" aria-live="polite">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-100">
              <SpeakerIcon size={18} /> {t(lang, 'companion.officer')}
            </p>
            <p className="mt-1 text-lg font-semibold leading-snug text-white" data-testid="companion-officer-line">
              {practice.phase === 'done' ? t(lang, 'companion.done') : t(lang, QUESTION[PRACTICE[practice.step]] ?? 'companion.waiting')}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {practice.phase !== 'done' && (
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    askStep(practice.step + 1);
                  }}
                  data-testid="companion-next"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink-900 transition hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                >
                  {t(lang, 'companion.next')}
                </button>
              )}
              <button
                type="button"
                onClick={stopPractice}
                data-testid="companion-stop-practice"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                {t(lang, 'companion.stop')}
              </button>
            </div>
          </section>
        ) : (
          <div className="mt-4">
            <button
              type="button"
              onClick={startPractice}
              data-testid="companion-practice"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-4 py-2 text-center text-base font-semibold text-white transition hover:bg-white/20 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
            >
              <SpeakerIcon size={20} className="shrink-0" /> <span className="min-w-0 [overflow-wrap:anywhere]">{t(lang, 'companion.practice')}</span>
            </button>
            <p className="mt-1 text-sm text-slate-300">{t(lang, 'companion.practiceHint')}</p>
          </div>
        )}

        <section className="mt-5 space-y-3" aria-live="polite" aria-atomic="true" data-testid="companion-answers">
          {topics.length ? (
            <>
              <p className="text-sm font-semibold uppercase tracking-wide text-brand-100">{t(lang, 'companion.asked')}</p>
              {topics.map(card)}
            </>
          ) : (
            <p className="rounded-2xl border border-dashed border-white/25 p-5 text-base text-slate-200">{t(lang, 'companion.waiting')}</p>
          )}
        </section>

        {heard && (
          <p className="mt-3 truncate text-sm text-slate-400" data-testid="companion-heard">
            {t(lang, 'companion.heard')}: “{heard}”
          </p>
        )}

        <p className="mt-6 text-sm font-semibold text-brand-100">{t(lang, 'companion.tap')}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" data-testid="companion-tiles">
          {TILE_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setTopics([topic])}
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
