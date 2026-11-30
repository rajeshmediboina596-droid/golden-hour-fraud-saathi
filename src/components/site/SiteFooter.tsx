import { t } from '../../lib/i18n';
import { link, PAGES } from '../../lib/route';
import type { Lang } from '../../lib/types';
import { ExternalIcon, PhoneIcon, ShieldIcon } from '../Icons';
import { ThemeToggle } from '../ThemeToggle';

export const REPO_URL = 'https://github.com/rajeshmediboina596-droid/golden-hour-fraud-saathi';

/** Official help first, then what Saathi is and is not, then settings. */
export function SiteFooter({ lang }: { lang: Lang }) {
  const help: Array<[string, string, string]> = [
    ['tel:1930', '1930', t(lang, 'foot.1930')],
    ['tel:112', '112', t(lang, 'foot.112')],
  ];
  return (
    <footer className="bg-ink-900 text-stone-300" data-testid="site-footer">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:px-8">
        <div>
          <h2 className="font-display text-[22px] font-bold text-white">{t(lang, 'foot.help')}</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {help.map(([href, num, label]) => (
              <li key={num}>
                <a
                  href={href}
                  className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/15 px-4 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <PhoneIcon size={20} className="shrink-0 text-danger-500" />
                  <span>
                    <span className="nums block font-display text-[20px] font-extrabold leading-none">{num}</span>
                    <span className="mt-1 block text-[13px] leading-none text-stone-300">{label}</span>
                  </span>
                </a>
              </li>
            ))}
            <li>
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-white/15 px-4 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ExternalIcon size={20} className="shrink-0 text-brand-100" />
                <span>
                  <span className="block font-display text-[17px] font-bold leading-none">cybercrime.gov.in</span>
                  <span className="mt-1 block text-[13px] leading-none text-stone-300">{t(lang, 'foot.portal')}</span>
                </span>
              </a>
            </li>
          </ul>
          <p className="mt-6 max-w-[60ch] text-[15px] leading-relaxed">{t(lang, 'foot.disclaimer')}</p>
        </div>
        <div className="flex flex-col gap-6 lg:items-end">
          <nav aria-label="Saathi" className="lg:text-right">
            <ul className="flex flex-wrap gap-x-5 gap-y-1 lg:justify-end">
              {([['/', 'page.home'], ...PAGES] as const).map(([p, key]) => (
                <li key={p}>
                  <a {...link(p)} className="inline-flex min-h-[44px] min-w-[44px] items-center text-[15px] font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    {t(lang, key)}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="lg:text-right">
            <p className="mb-2 text-[14px] font-semibold text-white">{t(lang, 'foot.settings')}</p>
            <ThemeToggle lang={lang} />
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-[14px] sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p className="flex items-center gap-2">
            <ShieldIcon size={16} className="shrink-0 text-brand-100" />
            {t(lang, 'foot.built')}
          </p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t(lang, 'foot.source')} <ExternalIcon size={14} />
          </a>
        </div>
      </div>
    </footer>
  );
}
