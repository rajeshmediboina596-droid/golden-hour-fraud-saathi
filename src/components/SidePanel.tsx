import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { AlertIcon } from './Icons';

function Stats({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  const num = compact ? 'text-[22px]' : 'text-2xl';
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl bg-white p-4 shadow-card">
        <p className={`${num} font-display font-bold text-ink-900`}>24 lakh+</p>
        <p className="text-[14px] leading-snug text-slate-700">{t(lang, 'side.stat1')}</p>
      </div>
      <div className="rounded-2xl bg-white p-4 shadow-card">
        <p className={`${num} font-display font-bold text-ok-700`}>₹11,158 cr</p>
        <p className="text-[14px] leading-snug text-slate-700">{t(lang, 'side.stat2')}</p>
      </div>
    </div>
  );
}

/** Phones and tablets: the problem Saathi solves, shown on the home screen below the mic. */
export function ProblemCard({ lang }: { lang: Lang }) {
  return (
    <section aria-labelledby="problem-title" className="rounded-3xl border border-slate-200 bg-slate-50 p-4 lg:hidden" data-testid="problem-card">
      <h2 id="problem-title" className="flex items-center gap-2 text-[19px]">
        <AlertIcon size={20} className="shrink-0 text-brand-700" />
        {t(lang, 'side.title')}
      </h2>
      <p className="mt-2 text-[16px] leading-relaxed text-slate-700">{t(lang, 'side.body')}</p>
      <div className="mt-3">
        <Stats lang={lang} compact />
      </div>
    </section>
  );
}

/** Wide screens: explains the problem and the product next to the app column. */
export function SidePanel({ lang }: { lang: Lang }) {
  const points = [t(lang, 'side.p1'), t(lang, 'side.p2'), t(lang, 'side.p3')];
  return (
    <aside
      className="hidden min-w-0 max-w-xl flex-1 flex-col gap-6 self-start py-10 lg:sticky lg:top-16 lg:flex lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto"
      aria-label={t(lang, 'side.how')}
      data-testid="side-panel"
    >
      <h2 className="text-balance text-[40px] font-bold leading-[1.1] text-ink-900">{t(lang, 'side.title')}</h2>
      <p className="text-lg leading-relaxed text-slate-700">{t(lang, 'side.body')}</p>
      <Stats lang={lang} />
      <div>
        <h2 className="mb-3 text-lg font-bold text-ink-900">{t(lang, 'side.how')}</h2>
        <ol className="space-y-3">
          {points.map((p, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white">{i + 1}</span>
              <span className="text-slate-700">{p}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="rounded-2xl border border-ok-600/30 bg-ok-50 p-4 text-sm font-semibold text-ink-900">{t(lang, 'side.trust')}</p>
    </aside>
  );
}
