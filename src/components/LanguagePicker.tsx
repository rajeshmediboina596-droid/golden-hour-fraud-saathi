import { useEffect, useRef, useState } from 'react';
import { LANG_NAMES, t } from '../lib/i18n';
import { isCoreLang, LANGS, type Lang } from '../lib/types';

/**
 * The seven languages after Hindi, Telugu, Kannada and English are machine-translated and not yet
 * reviewed by native speakers: they carry a small "Beta" tag wherever languages are listed.
 */
export const isBetaLang = (l: Lang) => !isCoreLang(l);

export function BetaTag({ lang, className = '' }: { lang: Lang; className?: string }) {
  return (
    <span
      lang={lang}
      className={`ml-1.5 inline-block rounded-md border border-current px-1 align-middle text-[11px] font-semibold uppercase leading-[16px] tracking-wide opacity-80 ${className}`}
    >
      {t(lang, 'lang.beta')}
    </span>
  );
}

interface Props {
  lang: Lang;
  onChange: (l: Lang) => void;
  variant?: 'chips' | 'compact';
  /** 'dark' when placed on the charcoal hero */
  tone?: 'light' | 'dark';
}

/**
 * Eleven languages, each written in its own script.
 * - compact: a native <select> for the header (the phone's own picker, always fits)
 * - chips: one swipeable row on phones, wrapping on wider screens; the current one scrolls into view
 */
export function LanguagePicker({ lang, onChange, variant = 'chips', tone = 'light' }: Props) {
  const dark = tone === 'dark';
  const row = useRef<HTMLDivElement>(null);
  // chips: the current language paints with the first screen, the other ten at the first idle moment
  const [allChips, setAllChips] = useState(variant !== 'chips');
  useEffect(() => {
    if (allChips) return;
    const done = () => setAllChips(true);
    const id = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(done, { timeout: 1200 }) : window.setTimeout(done, 50);
    return () => (typeof window.cancelIdleCallback === 'function' ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, [allChips]);

  useEffect(() => {
    if (variant !== 'chips') return;
    const el = row.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    // keep the page still: only the chip row scrolls sideways
    if (el && row.current && row.current.scrollWidth > row.current.clientWidth) {
      row.current.scrollLeft = el.offsetLeft - row.current.clientWidth / 2 + el.offsetWidth / 2;
    }
  }, [lang, variant, allChips]);

  if (variant === 'compact') {
    return (
      <label className="relative inline-flex items-center">
        <span className="sr-only">{t(lang, 'lang.label')}</span>
        <select
          value={lang}
          onChange={(e) => onChange(e.target.value as Lang)}
          className="lang-name h-11 max-w-[124px] cursor-pointer appearance-none rounded-xl border border-white/20 bg-white/10 pl-3 pr-8 max-[359px]:max-w-[100px] max-[359px]:pl-2 max-[359px]:pr-7 text-[15px] font-semibold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          // a select is sized by measuring every option in its own font: system fonts here, or the page would
          // download a webfont for all 11 scripts just to measure them
          data-testid="lang-select"
        >
          {LANGS.map((l) => (
            <option key={l} value={l} lang={l} className="lang-name text-ink-900">
              {LANG_NAMES[l]}
            </option>
          ))}
        </select>
        <svg className="pointer-events-none absolute right-2.5 h-4 w-4 text-white/80" viewBox="0 0 20 20" fill="none" aria-hidden>
          <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </label>
    );
  }

  return (
    <div
      ref={row}
      role="radiogroup"
      aria-label={t(lang, 'lang.label')}
      className="scroll-x -mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1 md:min-h-[150px] md:flex-wrap md:content-start md:justify-center md:overflow-visible"
    >
      {(allChips ? LANGS : [lang]).map((l) => {
        const active = l === lang;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={active}
            lang={l}
            onClick={() => onChange(l)}
            data-testid={`lang-${l}`}
            className={`lang-name min-h-[44px] shrink-0 snap-start rounded-full border px-4 text-[16px] font-semibold transition focus-visible:outline-none focus-visible:ring-4 ${
              active
                ? dark
                  ? 'border-white bg-white text-ink-900 focus-visible:ring-white/40'
                  : 'border-ink-900 bg-ink-900 text-white focus-visible:ring-brand-100'
                : dark
                  ? 'border-white/20 text-white/90 hover:border-white/50 hover:text-white focus-visible:ring-white/40'
                  : 'border-slate-300 bg-white text-ink-900 hover:border-brand-600 focus-visible:ring-brand-100'
            }`}
          >
            {LANG_NAMES[l]}
            {isBetaLang(l) && <BetaTag lang={lang} />}
          </button>
        );
      })}
    </div>
  );
}
