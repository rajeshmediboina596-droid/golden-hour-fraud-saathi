import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';

export const TEXT_SCALES = [1, 1.15, 1.3] as const;

/** Bigger text for older eyes: cycles 100% → 115% → 130%. */
export function TextSizeToggle({ lang, scale, onChange }: { lang: Lang; scale: number; onChange: (s: number) => void }) {
  const i = Math.max(0, TEXT_SCALES.indexOf(scale as (typeof TEXT_SCALES)[number]));
  const next = TEXT_SCALES[(i + 1) % TEXT_SCALES.length];
  return (
    <button
      type="button"
      onClick={() => onChange(next)}
      data-testid="text-size"
      aria-label={`${t(lang, 'size.label')}: ${Math.round(scale * 100)}%`}
      title={t(lang, 'size.label')}
      className="relative flex h-11 w-11 items-end justify-center gap-px rounded-xl pb-2.5 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      <span className="font-display text-[13px] font-semibold leading-none">A</span>
      <span className="font-display text-[19px] font-semibold leading-none">A</span>
      <span className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 gap-0.5" aria-hidden>
        {TEXT_SCALES.map((s, j) => (
          <span key={s} className={`h-1 w-1 rounded-full ${j <= i ? 'bg-white' : 'bg-white/30'}`} />
        ))}
      </span>
    </button>
  );
}
