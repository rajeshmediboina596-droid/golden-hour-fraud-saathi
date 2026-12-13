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

/** "Try a sample": shows judges and new users the whole flow without speaking. A quiet secondary action. */
export function SampleButton({ lang, onClick, running, onStop, variant = 'tile' }: Props) {
  if (variant === 'pill' || running) {
    return running ? (
      <button
        type="button"
        onClick={onStop}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-900 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
        data-testid="sample-stop"
      >
        <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden />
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
      title={t(lang, 'home.sampleHint')}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 active:bg-brand-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      data-testid="sample-button"
    >
      <PlayIcon size={16} />
      {t(lang, 'home.sample')}
      <span className="sr-only">: {t(lang, 'home.sampleHint')}</span>
    </button>
  );
}
