import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { ShieldIcon } from './Icons';

/** Wide screens only: explains the product to judges / families next to the app frame. */
export function SidePanel({ lang }: { lang: Lang }) {
  const points = [t(lang, 'side.p1'), t(lang, 'side.p2'), t(lang, 'side.p3')];
  return (
    <aside className="hidden max-w-md flex-1 flex-col justify-center gap-6 py-10 lg:flex" aria-label={t(lang, 'side.how')}>
      <div className="flex items-center gap-3 text-navy-900">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-brand-100">
          <ShieldIcon size={28} />
        </span>
        <span className="text-2xl font-bold">Saathi</span>
      </div>
      <h2 className="text-4xl font-bold leading-tight text-navy-900">{t(lang, 'side.title')}</h2>
      <p className="text-lg text-slate-700">{t(lang, 'side.body')}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-card">
          <p className="text-2xl font-bold text-navy-900">24 lakh+</p>
          <p className="text-sm text-slate-700">financial-fraud complaints in 2025 (≈6,600 a day)</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-card">
          <p className="text-2xl font-bold text-ok-700">₹11,158 cr</p>
          <p className="text-sm text-slate-700">saved through 1930 by fast reporting (till June 2026)</p>
        </div>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-bold text-navy-900">{t(lang, 'side.how')}</h2>
        <ol className="space-y-3">
          {points.map((p, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 font-bold text-white">{i + 1}</span>
              <span className="text-slate-700">{p}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="rounded-2xl border border-ok-600/30 bg-ok-50 p-4 text-sm font-semibold text-navy-900">{t(lang, 'side.trust')}</p>
    </aside>
  );
}
