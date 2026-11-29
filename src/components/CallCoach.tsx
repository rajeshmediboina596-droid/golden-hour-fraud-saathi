import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { speakable } from '../lib/coach';
import { t } from '../lib/i18n';
import { canSpeak, speak, stopSpeaking } from '../lib/speech';
import { SPEECH_LOCALE, type Lang } from '../lib/types';
import { ArrowIcon, BackIcon, CloseIcon, PhoneIcon, SpeakerIcon, StopIcon } from './Icons';

interface Props {
  lang: Lang;
  lines: string[];
  onClose: () => void;
}

/**
 * Full-screen "call coach" for the 1930 call (on speakerphone): one line of the script at a
 * time in very large text, Back / Next, and a button that reads the line out with long
 * numbers spoken digit by digit.
 */
export function CallCoach({ lang, lines, onClose }: Props) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const last = i >= lines.length - 1;

  // relative steps with a functional update: fast key presses never read a stale line number
  const step = (delta: number) => {
    stopSpeaking();
    setPlaying(false);
    setI((v) => Math.max(0, Math.min(lines.length - 1, v + delta)));
  };

  useEffect(() => {
    nextBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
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
  });

  const read = () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speak(speakable(lines[i]), SPEECH_LOCALE[lang], { rate: 0.9, onEnd: () => setPlaying(false) });
  };

  const btn =
    'inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[17px] font-semibold transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4';

  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-labelledby="coach-title"
      data-testid="call-coach"
      className="fixed inset-0 z-50 flex flex-col bg-ink-900 text-white motion-safe:animate-rise"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        <div className="flex items-center gap-3">
          <h2 id="coach-title" className="min-w-0 flex-1 text-[19px] font-semibold text-brand-100">
            {t(lang, 'coach.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'coach.close')}
            data-testid="coach-close"
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
          >
            <CloseIcon size={24} />
          </button>
        </div>

        <p className="mt-4 text-[15px] font-semibold text-stone-300" data-testid="coach-progress">
          {t(lang, 'coach.step', { n: i + 1, total: lines.length })}
        </p>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {lines.map((_, k) => (
            <span key={k} className={`h-1.5 flex-1 rounded-full ${k <= i ? 'bg-brand-400' : 'bg-white/15'}`} />
          ))}
        </div>

        <div className="flex flex-1 items-center py-6">
          <p lang={lang} aria-live="polite" data-testid="coach-line" className="nums w-full text-[30px] font-semibold leading-snug [overflow-wrap:anywhere] sm:text-[40px]">
            {lines[i]}
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {canSpeak() && (
            <button type="button" onClick={read} data-testid="coach-read" className={`${btn} bg-white/10 hover:bg-white/20 focus-visible:ring-white/40`}>
              {playing ? <StopIcon size={20} className="shrink-0" /> : <SpeakerIcon size={20} className="shrink-0" />}
              {playing ? t(lang, 'btn.stopReading') : t(lang, 'coach.read')}
            </button>
          )}
          <a href="tel:1930" data-testid="coach-call" className={`${btn} bg-danger-600 text-white hover:bg-danger-700 focus-visible:ring-danger-600/40`}>
            <PhoneIcon size={20} className="shrink-0" /> {t(lang, 'btn.call1930')}
          </a>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={i === 0}
            data-testid="coach-prev"
            className={`${btn} border border-white/25 hover:bg-white/10 focus-visible:ring-white/40 disabled:opacity-40`}
          >
            <BackIcon size={20} className="shrink-0" /> {t(lang, 'coach.prev')}
          </button>
          <button
            ref={nextBtn}
            type="button"
            onClick={() => (last ? onClose() : step(1))}
            data-testid="coach-next"
            className={`${btn} bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-400/50`}
          >
            {last ? t(lang, 'coach.finish') : t(lang, 'coach.next')} {!last && <ArrowIcon size={20} className="shrink-0" />}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
