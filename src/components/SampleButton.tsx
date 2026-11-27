import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { PlayIcon, StopIcon } from './Icons';

interface Props {
  lang: Lang;
  onClick: () => void;
  running: boolean;
  onStop: () => void;
  variant?: 'tile' | 'pill';
}

/** "Try a sample": shows judges and new users the whole flow without speaking. */
export function SampleButton({ lang, onClick, running, onStop, variant = 'tile' }: Props) {
  if (variant === 'pill' || running) {
    return running ? (
      <button
        type="button"
        onClick={onStop}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-warn-500 bg-warn-50 px-4 text-[15px] font-semibold text-navy-900 ${variant === 'tile' ? 'min-h-[96px] rounded-3xl' : ''}`}
        data-testid="sample-stop"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-warn-500 motion-safe:animate-pulse" aria-hidden />
        {t(lang, 'demo.running')}
        <StopIcon size={16} />
        <span className="sr-only">{t(lang, 'demo.stop')}</span>
      </button>
    ) : null;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[96px] flex-col justify-between rounded-3xl border border-brand-100 bg-gradient-to-br from-white to-brand-50 p-4 text-left shadow-card transition hover:border-brand-600 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      data-testid="sample-button"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-600 text-white" aria-hidden>
        <PlayIcon size={16} />
      </span>
      <span>
        <span className="block font-display text-[18px] font-semibold leading-tight text-navy-900">{t(lang, 'home.sample')}</span>
        <span className="block text-[13px] leading-snug text-slate-700">{t(lang, 'home.sampleHint')}</span>
      </span>
    </button>
  );
}
