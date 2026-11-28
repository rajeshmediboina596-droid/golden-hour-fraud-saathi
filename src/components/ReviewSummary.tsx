import { isCollected } from '../lib/flow';
import { t, type StrKey } from '../lib/i18n';
import { ASK_ORDER, type AskField, type Fields, type Lang } from '../lib/types';
import { fieldValue } from './FieldChecklist';

/**
 * Shown with "Prepare my complaint": what Saathi understood, right where the person is asked to check it
 * (the checklist at the top of the chat has usually scrolled away by now).
 */
export function ReviewSummary({ lang, fields }: { lang: Lang; fields: Fields }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-3" aria-labelledby="review-title" data-testid="review-summary">
      <h2 id="review-title" className="text-[15px] font-semibold text-navy-900">
        {t(lang, 'review.title')}
      </h2>
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
        {ASK_ORDER.map((f: AskField) => {
          const have = isCollected(fields, f);
          return (
            <div key={f} className="min-w-0" data-testid={`review-${f}`}>
              <dt className="text-[13px] leading-tight text-slate-700">{t(lang, `fields.${f}` as StrKey)}</dt>
              <dd className={`nums line-clamp-2 text-[15px] font-semibold leading-snug [overflow-wrap:anywhere] ${have ? 'text-navy-900' : 'text-warn-700'}`} title={fieldValue(f, fields, lang)}>
                {have ? fieldValue(f, fields, lang) : t(lang, 'result.notGiven')}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-2 text-[13px] leading-snug text-slate-700">{t(lang, 'review.editLater')}</p>
    </section>
  );
}
