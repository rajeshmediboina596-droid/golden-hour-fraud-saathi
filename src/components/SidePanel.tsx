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

/** Phones and tablets: the first thing on the home screen says why Saathi exists (desktop has the side panel). */
// `scale` undoes the text-size zoom, like the hero: this card sits above the mic and must not push it off the first screen
export function ProblemCard({ lang, scale = 1 }: { lang: Lang; scale?: number }) {
  return (
    <section
      aria-labelledby="problem-title"
      className="rounded-3xl border border-brand-100 bg-white px-4 py-3 shadow-card lg:hidden"
      style={scale !== 1 ? { zoom: 1 / scale } : undefined}
      data-testid="problem-card"
    >
      <h2 id="problem-title" className="flex items-center gap-2 text-[17px] leading-tight">
        <AlertIcon size={18} className="shrink-0 text-brand-700" />
        {t(lang, 'why.title')}
      </h2>
      <p className="mt-1 text-[16px] leading-snug text-slate-700">{t(lang, 'why.body')}</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] leading-snug text-slate-700">
        <li>
          <strong className="font-display text-ink-900">24 lakh+</strong> {t(lang, 'why.stat1')}
        </li>
        <li>
          <strong className="font-display text-ok-700">₹11,158 cr</strong> {t(lang, 'why.stat2')}
        </li>
      </ul>
    </section>
  );
}

/** Wide screens: explains the problem and the product next to the app column. */
export function SidePanel({ lang }: { lang: Lang }) {
  const points = [t(lang, 'side.p1'), t(lang, 'side.p2'), t(lang, 'side.p3')];
  return (
    <aside
      // scrolls with the page: no inner scrollbar, which on short laptop screens clipped the text and looked like a separate window
      className="hidden min-w-0 max-w-xl flex-1 flex-col gap-6 self-start py-10 lg:flex"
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
