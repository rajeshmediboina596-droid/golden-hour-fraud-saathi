import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { bankShort, CHIP_BANKS } from '../lib/extract';
import { fmtClock } from '../lib/extract/time';
import type { FlowState } from '../lib/flow';
import { fraudLabel, t, type StrKey } from '../lib/i18n';
import type { MicError } from '../lib/speech';
import { FRAUD_TYPES, type AskField, type Fields, type Lang } from '../lib/types';
import { AlertIcon, CheckIcon, KeyboardIcon, SendIcon } from './Icons';
import { Bars, MicButton, type MicState } from './MicButton';
import { ReviewSummary } from './ReviewSummary';

interface Props {
  lang: Lang;
  flow: FlowState;
  micState: MicState;
  micSupported: boolean;
  micError?: MicError;
  partial: string;
  draft: string;
  setDraft: (v: string) => void;
  typingOpen: boolean;
  setTypingOpen: (v: boolean) => void;
  demo: boolean;
  onMic: () => void;
  onSubmit: (text: string) => void;
  onChip: (field: AskField, value: Partial<Fields>, label: string) => void;
  onSkip: (label: string) => void;
  onPrepare: () => void;
  size?: 'lg' | 'md';
  tone?: 'light' | 'dark';
}

export function micErrorKey(e: MicError | undefined): StrKey | undefined {
  if (!e) return undefined;
  return ({ 'not-allowed': 'mic.blocked', unsupported: 'mic.unsupported', 'no-speech': 'mic.noSpeech', network: 'mic.network', other: 'mic.blocked', aborted: undefined } as const)[e];
}

function Chip({ children, onClick, testId, block }: { children: ReactNode; onClick: () => void; testId?: string; block?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className={`min-h-[44px] shrink-0 rounded-xl border border-slate-300 bg-white px-4 text-[16px] font-semibold text-ink-900 shadow-sm transition hover:border-brand-600 hover:bg-brand-50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
        block ? 'w-full text-left' : 'whitespace-nowrap'
      }`}
    >
      {children}
    </button>
  );
}

/** Horizontal, swipeable chip row with a fade hinting there is more to the right. */
function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="relative -mx-4" role="group" aria-label={label}>
      <div className="scroll-x flex snap-x gap-2 overflow-x-auto px-4 pb-1">{children}</div>
      <span className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white" aria-hidden />
    </div>
  );
}

