import { isCollected } from '../lib/flow';
import { t, type StrKey } from '../lib/i18n';
import { ASK_ORDER, type AskField, type Fields, type Lang } from '../lib/types';
import { AlertIcon, BankIcon, CheckIcon, ClockIcon, HashIcon, RupeeIcon, UserIcon } from './Icons';

const ICONS: Record<AskField, typeof RupeeIcon> = {
  amount: RupeeIcon,
  bank: BankIcon,
  time: ClockIcon,
  fraudType: AlertIcon,
  fraudsterId: UserIcon,
  utr: HashIcon,
};

interface Props {
  lang: Lang;
  fields: Fields;
  skipped: AskField[];
  asking?: AskField;
  onOpen: () => void;
}

/**
 * Compact progress in the header once the checklist has scrolled away: one dot per detail
 * (green = have it, amber = skipped, ring = being asked now). Tapping it jumps back to the checklist.
 */
export function ProgressStrip({ lang, fields, skipped, asking, onOpen }: Props) {
  const done = ASK_ORDER.filter((f) => isCollected(fields, f)).length;
  const label = t(lang, 'checklist.progress', { done, total: ASK_ORDER.length });
  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="progress-strip"
      aria-label={`${t(lang, 'checklist.title')}: ${label}`}
      className="flex w-full items-center gap-2 border-t border-white/10 px-4 py-1.5 text-left motion-safe:animate-rise focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
    >
      <span className="flex gap-1" aria-hidden>
        {ASK_ORDER.map((f) => {
          const have = isCollected(fields, f);
          const skip = !have && skipped.includes(f);
          const Icon = ICONS[f];
          return (
            <span
              key={f}
              title={t(lang, `fields.${f}` as StrKey)}
              className={`flex h-6 w-6 items-center justify-center rounded-full ${
                have ? 'bg-ok-600 text-white' : skip ? 'bg-warn-500 text-navy-900' : 'bg-white/10 text-brand-100'
              } ${asking === f ? 'ring-2 ring-amber-300' : ''}`}
            >
              {have ? <CheckIcon size={12} /> : <Icon size={12} />}
            </span>
          );
        })}
      </span>
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-brand-100">{label}</span>
    </button>
  );
}
