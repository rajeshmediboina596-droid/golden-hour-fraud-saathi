import { useRef, useState } from 'react';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CallCoach } from './CallCoach';
import { CopyButton } from './CopyButton';
import { PhoneIcon } from './Icons';
import { ReadAloudButton } from './ReadAloudButton';

export function CallScript({ lang, lines }: { lang: Lang; lines: string[] }) {
  const text = lines.join('\n');
  const [coach, setCoach] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  return (
    <section aria-labelledby="script-title" className="rounded-2xl border border-brand-100 bg-brand-50 p-4" data-testid="call-script">
      <h2 id="script-title" className="flex items-center gap-2 text-lg font-bold text-ink-900">
        <PhoneIcon size={20} className="text-brand-700" />
        {t(lang, 'result.script')}
      </h2>
      <p className="mb-3 text-[15px] text-slate-700">{t(lang, 'result.scriptHint')}</p>
      <ol className="space-y-2" lang={lang}>
        {lines.map((l, i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-white px-3 py-2 text-base text-ink-900 shadow-sm">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white" aria-hidden>
              {i + 1}
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">{l}</span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          ref={opener}
          type="button"
          onClick={() => setCoach(true)}
          data-testid="open-coach"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-[15px] font-semibold text-white shadow-card transition hover:bg-brand-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
        >
          <PhoneIcon size={18} className="shrink-0" /> {t(lang, 'coach.open')}
        </button>
        <ReadAloudButton lang={lang} text={text} testId="read-script" />
        <CopyButton lang={lang} text={text} testId="copy-script" />
      </div>
      {coach && (
        <CallCoach
          lang={lang}
          lines={lines}
          onClose={() => {
            setCoach(false);
            // back to where the person was
            window.setTimeout(() => opener.current?.focus(), 0);
          }}
        />
      )}
    </section>
  );
}
