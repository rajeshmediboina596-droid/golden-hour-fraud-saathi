import { LANG_NAMES, t } from '../lib/i18n';
import { LANGS, type Lang } from '../lib/types';

interface Props {
  lang: Lang;
  onChange: (l: Lang) => void;
  variant?: 'segmented' | 'compact';
  /** 'dark' when placed on the charcoal hero */
  tone?: 'light' | 'dark';
}

export function LanguagePicker({ lang, onChange, variant = 'segmented', tone = 'light' }: Props) {
  const dark = tone === 'dark';
  if (variant === 'compact') {
    return (
      <label className="relative inline-flex items-center">
        <span className="sr-only">{t(lang, 'lang.label')}</span>
        <select
          value={lang}
          onChange={(e) => onChange(e.target.value as Lang)}
          className="h-11 max-w-[118px] cursor-pointer appearance-none rounded-xl border border-white/20 bg-white/10 pl-3 pr-8 text-[15px] font-semibold text-white transition hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          data-testid="lang-select"
        >
          {LANGS.map((l) => (
            <option key={l} value={l} className="text-ink-900">
              {LANG_NAMES[l]}
            </option>
          ))}
        </select>
        <svg className="pointer-events-none absolute right-2.5 h-4 w-4 text-white/80" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
          <path d="M5.5 7.5 10 12l4.5-4.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </label>
    );
  }
  // One row, four equal segments: the current language is unmistakable and every option is a big target.
  return (
    <div
      role="radiogroup"
      aria-label={t(lang, 'lang.label')}
      className={`grid grid-cols-4 gap-1 rounded-2xl border p-1 ${dark ? 'border-white/15 bg-white/10' : 'border-slate-200 bg-white shadow-sm'}`}
    >
      {LANGS.map((l) => {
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
            className={`min-h-[44px] rounded-xl px-1 text-[16px] font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
              active
                ? dark
                  ? 'bg-white text-ink-900 shadow'
                  : 'bg-ink-900 text-white shadow'
                : dark
                  ? 'text-white/90 hover:bg-white/10 hover:text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-ink-900'
            }`}
          >
            {LANG_NAMES[l]}
          </button>
        );
      })}
    </div>
  );
}
