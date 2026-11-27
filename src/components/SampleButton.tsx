import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { PlayIcon } from './Icons';

export function SampleButton({ lang, onClick, running, onStop }: { lang: Lang; onClick: () => void; running: boolean; onStop: () => void }) {
  if (running) {
    return (
      <button
        type="button"
        onClick={onStop}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-warn-500 bg-warn-50 px-4 text-base font-semibold text-navy-900"
        data-testid="sample-stop"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-warn-500 motion-safe:animate-pulse" aria-hidden />
        {t(lang, 'demo.running')} · {t(lang, 'demo.stop')}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-600 bg-white px-4 text-base font-semibold text-brand-700 transition hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      data-testid="sample-button"
    >
      <PlayIcon size={16} />
      {t(lang, 'home.sample')}
    </button>
  );
}
