import { useState, type ReactNode } from 'react';
import { bankShort, formatINR, formatPhone } from '../lib/extract';
import { isCollected } from '../lib/flow';
import { fraudLabel, localizeTime, t, type StrKey } from '../lib/i18n';
import { ASK_ORDER, REQUIRED_FIELDS, type AskField, type Fields, type Lang } from '../lib/types';
import { AlertIcon, BankIcon, CheckIcon, ChevronIcon, ClockIcon, DashIcon, HashIcon, RupeeIcon, UserIcon } from './Icons';

export function fieldValue(f: AskField, fields: Fields, lang: Lang): string | undefined {
  switch (f) {
    case 'amount':
      return fields.amount ? formatINR(fields.amount) : undefined;
    case 'bank':
      return fields.bank ? bankShort(fields.bank) + (fields.accountLast4 ? ` ··${fields.accountLast4}` : '') : undefined;
    case 'time':
      return fields.time ? localizeTime(fields.time.label, lang) : undefined;
    case 'fraudType':
      return fields.fraudType ? fraudLabel(lang, fields.fraudType) : undefined;
    case 'fraudsterId':
      return [fields.fraudsterPhone && formatPhone(fields.fraudsterPhone), fields.fraudsterUpi].filter(Boolean).join(' · ') || undefined;
    case 'utr':
      return fields.utr;
  }
}

const ICONS: Record<AskField, (p: { size?: number }) => ReactNode> = {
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
  lastFilled: AskField[];
}

/** Live checklist: what Saathi has understood so far. Compact two-column tiles; collapsible to give the chat room. */
export function FieldChecklist({ lang, fields, skipped, asking, lastFilled }: Props) {
  const [open, setOpen] = useState(true);
  const done = ASK_ORDER.filter((f) => isCollected(fields, f)).length;
  const pct = (done / ASK_ORDER.length) * 100;

  return (
    <section aria-labelledby="checklist-title" className="rounded-2xl border border-slate-200 bg-white shadow-card" data-testid="checklist">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="checklist-body"
        className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        {/* progress ring */}
        <span className="relative h-10 w-10 shrink-0" aria-hidden>
          <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90">
            <circle cx="18" cy="18" r="15" fill="none" stroke="#E2E8F0" strokeWidth="4" />
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="#16A34A"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${(pct / 100) * 94.25} 94.25`}
              className="transition-all duration-500"
            />
          </svg>
          <span className="nums absolute inset-0 flex items-center justify-center text-xs font-semibold text-ink-900">{done}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span id="checklist-title" className="block text-sm font-semibold leading-tight text-ink-900">
            {t(lang, 'checklist.title')}
          </span>
          <span className="block text-sm text-slate-700" aria-live="polite">
            {t(lang, 'checklist.progress', { done, total: ASK_ORDER.length })}
          </span>
        </span>
        <ChevronIcon size={20} className={`shrink-0 text-slate-700 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <ul id="checklist-body" className={`grid grid-cols-2 gap-2 px-3 pb-3 ${open ? '' : 'hidden'}`}>
        {ASK_ORDER.map((f) => {
          const have = isCollected(fields, f);
          const skip = !have && skipped.includes(f);
          const required = REQUIRED_FIELDS.includes(f);
          const value = fieldValue(f, fields, lang);
          const current = asking === f;
          const status = have
            ? t(lang, 'checklist.collected')
            : skip
              ? t(lang, 'checklist.skipped')
              : required
                ? t(lang, 'checklist.required')
                : t(lang, 'checklist.missing');
          const Icon = ICONS[f];
          return (
            <li
              key={f}
              data-testid={`field-${f}`}
              data-status={have ? 'collected' : skip ? 'skipped' : 'missing'}
              aria-current={current ? 'step' : undefined}
              className={`relative min-w-0 rounded-xl border px-3 py-2 transition ${
                current
                  ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-100'
                  : have
                    ? 'border-ok-600/25 bg-ok-50'
                    : skip
                      ? 'border-warn-500/40 bg-warn-50'
                      : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-start gap-1.5">
                <span className={`shrink-0 ${have ? 'text-ok-700' : current ? 'text-brand-700' : 'text-slate-700'}`} aria-hidden>
                  <Icon size={15} />
                </span>
                <span className="min-w-0 flex-1 text-xs font-semibold leading-tight text-slate-700 [overflow-wrap:anywhere]">{t(lang, `fields.${f}` as StrKey)}</span>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                    have ? 'bg-ok-600 text-white' : skip ? 'bg-warn-500 text-ink-900' : 'border-2 border-dashed border-slate-300'
                  }`}
                  // the field just captured (no animation: a calm UI only moves the mic while listening)
                  data-new={lastFilled.includes(f) || undefined}
                  aria-hidden
                >
                  {have ? <CheckIcon size={12} /> : skip ? <DashIcon size={12} /> : null}
                </span>
              </div>
              <p className={`nums mt-0.5 line-clamp-2 text-sm leading-snug [overflow-wrap:anywhere] ${value ? 'font-semibold text-ink-900' : 'text-slate-700'}`} title={value}>
                {value ?? status}
              </p>
              <span className="sr-only">
                {t(lang, `fields.${f}` as StrKey)}: {status}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
