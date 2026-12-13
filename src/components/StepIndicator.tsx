import { Fragment } from 'react';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CheckIcon } from './Icons';

/**
 * Speak -> Confirm -> Report, with a "Progress 2/3" counter above. Labels sit under the dots (not beside them) so long Telugu / Kannada words
 * get the full column width and wrap instead of being cut off on a 360px phone.
 */
export function StepIndicator({ lang, step }: { lang: Lang; step: 0 | 1 | 2 }) {
  const steps = [t(lang, 'steps.speak'), t(lang, 'steps.confirm'), t(lang, 'steps.report')];
  return (
    <nav aria-label={t(lang, 'steps.label')} className="px-4 pt-4" data-testid="steps">
      {/* "Progress 2/3": where you are, in words any language can read */}
      <p className="mb-2 text-center text-sm font-semibold text-slate-700" data-testid="step-count">
        {t(lang, 'steps.label')} <span className="nums">{step + 1}/3</span>
      </p>
      <ol className="flex items-start">
        {steps.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <Fragment key={s}>
              <li className="flex w-[30%] min-w-0 flex-col items-center gap-1 text-center" aria-current={current ? 'step' : undefined}>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    done ? 'bg-ok-600 text-white' : current ? 'bg-brand-600 text-white' : 'border border-slate-300 bg-white text-slate-700'
                  }`}
                  aria-hidden
                >
                  {done ? <CheckIcon size={16} /> : i + 1}
                </span>
                <span className={`max-w-full text-sm font-semibold leading-tight [overflow-wrap:anywhere] ${current ? 'text-ink-900' : 'text-slate-700'}`}>{s}</span>
              </li>
              {i < steps.length - 1 && <li aria-hidden className={`mt-3.5 h-0.5 min-w-[8px] flex-1 rounded ${done ? 'bg-ok-600' : 'bg-slate-300'}`} />}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
