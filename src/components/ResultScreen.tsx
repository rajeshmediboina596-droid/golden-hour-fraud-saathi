import { forwardRef, useMemo } from 'react';
import type { FlowState } from '../lib/flow';
import { generateBankLetter } from '../lib/generate/bankLetter';
import { generateComplaint } from '../lib/generate/complaint';
import { generateCallScript } from '../lib/generate/script';
import { t } from '../lib/i18n';
import type { Fields, Lang } from '../lib/types';
import { AckTracker } from './AckTracker';
import { BankLetter } from './BankLetter';
import { CallScript } from './CallScript';
import { ComplaintCard } from './ComplaintCard';
import { CopyButton } from './CopyButton';
import { AlertIcon, BackIcon, CheckIcon, ExternalIcon, PhoneIcon } from './Icons';

interface Props {
  lang: Lang;
  flow: FlowState;
  ack: string;
  onAckChange: (a: string) => void;
  onEdit: (patch: Partial<Fields>) => void;
  onBack: () => void;
  onReset: () => void;
}

export const PORTAL_URL = 'https://cybercrime.gov.in/';

export const ResultScreen = forwardRef<HTMLHeadingElement, Props>(function ResultScreen({ lang, flow, ack, onAckChange, onEdit, onBack, onReset }, headingRef) {
  const complaint = useMemo(() => generateComplaint(flow.fields), [flow.fields]);
  const script = useMemo(() => generateCallScript(flow.fields, lang), [flow.fields, lang]);
  const letter = useMemo(() => generateBankLetter(flow.fields, { ack }), [flow.fields, ack]);

  return (
    <div className="space-y-4" data-testid="result-screen">
      <div className="rounded-2xl bg-navy-900 p-5 text-white shadow-card">
        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-ok-600 motion-safe:animate-pop" aria-hidden>
          <CheckIcon size={24} />
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-white focus:outline-none">
          {t(lang, 'result.title')}
        </h1>
        <p className="mt-1 text-base text-brand-100">{t(lang, 'result.subtitle')}</p>
      </div>

      <p role="note" className="flex items-start gap-2 rounded-2xl border border-warn-500/60 bg-warn-50 p-3 text-[15px] font-semibold text-navy-900" data-testid="official-note">
        <AlertIcon size={20} className="mt-0.5 shrink-0 text-warn-700" />
        {t(lang, 'result.official')}
      </p>

      <ol className="grid gap-3">
        <li className="rounded-2xl border border-danger-600/30 bg-white p-4 shadow-card">
          <p className="text-sm font-bold uppercase tracking-wide text-danger-700">1 · {t(lang, 'result.step1')}</p>
          <p className="mb-3 mt-1 text-[15px] text-slate-700">{t(lang, 'result.step1Hint')}</p>
          <a
            href="tel:1930"
            data-testid="call-1930"
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-danger-600 px-4 text-lg font-bold text-white hover:bg-danger-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/30"
          >
            <PhoneIcon size={22} /> {t(lang, 'btn.call1930')}
          </a>
        </li>
        <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="text-sm font-bold uppercase tracking-wide text-brand-700">2 · {t(lang, 'result.step2')}</p>
          <p className="mb-3 mt-1 text-[15px] text-slate-700">{t(lang, 'result.step2Hint')}</p>
          <div className="flex flex-wrap gap-2">
            <a
              href={PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-portal"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-brand-600 px-4 text-[15px] font-semibold text-brand-700 hover:bg-brand-50"
            >
              {t(lang, 'btn.openPortal')} <ExternalIcon size={16} />
            </a>
            <CopyButton lang={lang} text={complaint.text} label={t(lang, 'btn.copyComplaint')} />
          </div>
        </li>
      </ol>

      <CallScript lang={lang} lines={script} />
      <ComplaintCard lang={lang} fields={flow.fields} complaint={complaint} onEdit={onEdit} />
      <BankLetter lang={lang} letter={letter} />
      <AckTracker lang={lang} onAckChange={onAckChange} />

      <div className="flex flex-wrap justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-[15px] font-semibold text-brand-700 hover:bg-brand-50"
        >
          <BackIcon size={18} /> {t(lang, 'btn.back')}
        </button>
        <button
          type="button"
          onClick={onReset}
          data-testid="start-over"
          className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-[15px] font-semibold text-navy-900 hover:bg-slate-50"
        >
          {t(lang, 'btn.startOver')}
        </button>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 -mb-4">
        <div className="flex gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur" data-testid="sticky-bar">
          <a
            href="tel:1930"
            className="flex min-h-[52px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-danger-600 px-2 text-[15px] font-bold text-white hover:bg-danger-700"
          >
            <PhoneIcon size={20} /> {t(lang, 'btn.call1930')}
          </a>
          <CopyButton lang={lang} text={complaint.text} label={t(lang, 'btn.copyComplaint')} variant="primary" className="min-h-[52px] flex-1 whitespace-nowrap !px-2" testId="sticky-copy" />
        </div>
      </div>
    </div>
  );
});
