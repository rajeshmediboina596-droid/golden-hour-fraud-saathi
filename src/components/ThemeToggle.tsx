import { useEffect, useState, type JSX } from 'react';
import { t } from '../lib/i18n';
import * as storage from '../lib/storage';
import type { Lang } from '../lib/types';

function systemDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;
}

/** Apply the theme to <html> (the inline script in index.html does the same before first paint). */
export function applyTheme(theme: storage.Theme): void {
  const dark = theme === 'dark' || (theme === 'system' && systemDark());
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#18191A');
}

const Sun = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </svg>
);
const Auto = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none" />
  </svg>
);

/** Labelled three-way choice: follow the phone, dark, or light. Saved on this device. */
export function ThemeToggle({ lang }: { lang: Lang }) {
  const [theme, setTheme] = useState<storage.Theme>(storage.loadTheme);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const on = () => applyTheme('system');
    mq?.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, [theme]);

  const options: Array<[storage.Theme, () => JSX.Element, 'theme.system' | 'theme.dark' | 'theme.light']> = [
    ['system', Auto, 'theme.system'],
    ['dark', Moon, 'theme.dark'],
    ['light', Sun, 'theme.light'],
  ];
  return (
    <div role="group" aria-label={t(lang, 'theme.label')} className="flex justify-center" data-testid="theme-toggle" data-theme={theme}>
      <div className="inline-flex max-w-full flex-wrap justify-center rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
        {options.map(([value, Icon, key]) => {
          const on = theme === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={on}
              data-testid={`theme-${value}`}
              onClick={() => {
                setTheme(value);
                storage.saveTheme(value);
              }}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
                on ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon />
              {t(lang, key)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
