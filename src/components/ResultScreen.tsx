import { forwardRef, useEffect, useMemo, useState } from 'react';
import type { FlowState } from '../lib/flow';
import { generateBankLetter } from '../lib/generate/bankLetter';
import { generateComplaint } from '../lib/generate/complaint';
import { generateCallScript } from '../lib/generate/script';
import { groupDigits } from '../lib/generate/format';
import { bankShort, formatINR } from '../lib/extract';
import { shareText } from '../lib/coach';
import { t, type StrKey } from '../lib/i18n';
import { translateText } from '../lib/translate';
import { LANG_EN, type Fields, type Lang } from '../lib/types';
import { AckTracker } from './AckTracker';
import { CallCompanion } from './CallCompanion';
import { SendKit } from './SendKit';
import { BankLetter } from './BankLetter';
import { CallScript } from './CallScript';
import { ComplaintCard } from './ComplaintCard';
import { CopyButton } from './CopyButton';
import { GoldenTimer } from './GoldenTimer';
import { AlertIcon, BackIcon, CheckIcon, ExternalIcon, MicIcon, PhoneIcon } from './Icons';
import { ShareButton } from './ShareButton';

interface Props {
  lang: Lang;
  flow: FlowState;
  ack: string;
  onAckChange: (a: string) => void;
  onEdit: (patch: Partial<Fields>) => void;
  onBack: () => void;
  onReset: () => void;
  /** text-size multiplier applied around the app */
  scale?: number;
  /** Sarvam translation available and allowed (AI assist on) */
  translate?: boolean;
}


/** The person's first free-form account (already masked when it was stored). */
export function firstStory(flow: FlowState): string | undefined {
  const m = flow.messages.find((x) => x.role === 'user' && (x.text?.trim().length ?? 0) >= 15);
  return m?.text?.trim();
}

/**
 * With Sarvam on, the victim's own words are machine-translated to English and added to the
 * complaint (the portal form is English). Without a key this returns nothing and the
 * rule-based description stands alone.
 */
function useOwnWords(flow: FlowState, lang: Lang, on: boolean): { text?: string; from?: string } {
  const story = on && lang !== 'en' ? firstStory(flow) : undefined;
  const [res, setRes] = useState<{ for: string; text?: string }>();
  useEffect(() => {
    if (!story) return;
    let alive = true;
    void translateText(story, 'en', { source: 'auto' }).then((out) => alive && setRes({ for: story, text: out }));
    return () => {
      alive = false;
    };
  }, [story]);
  if (!story || res?.for !== story || !res.text) return {};
  // nothing changed: the story was already English
  if (res.text.toLowerCase() === story.toLowerCase()) return {};
  return { text: res.text, from: LANG_EN[lang] };
}

export const PORTAL_URL = 'https://cybercrime.gov.in/';

