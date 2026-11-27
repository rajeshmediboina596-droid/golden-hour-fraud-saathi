import { bankShort, formatINR, formatPhone } from '../lib/extract';
import { isCollected } from '../lib/flow';
import { fraudLabel, localizeTime, t, type StrKey } from '../lib/i18n';
import { ASK_ORDER, REQUIRED_FIELDS, type AskField, type Fields, type Lang } from '../lib/types';
import { CheckIcon, DashIcon } from './Icons';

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

interface Props {
  lang: Lang;
  fields: Fields;
  skipped: AskField[];
  asking?: AskField;
  lastFilled: AskField[];
}

export function FieldChecklist({ lang, fields, skipped, asking, lastFilled }: Props) {
  const done = ASK_ORDER.filter((f) => isCollected(fields, f)).length;
  return (
    <section aria-labelledby="checklist-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card" data-testid="checklist">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h2 id="checklist-title" className="text-base font-bold text-navy-900">
          {t(lang, 'checklist.title')}
        </h2>
        <span className="text-sm font-semibold text-slate-700" aria-live="polite">
          {t(lang, 'checklist.progress', { done, total: ASK_ORDER.length })}
        </span>
      </div>
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden>
        <div className="h-full rounded-full bg-ok-600 transition-all duration-500" style={{ width: `${(done / ASK_ORDER.length) * 100}%` }} />
      </div>
      <ul className="grid grid-cols-1 gap-1.5">
        {ASK_ORDER.map((f) => {
          const have = isCollected(fields, f);
          const skip = !have && skipped.includes(f);
          const required = REQUIRED_FIELDS.includes(f);
          const value = fieldValue(f, fields, lang);
          const status = have ? t(lang, 'checklist.collected') : skip ? t(lang, 'checklist.skipped') : required ? t(lang, 'checklist.required') : t(lang, 'checklist.missing');
          const fresh = lastFilled.includes(f);
          return (
            <li
              key={f}
              data-testid={`field-${f}`}
              data-status={have ? 'collected' : skip ? 'skipped' : 'missing'}
              className={`flex min-h-[40px] items-center gap-3 rounded-xl px-2 py-1 ${asking === f ? 'bg-brand-50 ring-1 ring-brand-100' : ''}`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  have ? 'bg-ok-600 text-white' : skip ? 'bg-warn-500 text-navy-900' : 'border-2 border-dashed border-slate-300'
                } ${fresh ? 'motion-safe:animate-pop' : ''}`}
                aria-hidden
              >
                {have ? <CheckIcon size={16} /> : skip ? <DashIcon size={16} /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-tight text-slate-700">{t(lang, `fields.${f}` as StrKey)}</span>
                {value && <span className="block truncate text-[15px] font-semibold leading-snug text-navy-900">{value}</span>}
              </span>
              <span className={`shrink-0 text-xs font-semibold ${have ? 'sr-only' : skip ? 'text-warn-700' : 'text-slate-700'}`}>
                <span className="sr-only">{t(lang, `fields.${f}` as StrKey)}: </span>
                {status}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
