import type { ReactNode } from 'react';
import { LANG_NAMES, t, type StrKey } from '../../lib/i18n';
import { LANGS, type Lang } from '../../lib/types';
import { BetaTag, isBetaLang } from '../LanguagePicker';
import { BankIcon, CheckIcon, ClockIcon, DocIcon, LockIcon, MicIcon, PhoneIcon, ShareIcon, ShieldIcon, SparkIcon } from '../Icons';

const wrap = 'mx-auto w-full max-w-6xl px-4 lg:px-8';
const h2 = 'text-balance font-display text-[28px] font-bold leading-tight tracking-[-0.015em] text-ink-900 sm:text-[34px]';

/** Three figures, set as type: how big the problem is and that fast reporting works. */
export function StatsBand({ lang }: { lang: Lang }) {
  const stats: Array<[string, StrKey, string]> = [
    ['24 lakh+', 'stats.complaints', 'text-ink-900'],
    ['6,600', 'stats.perDay', 'text-ink-900'],
    ['₹11,158 cr', 'stats.saved', 'text-ok-700'],
  ];
  return (
    <section aria-label={t(lang, 'gh.label')} className="border-b border-slate-200 bg-white" data-testid="stats">
      <div className={`${wrap} py-8 sm:py-10`}>
        <dl className="grid gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-slate-200">
          {stats.map(([value, label, tone]) => (
            <div key={label} className="flex flex-col-reverse sm:px-6 sm:first:pl-0">
              <dt className="mt-1 max-w-[30ch] text-[15px] leading-snug text-slate-700">{t(lang, label)}</dt>
              <dd className={`nums font-display text-[34px] font-extrabold leading-none tracking-[-0.02em] sm:text-[40px] ${tone}`}>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-[13px] leading-snug text-slate-700">{t(lang, 'stats.source')}</p>
      </div>
    </section>
  );
}

/** A real sequence, so it is numbered: speak, we fill the details, you call 1930. */
export function HowSection({ lang }: { lang: Lang }) {
  const steps: Array<[StrKey, StrKey, typeof MicIcon]> = [
    ['how.1', 'how.1d', MicIcon],
    ['how.2', 'how.2d', CheckIcon],
    ['how.3', 'how.3d', PhoneIcon],
  ];
  return (
    <section id="how" aria-labelledby="how-title" className="defer-render scroll-mt-20 py-12 sm:py-16" data-testid="how">
      <div className={wrap}>
        <h2 id="how-title" className={h2}>
          {t(lang, 'how.title')}
        </h2>
        <ol className="relative mt-8 grid gap-6 sm:grid-cols-3 sm:gap-8">
          {/* the line that joins the steps: down on phones, across on wider screens */}
          <span className="absolute bottom-6 left-[22px] top-6 w-0.5 bg-slate-300 sm:bottom-auto sm:left-6 sm:right-6 sm:top-[22px] sm:h-0.5 sm:w-auto" aria-hidden />
          {steps.map(([title, desc, Icon], i) => (
            <li key={title} className="relative flex gap-4 sm:flex-col">
              <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display text-[18px] font-bold text-white ring-4 ring-[#F3F2EF]" aria-hidden>
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-[19px] font-bold leading-tight text-ink-900 [overflow-wrap:anywhere]">
                  <Icon size={18} className="mr-2 inline-block align-[-2px] text-brand-600" />
                  <span className="sr-only">{i + 1}. </span>
                  {t(lang, title)}
                </span>
                <span className="mt-1 block text-[16px] leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{t(lang, desc)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function FeaturesSection({ lang }: { lang: Lang }) {
  const items: Array<[StrKey, StrKey, typeof DocIcon]> = [
    ['feat.complaint', 'feat.complaintD', DocIcon],
    ['feat.script', 'feat.scriptD', PhoneIcon],
    ['feat.letter', 'feat.letterD', BankIcon],
    ['feat.timer', 'feat.timerD', ClockIcon],
    ['feat.family', 'feat.familyD', ShareIcon],
    ['feat.ack', 'feat.ackD', CheckIcon],
  ];
  return (
    <section id="features" aria-labelledby="feat-title" className="defer-render scroll-mt-20 border-y border-slate-200 bg-white py-12 sm:py-16" data-testid="features">
      <div className={wrap}>
        <h2 id="feat-title" className={h2}>
          {t(lang, 'feat.title')}
        </h2>
        <p className="mt-2 max-w-[60ch] text-[17px] leading-relaxed text-slate-700">{t(lang, 'feat.lead')}</p>
        <ul className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([title, desc, Icon]) => (
            <li key={title} className="flex gap-4 border-t border-slate-200 py-5">
              <Icon size={22} className="mt-0.5 shrink-0 text-brand-600" />
              <div className="min-w-0">
                <h3 className="font-display text-[18px] font-bold leading-snug text-ink-900">{t(lang, title)}</h3>
                <p className="mt-1 text-[16px] leading-relaxed text-slate-700">{t(lang, desc)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Every language written in its own script, large: the page's second memorable moment. Tap to switch. */
export function LanguagesSection({ lang, onLang }: { lang: Lang; onLang: (l: Lang) => void }) {
  return (
    <section id="languages" aria-labelledby="langs-title" className="defer-render scroll-mt-20 bg-ink-900 py-12 text-white sm:py-16" data-testid="languages">
      <div className={wrap}>
        <h2 id="langs-title" className="text-balance font-display text-[28px] font-bold leading-tight tracking-[-0.015em] text-white sm:text-[34px]">
          {t(lang, 'langs.title')}
        </h2>
        <p className="mt-2 max-w-[60ch] text-[17px] leading-relaxed text-stone-300">{t(lang, 'langs.body')}</p>
        <ul className="mt-8 flex flex-wrap gap-x-2 gap-y-2 sm:gap-x-3">
          {LANGS.map((l) => {
            const active = l === lang;
            return (
              <li key={l}>
                <button
                  type="button"
                  lang={l}
                  aria-pressed={active}
                  onClick={() => onLang(l)}
                  data-testid={`langwall-${l}`}
                  className={`lang-name min-h-[52px] rounded-2xl px-3 text-[26px] font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:text-[36px] ${
                    active ? 'bg-white text-ink-900' : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {LANG_NAMES[l]}
                  {isBetaLang(l) && <BetaTag lang={lang} className="sm:text-[12px]" />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-8 flex max-w-[70ch] items-start gap-2 text-[14px] leading-relaxed text-stone-400">
          <SparkIcon size={16} className="mt-0.5 shrink-0" />
          {t(lang, 'langs.note')}
        </p>
      </div>
    </section>
  );
}

export function SafetySection({ lang, children }: { lang: Lang; children?: ReactNode }) {
  const items: Array<[StrKey, StrKey, typeof LockIcon]> = [
    ['safe.otp', 'safe.otpD', LockIcon],
    ['safe.filing', 'safe.filingD', ShieldIcon],
    ['safe.private', 'safe.privateD', LockIcon],
    ['safe.offline', 'safe.offlineD', CheckIcon],
  ];
  return (
    <section id="safety" aria-labelledby="safe-title" className="defer-render scroll-mt-20 py-12 sm:py-16" data-testid="safety">
      <div className={wrap}>
        <h2 id="safe-title" className={h2}>
          {t(lang, 'safe.title')}
        </h2>
        <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {items.map(([title, desc, Icon]) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ok-50 text-ok-700" aria-hidden>
                <Icon size={20} />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-[18px] font-bold leading-snug text-ink-900">{t(lang, title)}</h3>
                <p className="mt-1 text-[16px] leading-relaxed text-slate-700">{t(lang, desc)}</p>
              </div>
            </li>
          ))}
        </ul>
        {children && <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">{children}</div>}
      </div>
    </section>
  );
}

export function FaqSection({ lang }: { lang: Lang }) {
  const qa: Array<[StrKey, StrKey]> = [
    ['faq.q1', 'faq.a1'],
    ['faq.q2', 'faq.a2'],
    ['faq.q3', 'faq.a3'],
    ['faq.q4', 'faq.a4'],
    ['faq.q5', 'faq.a5'],
  ];
  return (
    <section id="faq" aria-labelledby="faq-title" className="defer-render scroll-mt-20 border-t border-slate-200 bg-white py-12 sm:py-16" data-testid="faq">
      <div className={`${wrap} lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <h2 id="faq-title" className={h2}>
          {t(lang, 'faq.title')}
        </h2>
        <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200 lg:mt-0">
          {qa.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-[18px] font-bold leading-snug text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 [&::-webkit-details-marker]:hidden">
                {t(lang, q)}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 text-[20px] leading-none text-slate-700 transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="pb-4 pr-12 text-[16px] leading-relaxed text-slate-700">{t(lang, a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