export const ResultScreen = forwardRef<HTMLHeadingElement, Props>(function ResultScreen({ lang, flow, ack, onAckChange, onEdit, onBack, onReset, scale, translate = false }, headingRef) {
  const own = useOwnWords(flow, lang, translate);
  const [companion, setCompanion] = useState(false);
  const complaint = useMemo(() => generateComplaint(flow.fields, new Date(), { ownWords: own.text, ownWordsFrom: own.from }), [flow.fields, own.text, own.from]);
  const script = useMemo(() => generateCallScript(flow.fields, lang), [flow.fields, lang]);
  const letter = useMemo(() => generateBankLetter(flow.fields, { ack }), [flow.fields, ack]);
  const share = useMemo(() => shareText({ intro: t(lang, 'share.intro'), script, complaint: complaint.text }), [lang, script, complaint.text]);

  const glance = (
    [
      [t(lang, 'fields.amount'), flow.fields.amount ? formatINR(flow.fields.amount) : undefined],
      [t(lang, 'fields.bank'), flow.fields.bank ? bankShort(flow.fields.bank) : undefined],
      ['UTR', flow.fields.utr && (/^\d{12}$/.test(flow.fields.utr) ? groupDigits(flow.fields.utr) : flow.fields.utr)],
    ] as Array<[string, string | undefined]>
  ).filter((g): g is [string, string] => Boolean(g[1]));

  const nav: Array<[string, StrKey]> = [
    ['sec-script', 'nav.script'],
    ['sec-complaint', 'nav.complaint'],
    ['sec-letter', 'nav.letter'],
    ['sec-after', 'nav.after'],
  ];

  return (
    <div className="space-y-4" data-testid="result-screen">
      {/* 1. done: what is ready, how long ago the money went, the key numbers */}
      <div className="ink-glow rounded-2xl p-4 text-white shadow-lift sm:p-6">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-300">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ok-600 text-white" aria-hidden>
            <CheckIcon size={16} />
          </span>
          {t(lang, 'steps.report')}
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-2xl font-semibold leading-tight text-white focus:outline-none">
          {t(lang, 'result.title')}
        </h1>
        <p className="mt-1 text-sm text-slate-300">{t(lang, 'result.subtitle')}</p>
        <GoldenTimer lang={lang} time={flow.fields.time} />
        {glance.length > 0 && (
          <dl className="mt-4 grid grid-cols-2 gap-2" aria-label={t(lang, 'result.glance')} data-testid="glance">
            {glance.map(([label, value]) => (
              <div key={label} className={`min-w-0 rounded-xl bg-white/10 px-3 py-2 ${label === 'UTR' ? 'col-span-2' : ''}`}>
                <dt className="truncate text-xs text-slate-300">{label}</dt>
                <dd className="nums break-all text-base font-semibold text-white" title={value}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <p role="note" className="flex items-start gap-2 px-1 text-sm leading-snug text-slate-700" data-testid="official-note">
        <AlertIcon size={18} className="mt-0.5 shrink-0 text-slate-600" />
        {t(lang, 'result.official')}
      </p>

      {/* 2. the one action that matters most: call 1930 */}
      <section className="min-w-0 rounded-2xl border border-danger-600/30 bg-white p-4 shadow-card" aria-labelledby="step1-title">
        <h2 id="step1-title" className="flex items-center gap-2 text-sm font-semibold text-danger-700">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-danger-600 text-xs text-white">1</span>
          {t(lang, 'result.step1')}
        </h2>
        <p className="mb-4 mt-1 text-sm text-slate-700">{t(lang, 'result.step1Hint')}</p>
        <a
          href="tel:1930"
          data-testid="call-1930"
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-danger-600 px-4 text-lg font-bold text-white transition-colors hover:bg-danger-700 active:bg-danger-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/30"
        >
          <PhoneIcon size={22} /> {t(lang, 'btn.call1930')}
        </a>
        {/* Saathi listens to the officer on speaker and shows each answer as it is asked */}
        <button
          type="button"
          onClick={() => setCompanion(true)}
          data-testid="open-companion"
          className="mt-2 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-center text-sm font-semibold leading-tight text-ink-900 transition-colors hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
        >
          <MicIcon size={20} className="shrink-0" /> <span className="min-w-0 [overflow-wrap:anywhere]">{t(lang, 'companion.open')}</span>
        </button>
        <p className="mt-2 text-sm text-slate-700">{t(lang, 'companion.openHint')}</p>
      </section>

      <nav aria-label={t(lang, 'result.jump')} className="-mx-4">
        <p className="px-4 pb-2 text-sm font-semibold text-slate-700">{t(lang, 'result.jump')}</p>
        <div className="scroll-x flex gap-2 overflow-x-auto px-4 pb-1">
          {nav.map(([id, key]) => (
            <a
              key={id}
              href={`#${id}`}
              className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-ink-900 transition-colors hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
            >
              {t(lang, key)}
            </a>
          ))}
        </div>
      </nav>

      {/* 3. what to say when they answer */}
      <div id="sec-script" className="scroll-mt-24">
        <CallScript lang={lang} lines={script} />
      </div>
      {/* 4. the complaint, then where to file it */}
      <div id="sec-complaint" className="scroll-mt-24 space-y-4">
        <ComplaintCard lang={lang} fields={flow.fields} complaint={complaint} onEdit={onEdit} translate={translate} />
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-card" aria-labelledby="step2-title">
          <h2 id="step2-title" className="flex items-center gap-2 text-sm font-semibold text-brand-700">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-xs text-white">2</span>
            {t(lang, 'result.step2')}
          </h2>
          <p className="mb-4 mt-1 text-sm text-slate-700">{t(lang, 'result.step2Hint')}</p>
          <div className="flex flex-wrap gap-2">
            <a
              href={PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="open-portal"
              className="inline-flex min-h-[44px] min-w-0 max-w-full items-center gap-2 rounded-xl border border-brand-600 px-4 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 active:bg-brand-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 [overflow-wrap:anywhere]"
            >
              {t(lang, 'btn.openPortal')} <ExternalIcon size={16} />
            </a>
            <CopyButton lang={lang} text={complaint.text} label={t(lang, 'btn.copyComplaint')} />
            <ShareButton lang={lang} text={share} />
          </div>
        </section>
      </div>
      {/* 5. the bank letter */}
      <div id="sec-letter" className="scroll-mt-24">
        <BankLetter lang={lang} letter={letter} translate={translate} />
      </div>
      {/* 6. after the call: the acknowledgement number */}
      <div id="sec-after" className="scroll-mt-24">
        <AckTracker lang={lang} onAckChange={onAckChange} />
      </div>
      {/* extra: every portal field in order, the letter by email, the package for family */}
      <div id="sec-send" className="scroll-mt-24">
        <SendKit lang={lang} fields={flow.fields} description={complaint.description} letter={letter} share={share} portalUrl={PORTAL_URL} />
      </div>

      <div className="flex flex-wrap justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50"
        >
          <BackIcon size={18} /> {t(lang, 'btn.back')}
        </button>
        <button
          type="button"
          onClick={onReset}
          data-testid="start-over"
          className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-ink-900 hover:bg-slate-50"
        >
          {t(lang, 'btn.startOver')}
        </button>
      </div>

      {companion && <CallCompanion lang={lang} fields={flow.fields} onClose={() => setCompanion(false)} />}

      <div className="sticky bottom-0 z-20 -mx-4 -mb-4 md:bottom-4 md:mx-0 md:mb-0">
        {/* short labels + min-w-0 so long Telugu / Kannada words (and 1.5x text) never push the bar off-screen */}
        <div
          className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:rounded-3xl md:border md:pb-3 md:shadow-card"
          data-testid="sticky-bar"
          // the two big buttons stay at 1x when the text-size control is raised, so they never cover a fifth of the screen
          style={scale && scale !== 1 ? { zoom: 1 / scale } : undefined}
        >
          <a
            href="tel:1930"
            data-testid="sticky-call"
            className="flex min-h-[52px] min-w-0 items-center justify-center gap-1.5 rounded-xl bg-danger-600 px-2 text-center text-sm font-bold leading-tight text-white hover:bg-danger-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/30"
          >
            <PhoneIcon size={20} className="shrink-0" /> <span className="min-w-0 [overflow-wrap:anywhere]">{t(lang, 'btn.call1930')}</span>
          </a>
          <CopyButton lang={lang} text={complaint.text} label={t(lang, 'btn.copyComplaint')} variant="primary" className="min-h-[52px] min-w-0 !px-2 leading-tight" testId="sticky-copy" />
        </div>
      </div>
    </div>
  );
});
