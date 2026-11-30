import type { ReactNode } from 'react';
import { t } from '../../lib/i18n';
import type { Lang } from '../../lib/types';

/**
 * The golden hour as a strip of time: the moment of fraud, the first hour (when 1930 can most
 * often still freeze the money) and everything after. The one piece of motion on the page:
 * the first-hour segment fills once on load (not with reduced motion).
 */
export function GoldenBand({ lang }: { lang: Lang }) {
  return (
    <figure className="max-w-xl" aria-labelledby="gh-label" data-testid="golden-hour">
      <figcaption id="gh-label" className="flex items-center gap-2 text-[15px] font-semibold text-amber-200">
        <span className="relative flex h-2.5 w-2.5" aria-hidden>
          <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-70 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400" />
        </span>
        {t(lang, 'gh.label')}
      </figcaption>
      <div className="mt-3 flex h-3 items-stretch gap-1" aria-hidden>
        <span className="w-3 shrink-0 rounded-full bg-danger-500" />
        <span className="relative flex-[3] overflow-hidden rounded-full bg-white/10">
          <span className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-amber-300 to-amber-500 motion-safe:animate-fill" />
        </span>
        <span className="flex-[2] rounded-full bg-white/10" />
      </div>
      <ol className="mt-3 grid gap-x-4 gap-y-1.5 text-[15px] leading-snug sm:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)_minmax(0,1.6fr)]">
        <li className="text-stone-300">{t(lang, 'gh.0')}</li>
        <li className="font-semibold text-amber-100">{t(lang, 'gh.1')}</li>
        <li className="text-stone-400">{t(lang, 'gh.2')}</li>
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
  /** Try a sample + Call 1930 */
  actions: ReactNode;
}

/**
 * Phones: headline, then the voice card, then the golden-hour band.
 * Desktop: headline and band on the left, the voice card on the right.
 */
export function Hero({ lang, scale, tool, actions }: HeroProps) {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-ink-900 text-white"
      style={scale !== 1 ? { zoom: 1 / scale } : undefined}
      data-testid="hero"
    >
      {/* late-afternoon light: one warm glow behind the card, one low on the left (gradients, cheap on slow phones) */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_85%_10%,rgba(232,150,80,0.28),transparent_70%),radial-gradient(50%_40%_at_0%_100%,rgba(135,72,45,0.30),transparent_70%)]"
        aria-hidden
      />
      {/* minmax(0, …) lets long Tamil / Malayalam words and the chip row shrink instead of widening the page */}
      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-x-16 gap-y-6 px-4 pb-10 pt-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:px-8 lg:pb-20 lg:pt-16">
        {/* phones: the two left-column parts join the grid (headline, voice card, band); desktop: one centred column */}
        <div className="contents lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:gap-10">
          <div className="order-1 min-w-0">
            <h1
              id="hero-title"
              className="text-balance font-display text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] text-white [overflow-wrap:anywhere] min-[400px]:text-[34px] sm:text-[44px] lg:text-[52px]"
            >
              {t(lang, 'hero.title')}
            </h1>
            <p className="mt-3 max-w-[54ch] text-pretty text-[17px] leading-relaxed text-stone-300 lg:mt-5 lg:text-[19px]">{t(lang, 'hero.body')}</p>
          </div>
          <div className="order-3 min-w-0">
            <GoldenBand lang={lang} />
          </div>
        </div>
        <div className="order-2 min-w-0 lg:col-start-2 lg:row-start-1">
          {tool}
          <div className="mt-3">{actions}</div>
        </div>
      </div>
    </section>
  );
}
