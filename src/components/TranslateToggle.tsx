import { useEffect, useState } from 'react';
import { LANG_NAMES, t } from '../lib/i18n';
import { translateText } from '../lib/translate';
import type { Lang } from '../lib/types';
import { ReadAloudButton } from './ReadAloudButton';

/**
 * "Show in my language": translates an English text (complaint description, bank letter) into the
 * person's language with Sarvam, so they can check what they are about to file or hand over.
 * Rendered only when Sarvam translation is on; otherwise the English text stands alone.
 */
export function TranslateToggle({ lang, text, testId = 'translate' }: { lang: Lang; text: string; testId?: string }) {
  const [open, setOpen] = useState(false);
  /** last answer: `text` undefined means the translation failed */
  const [res, setRes] = useState<{ for: string; text?: string }>();
  const key = `${lang}|${text}`;

  // (re)translate when opened, or when a field edit / language switch changes the text.
  // translateText caches, so reopening is instant and costs nothing.
  useEffect(() => {
    if (!open || lang === 'en') return;
    let alive = true;
    void translateText(text, lang, { source: 'en' }).then((out) => {
      if (alive) setRes({ for: `${lang}|${text}`, text: out });
    });
    return () => {
      alive = false;
    };
  }, [open, text, lang]);

  const status = res?.for !== key ? 'loading' : res.text ? 'done' : 'failed';

  if (lang === 'en') return null;
  return (
    <div className="mt-3" data-testid={testId}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          if (open && status === 'failed') setRes(undefined); // closing after a failure: try again next time
          setOpen((o) => !o);
        }}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-600 px-4 text-[15px] font-semibold text-brand-700 transition-colors hover:bg-brand-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      >
        <span aria-hidden>अ/A</span>
        {open ? t(lang, 'tr.hide') : t(lang, 'tr.show', { lang: LANG_NAMES[lang] })}
      </button>
      {open && (
        <div className="mt-2 rounded-xl border border-brand-100 bg-brand-50 p-3" aria-live="polite">
          {status === 'loading' && <p className="text-[15px] text-slate-700">{t(lang, 'tr.loading')}</p>}
          {status === 'failed' && (
            <p className="text-[15px] text-warn-700" data-testid={`${testId}-failed`}>
              {t(lang, 'tr.failed')}
            </p>
          )}
          {status === 'done' && res?.text && (
            <>
              <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed text-navy-900" lang={lang} data-testid={`${testId}-text`}>
                {res.text}
              </p>
              <p className="mt-2 text-[13px] text-slate-700">{t(lang, 'tr.note')}</p>
              <div className="mt-2">
                <ReadAloudButton lang={lang} text={res.text} testId={`${testId}-read`} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
