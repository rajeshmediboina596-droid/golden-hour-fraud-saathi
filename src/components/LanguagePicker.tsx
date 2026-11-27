import { LANG_NAMES, t } from '../lib/i18n';
import { LANGS, type Lang } from '../lib/types';

interface Props {
  lang: Lang;
  onChange: (l: Lang) => void;
  variant?: 'chips' | 'compact';
}

export function LanguagePicker({ lang, onChange, variant = 'chips' }: Props) {
  if (variant === 'compact') {
    return (
      <label className="relative inline-flex items-center">
        <span className="sr-only">{t(lang, 'lang.label')}</span>
        <select
          value={lang}
          onChange={(e) => onChange(e.target.value as Lang)}
          className="h-11 max-w-[120px] rounded-xl border border-white/25 bg-white/10 pl-2 pr-7 text-[15px] font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          data-testid="lang-select"
        >
          {LANGS.map((l) => (
            <option key={l} value={l} className="text-navy-900">
              {LANG_NAMES[l]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div role="radiogroup" aria-label={t(lang, 'lang.label')} className="flex flex-wrap justify-center gap-2">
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
            className={`min-h-[44px] rounded-full border px-4 text-base font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
              active ? 'border-brand-600 bg-brand-600 text-white shadow' : 'border-slate-300 bg-white text-slate-700 hover:border-brand-600'
            }`}
          >
            {LANG_NAMES[l]}
          </button>
        );
      })}
    </div>
  );
}