export function ComposerDock(props: Props) {
  const { lang, flow, micState, micSupported, micError, partial, typingOpen, setTypingOpen, demo, size = 'md', tone = 'light' } = props;
  const dark = tone === 'dark';
  // the draft lives in App: the dock remounts when the home screen turns into the chat
  const { draft: text, setDraft: setText } = props;
  const [sms, setSms] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const showTyping = typingOpen || !micSupported || micError === 'not-allowed' || micError === 'unsupported';
  const asking = ['asking', 'sms_optional', 'listening', 'extracting'].includes(flow.phase) ? flow.asking : undefined;
  const errKey = micErrorKey(micError) ?? (!micSupported ? 'mic.unsupported' : undefined);
  const busy = micState === 'processing' || demo;
  // after a denial the mic stays on screen (as "try again"), so someone who then allows access isn't stuck typing
  const micUsable = micSupported;
  const home = size === 'lg';

  useEffect(() => {
    // preventScroll: the box sits right under its toggle (or in the sticky dock), so focusing it must not jump the page past the "Why Saathi?" card on load
    if (typingOpen) inputRef.current?.focus({ preventScroll: true });
  }, [typingOpen]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    props.onSubmit(text);
    setText('');
  };

  const now = new Date();
  const skippable = asking === 'fraudsterId' || asking === 'utr' || asking === 'fraudType';
  const micLabel = micState === 'listening' ? t(lang, 'mic.stop') : micError === 'not-allowed' ? t(lang, 'mic.retry') : t(lang, 'mic.start');
  const micCaption =
    micState === 'listening' ? t(lang, 'mic.listening') : micState === 'processing' ? t(lang, 'mic.processing') : micError === 'not-allowed' ? t(lang, 'mic.retry') : t(lang, 'mic.tap');

  const timeChips: Array<[StrKey, Fields['time']]> = [
    ['chip.justNow', { label: `Just now (around ${fmtClock(now)})`, iso: now.toISOString() }],
    ['chip.hourAgo', { label: 'Within the last hour' }],
    ['chip.today', { label: 'Earlier today' }],
    ['chip.yesterday', { label: 'Yesterday' }],
  ];

  const typingForm = showTyping && asking !== 'utr' && (
    <form onSubmit={submit} className="flex items-center gap-2" data-testid="text-form">
      <label htmlFor="text-input" className="sr-only">
        {t(lang, 'input.label')}
      </label>
      <input
        id="text-input"
        ref={inputRef}
        data-testid="text-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t(lang, 'input.placeholder')}
        autoComplete="off"
        enterKeyHint="send"
        className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-[17px] text-ink-900 placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100"
      />
      <button
        type="submit"
        data-testid="text-send"
        disabled={!text.trim() || busy}
        aria-label={t(lang, 'input.send')}
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:bg-slate-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      >
        <SendIcon size={20} />
      </button>
    </form>
  );

  const typeToggle = micUsable && asking !== 'utr' && (
    <button
      type="button"
      onClick={() => setTypingOpen(!typingOpen)}
      data-testid="type-toggle"
      aria-expanded={showTyping}
      aria-label={typingOpen ? t(lang, 'home.hideTyping') : t(lang, 'home.typeInstead')}
      className={
        home
          ? `inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-[16px] font-semibold focus-visible:outline-none focus-visible:ring-2 ${dark ? 'text-white hover:bg-white/10 focus-visible:ring-white' : 'text-brand-700 hover:bg-brand-50 focus-visible:ring-brand-600'}`
          : `flex h-12 w-12 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 ${
              typingOpen ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 bg-white text-ink-900 hover:border-brand-600'
            }`
      }
    >
      <KeyboardIcon size={20} />
      {home && (typingOpen ? t(lang, 'home.hideTyping') : t(lang, 'home.typeInstead'))}
    </button>
  );

  const errorNote = errKey && (
    <p role="alert" data-testid="mic-error" className="flex items-start gap-2 rounded-xl border border-warn-500/50 bg-warn-50 px-3 py-2 text-[15px] text-ink-900">
      <AlertIcon size={18} className="mt-0.5 shrink-0 text-warn-700" />
      {t(lang, errKey)}
    </p>
  );

  const liveTranscript = partial && micState === 'listening' && (
    <div className="flex items-start gap-2 rounded-2xl border border-danger-600/20 bg-danger-50 px-3 py-2" aria-live="polite" data-testid="partial">
      <Bars />
      <p className="min-w-0 flex-1 text-[16px] text-ink-900">
        <span className="font-semibold text-danger-700">{t(lang, 'mic.heard')}: </span>
        {partial}
      </p>
    </div>
  );

  // ---------- Home: one big mic, centred ----------
  if (home) {
    return (
      <div className="space-y-3" data-testid="composer">
        {liveTranscript}
        {errorNote}
        <div className="flex flex-col items-center gap-1 pt-2">
          {micUsable && <MicButton state={micState} onClick={props.onMic} size="lg" tone={tone} disabled={demo} label={micLabel} caption={micCaption} />}
          {typeToggle}
        </div>
        {typingForm}
      </div>
    );
  }

  // ---------- Chat dock ----------
  return (
    <div className="space-y-3" data-testid="composer">
      {!busy && (asking === 'bank' || asking === 'time' || asking === 'fraudType') && (
        <p className="text-[14px] font-semibold text-slate-700">{t(lang, 'chip.tapOne')}</p>
      )}
      {asking === 'bank' && !busy && (
        <ChipRow label={t(lang, 'fields.bank')}>
          {CHIP_BANKS.map((b) => (
            <Chip key={b} testId={`chip-bank-${b}`} onClick={() => props.onChip('bank', { bank: b }, bankShort(b))}>
              {bankShort(b)}
            </Chip>
          ))}
          <Chip onClick={() => setTypingOpen(true)}>{t(lang, 'chip.otherBank')}</Chip>
        </ChipRow>
      )}
      {asking === 'time' && !busy && (
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t(lang, 'fields.time')}>
          {timeChips.map(([key, value]) => (
            <Chip key={key} block testId={`chip-${key}`} onClick={() => props.onChip('time', { time: value }, t(lang, key))}>
              {t(lang, key)}
            </Chip>
          ))}
        </div>
      )}
      {asking === 'fraudType' && !busy && (
        <ChipRow label={t(lang, 'fields.fraudType')}>
          {FRAUD_TYPES.map((f) => (
            <Chip key={f} testId={`chip-ft-${f}`} onClick={() => props.onChip('fraudType', { fraudType: f, fraudTags: [f] }, fraudLabel(lang, f))}>
              {fraudLabel(lang, f)}
            </Chip>
          ))}
        </ChipRow>
      )}
      {asking === 'utr' && (
        <form
          className="rounded-2xl border border-brand-100 bg-brand-50 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!sms.trim() || busy) return;
            props.onSubmit(sms);
            setSms('');
          }}
        >
          <label htmlFor="sms-input" className="mb-1.5 block text-[15px] font-semibold text-ink-900">
            {t(lang, 'sms.title')}
          </label>
          <textarea
            id="sms-input"
            data-testid="sms-input"
            value={sms}
            onChange={(e) => setSms(e.target.value)}
            placeholder={t(lang, 'sms.placeholder')}
            rows={2}
            className="w-full resize-none rounded-xl border border-slate-300 bg-white p-3 text-[16px] text-ink-900 placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100"
          />
          {/* wraps on small phones with large text, so long words never widen the page */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <span className="min-w-0 flex-1 basis-40 text-[13px] leading-snug text-slate-700 [overflow-wrap:anywhere]">{t(lang, 'sms.privacy')}</span>
            <button
              type="submit"
              disabled={!sms.trim() || busy}
              data-testid="sms-submit"
              className="ml-auto min-h-[44px] max-w-full shrink-0 rounded-xl bg-brand-600 px-4 text-[15px] [overflow-wrap:anywhere] font-semibold text-white transition hover:bg-brand-700 disabled:bg-slate-300"
            >
              {t(lang, 'btn.findUtr')}
            </button>
          </div>
        </form>
      )}
      {flow.phase === 'review' && <ReviewSummary lang={lang} fields={flow.fields} />}
      {flow.phase === 'review' && (
        <button
          type="button"
          onClick={props.onPrepare}
          data-testid="prepare-button"
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-ok-600 px-4 text-[18px] font-semibold text-white shadow-card transition hover:bg-ok-700 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ok-600/30"
        >
          <CheckIcon size={22} />
          {t(lang, 'btn.prepare')}
        </button>
      )}

      {liveTranscript}
      {errorNote}

      {/* control bar: keyboard | mic, the mic caption under it, and skip. On phones skip gets its own row under the
          caption (a long label in Tamil or Malayalam at large text would not fit beside the mic); from sm it sits right of the mic. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1">
        <div className="col-start-1 row-start-1 flex justify-start">{typeToggle}</div>
        <div className="col-start-2 row-start-1 flex flex-col items-center">
          {micUsable && <MicButton state={micState} onClick={props.onMic} size="md" disabled={demo} label={micLabel} caption={micCaption} />}
        </div>
        {micUsable && (
          <p className={`col-span-3 row-start-2 text-center text-[14px] font-semibold ${micState === 'listening' ? 'text-danger-700' : 'text-slate-700'}`} aria-hidden>
            {micCaption}
          </p>
        )}
        {skippable && !busy && (
          <div className="col-span-3 row-start-3 mt-1 flex justify-center sm:col-span-1 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:justify-end">
            <button
              type="button"
              data-testid="skip-button"
              onClick={() => props.onSkip(t(lang, 'btn.skip'))}
              className="min-h-[48px] max-w-full rounded-full border border-warn-500 bg-warn-50 px-5 text-[14px] font-semibold leading-tight text-ink-900 transition [overflow-wrap:anywhere] hover:bg-warn-500/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warn-500/30"
            >
              {t(lang, 'btn.skip')}
            </button>
          </div>
        )}
      </div>
      {typingForm}
    </div>
  );
}
