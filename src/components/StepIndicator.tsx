import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CheckIcon } from './Icons';

export function StepIndicator({ lang, step }: { lang: Lang; step: 0 | 1 | 2 }) {
  const steps = [t(lang, 'steps.speak'), t(lang, 'steps.confirm'), t(lang, 'steps.report')];
  return (
    <nav aria-label={t(lang, 'steps.label')} className="px-4 pt-3">
      <ol className="flex items-center gap-2">
        {steps.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={s} className="flex min-w-0 flex-1 items-center gap-2" aria-current={current ? 'step' : undefined}>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                  done ? 'bg-ok-600 text-white' : current ? 'bg-brand-600 text-white shadow' : 'border border-slate-300 bg-white text-slate-700'
                }`}
              >
                {done ? <CheckIcon size={16} /> : i + 1}
              </span>
              <span className={`truncate text-sm font-semibold ${current ? 'text-navy-900' : 'text-slate-700'}`}>{s}</span>
              {i < steps.length - 1 && <span className={`h-0.5 min-w-[6px] flex-1 rounded ${done ? 'bg-ok-600' : 'bg-slate-300'}`} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
