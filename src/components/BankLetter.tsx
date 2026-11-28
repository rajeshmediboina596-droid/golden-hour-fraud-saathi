import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CopyButton } from './CopyButton';
import { DocIcon } from './Icons';
import { TranslateToggle } from './TranslateToggle';

export function BankLetter({ lang, letter, translate = false }: { lang: Lang; letter: string; translate?: boolean }) {
  return (
    <section aria-labelledby="letter-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card" data-testid="bank-letter">
      <h2 id="letter-title" className="flex items-center gap-2 text-lg font-bold text-navy-900">
        <DocIcon size={20} className="text-brand-700" />
        {t(lang, 'result.letter')}
      </h2>
      <p className="mb-3 text-[15px] text-slate-700">{t(lang, 'result.letterHint')}</p>
      <details className="rounded-xl bg-slate-50 p-3">
        <summary className="min-h-[44px] cursor-pointer py-2.5 text-[15px] font-semibold text-navy-900">{t(lang, 'result.letter')} (English)</summary>
        <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words font-sans text-[15px] leading-relaxed text-slate-700" data-testid="letter-text">
          {letter}
        </pre>
      </details>
      <div className="mt-3">
        <CopyButton lang={lang} text={letter} testId="copy-letter" />
      </div>
      {translate && <TranslateToggle lang={lang} text={letter} testId="translate-letter" />}
    </section>
  );
}
