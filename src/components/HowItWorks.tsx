import { t, type StrKey } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CheckIcon, MicIcon, PhoneIcon } from './Icons';

const STEPS: Array<{ title: StrKey; desc: StrKey; icon: typeof MicIcon; tone: string }> = [
  { title: 'how.1', desc: 'how.1d', icon: MicIcon, tone: 'from-brand-500 to-brand-700' },
  { title: 'how.2', desc: 'how.2d', icon: CheckIcon, tone: 'from-ok-600 to-ok-700' },
  { title: 'how.3', desc: 'how.3d', icon: PhoneIcon, tone: 'from-danger-600 to-danger-700' },
];

/** Three steps, so a first-time user knows exactly what will happen before they speak. */
export function HowItWorks({ lang }: { lang: Lang }) {
  return (
    <section aria-labelledby="how-title" className="rounded-3xl border border-slate-200 bg-white p-4 shadow-card">
      <h2 id="how-title" className="mb-3 text-[19px]">
        {t(lang, 'how.title')}
      </h2>
      <ol className="relative space-y-3">
        <span className="absolute bottom-6 left-[21px] top-6 w-0.5 bg-gradient-to-b from-brand-100 via-ok-600/30 to-danger-600/30" aria-hidden />
        {STEPS.map(({ title, desc, icon: Icon, tone }, i) => (
          <li key={title} className="relative flex items-center gap-3">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-md`} aria-hidden>
              <Icon size={20} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[17px] font-semibold leading-tight text-navy-900">
                <span className="sr-only">{i + 1}. </span>
                {t(lang, title)}
              </span>
              <span className="block text-[15px] leading-snug text-slate-700">{t(lang, desc)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
