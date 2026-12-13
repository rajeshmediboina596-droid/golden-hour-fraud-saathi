import type { ReactNode } from 'react';
import { t } from '../../lib/i18n';
import type { Lang } from '../../lib/types';

/**
 * The golden hour as a strip of time: the moment of fraud, the first hour (when 1930 can most
 * often still freeze the money) and everything after. Still, no animation; shown on /how-it-works.
 */
export function GoldenBand({ lang }: { lang: Lang }) {
  return (
    <figure className="max-w-xl" aria-labelledby="gh-label" data-testid="golden-hour">
      <figcaption id="gh-label" className="text-sm font-semibold text-ink-900">
        {t(lang, 'gh.label')}
      </figcaption>
      <div className="mt-2 flex h-2 items-stretch gap-1" aria-hidden>
        <span className="w-2 shrink-0 rounded-full bg-slate-400" />
        <span className="flex-[3] rounded-full bg-brand-600" />
        <span className="flex-[2] rounded-full bg-slate-200" />
      </div>
      <ol className="mt-2 grid gap-x-4 gap-y-1 text-sm leading-snug sm:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)_minmax(0,1.6fr)]">
        <li className="text-slate-600">{t(lang, 'gh.0')}</li>
        <li className="font-semibold text-ink-900">{t(lang, 'gh.1')}</li>
        <li className="text-slate-600">{t(lang, 'gh.2')}</li>
      </ol>
    </figure>
  );
}

interface HeroProps {
  lang: Lang;
  /** text-size multiplier: the hero stays at 1x so the mic stays on the first screen */
  scale: number;
  /** the voice / typing card */
  tool: ReactNode;
  /** Try a sample, Call 1930, and the link to the rest of the site */
  actions: ReactNode;
}

/**
 * The first screen does one thing: listen. Phones: headline, then the voice card.
 * Desktop: headline left, voice card right. Everything else lives on /how-it-works.
 */
export function Hero({ lang, scale, tool, actions }: HeroProps) {
  return (
    <section
      aria-labelledby="hero-title"
      className="hero-wash border-b border-brand-100"
      style={scale !== 1 ? { zoom: 1 / scale } : undefined}
      data-testid="hero"
    >
      {/* minmax(0, …) lets long Tamil / Malayalam words and the chip row shrink instead of widening the page */}
      <div className="mx-auto grid w-full max-w-[1280px] grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-4 px-4 pb-8 pt-4 sm:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,448px)] lg:px-8 lg:py-16">
        <div className="min-w-0">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-700 shadow-card ring-1 ring-brand-100">
            <span className="h-2 w-2 rounded-full bg-ok-400" aria-hidden />
            {t(lang, 'home.badge')}
          </p>
          <h1
            id="hero-title"
            className="text-balance font-display text-xl font-bold leading-tight tracking-[-0.015em] text-ink-900 [overflow-wrap:anywhere] min-[400px]:text-2xl sm:text-3xl lg:text-4xl"
          >
            {t(lang, 'hero.title')}
          </h1>
          <p className="mt-4 hidden max-w-[54ch] text-pretty text-base leading-relaxed text-slate-700 sm:block">{t(lang, 'hero.body')}</p>
        </div>
        <div className="min-w-0">
          {tool}
          <div className="mt-2">{actions}</div>
        </div>
      </div>
    </section>
  );
}
