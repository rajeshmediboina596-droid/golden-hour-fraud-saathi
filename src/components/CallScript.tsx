import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CopyButton } from './CopyButton';
import { PhoneIcon } from './Icons';
import { ReadAloudButton } from './ReadAloudButton';

export function CallScript({ lang, lines }: { lang: Lang; lines: string[] }) {
  const text = lines.join('\n');
  return (
    <section aria-labelledby="script-title" className="rounded-2xl border border-brand-100 bg-brand-50 p-4" data-testid="call-script">
      <h2 id="script-title" className="flex items-center gap-2 text-lg font-bold text-navy-900">
        <PhoneIcon size={20} className="text-brand-700" />
        {t(lang, 'result.script')}
      </h2>
      <p className="mb-3 text-[15px] text-slate-700">{t(lang, 'result.scriptHint')}</p>
      <ol className="space-y-2" lang={lang}>
        {lines.map((l, i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-white px-3 py-2 text-base text-navy-900 shadow-sm">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white" aria-hidden>
              {i + 1}
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">{l}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <ReadAloudButton lang={lang} text={text} testId="read-script" />
        <CopyButton lang={lang} text={text} testId="copy-script" />
      </div>
    </section>
  );
}
