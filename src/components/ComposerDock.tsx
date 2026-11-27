import { useEffect, useRef, useState, type FormEvent } from 'react';
import { bankShort, CHIP_BANKS } from '../lib/extract';
import { fmtClock } from '../lib/extract/time';
import type { FlowState } from '../lib/flow';
import { fraudLabel, t, type StrKey } from '../lib/i18n';
import type { MicError } from '../lib/speech';
import { FRAUD_TYPES, type AskField, type Fields, type Lang } from '../lib/types';
import { AlertIcon, KeyboardIcon, SendIcon } from './Icons';
import { MicButton, type MicState } from './MicButton';

interface Props {
  lang: Lang;
  flow: FlowState;
  micState: MicState;
  micSupported: boolean;
  micError?: MicError;
  partial: string;
  typingOpen: boolean;
  setTypingOpen: (v: boolean) => void;
  demo: boolean;
  onMic: () => void;
  onSubmit: (text: string) => void;
  onChip: (field: AskField, value: Partial<Fields>, label: string) => void;
  onSkip: (label: string) => void;
  onPrepare: () => void;
  size?: 'lg' | 'md';
}

export function micErrorKey(e: MicError | undefined): StrKey | undefined {
  if (!e) return undefined;
  return ({ 'not-allowed': 'mic.blocked', unsupported: 'mic.unsupported', 'no-speech': 'mic.noSpeech', network: 'mic.network', other: 'mic.blocked', aborted: undefined } as const)[e];
}

function Chip({ children, onClick, testId }: { children: React.ReactNode; onClick: () => void; testId?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="min-h-[44px] rounded-full border border-slate-300 bg-white px-4 text-[15px] font-semibold text-navy-900 transition hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
    >
      {children}
    </button>
  );
}

export function ComposerDock(props: Props) {
  const { lang, flow, micState, micSupported, micError, partial, typingOpen, setTypingOpen, demo, size = 'md' } = props;
  const [text, setText] = useState('');
  const [sms, setSms] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const showTyping = typingOpen || !micSupported || micError === 'not-allowed' || micError === 'unsupported';
  const asking = flow.phase === 'asking' || flow.phase === 'sms_optional' || flow.phase === 'listening' || flow.phase === 'extracting' ? flow.asking : undefined;
  const errKey = micErrorKey(micError) ?? (!micSupported ? 'mic.unsupported' : undefined);
  const busy = micState === 'processing' || demo;

  useEffect(() => {
    if (typingOpen) inputRef.current?.focus();
  }, [typingOpen]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    props.onSubmit(text);
    setText('');
  };

  const timeChip = (key: StrKey, value: Fields['time']) => (
    <Chip key={key} testId={`chip-${key}`} onClick={() => props.onChip('time', { time: value }, t(lang, key))}>
      {t(lang, key)}
    </Chip>
  );

  const now = new Date();
  const skippable = asking === 'fraudsterId' || asking === 'utr' || asking === 'fraudType';

  return (
    <div className="space-y-3" data-testid="composer">
      {asking === 'bank' && !busy && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t(lang, 'fields.bank')}>
          {CHIP_BANKS.map((b) => (
            <Chip key={b} testId={`chip-bank-${b}`} onClick={() => props.onChip('bank', { bank: b }, bankShort(b))}>
              {bankShort(b)}
            </Chip>
          ))}
          <Chip onClick={() => setTypingOpen(true)}>{t(lang, 'chip.otherBank')}</Chip>
        </div>
      )}
      {asking === 'time' && !busy && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t(lang, 'fields.time')}>
          {timeChip('chip.justNow', { label: `Just now (around ${fmtClock(now)})`, iso: now.toISOString() })}
          {timeChip('chip.hourAgo', { label: 'Within the last hour' })}
          {timeChip('chip.today', { label: 'Earlier today' })}
          {timeChip('chip.yesterday', { label: 'Yesterday' })}
        </div>
      )}
      {asking === 'fraudType' && !busy && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={t(lang, 'fields.fraudType')}>
          {FRAUD_TYPES.map((f) => (
            <Chip key={f} testId={`chip-ft-${f}`} onClick={() => props.onChip('fraudType', { fraudType: f, fraudTags: [f] }, fraudLabel(lang, f))}>
              {fraudLabel(lang, f)}
            </Chip>
          ))}
        </div>
      )}
      {asking === 'utr' && (
        <form
          className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!sms.trim() || busy) return;
            props.onSubmit(sms);
            setSms('');
          }}
        >
          <label htmlFor="sms-input" className="mb-1 block text-sm font-bold text-navy-900">
            {t(lang, 'sms.title')}
          </label>
          <textarea
            id="sms-input"
            data-testid="sms-input"
            value={sms}
            onChange={(e) => setSms(e.target.value)}
            placeholder={t(lang, 'sms.placeholder')}
            rows={3}
            className="w-full resize-none rounded-xl border border-slate-300 bg-white p-3 text-base text-navy-900 placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-700">{t(lang, 'sms.privacy')}</span>
            <button
              type="submit"
              disabled={!sms.trim() || busy}
              data-testid="sms-submit"
              className="min-h-[44px] rounded-xl bg-brand-600 px-4 text-[15px] font-semibold text-white disabled:opacity-50"
            >
              {t(lang, 'btn.findUtr')}
            </button>
          </div>
        </form>
      )}
      {skippable && !busy && (
        <div className="flex justify-center">
          <button
            type="button"
            data-testid="skip-button"
            onClick={() => props.onSkip(t(lang, 'btn.skip'))}
            className="min-h-[44px] rounded-full border border-warn-500 bg-warn-50 px-5 text-[15px] font-semibold text-navy-900 hover:bg-warn-500/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-warn-500/30"
          >
            {t(lang, 'btn.skip')}
          </button>
        </div>
      )}
      {flow.phase === 'review' && (
        <button
          type="button"
          onClick={props.onPrepare}
          data-testid="prepare-button"
          className="w-full min-h-[52px] rounded-2xl bg-ok-600 px-4 text-lg font-bold text-white shadow-card hover:bg-ok-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ok-600/30"
        >
          {t(lang, 'btn.prepare')}
        </button>
      )}

      {partial && micState === 'listening' && (
        <p className="rounded-xl bg-white px-3 py-2 text-base italic text-slate-700" aria-live="polite" data-testid="partial">
          <span className="font-semibold not-italic">{t(lang, 'mic.heard')}: </span>
          {partial}
        </p>
      )}
      {errKey && (
        <p role="alert" data-testid="mic-error" className="flex items-start gap-2 rounded-xl border border-warn-500/50 bg-warn-50 px-3 py-2 text-[15px] text-navy-900">
          <AlertIcon size={18} className="mt-0.5 shrink-0 text-warn-700" />
          {t(lang, errKey)}
        </p>
      )}

      <div className={size === 'lg' ? 'flex flex-col items-center gap-2' : 'flex items-center justify-between gap-2'}>
        {micSupported && micError !== 'not-allowed' && (
          <MicButton
            state={micState}
            onClick={props.onMic}
            size={size}
            disabled={demo}
            label={micState === 'listening' ? t(lang, 'mic.stop') : t(lang, 'mic.start')}
            caption={micState === 'listening' ? t(lang, 'mic.listening') : micState === 'processing' ? t(lang, 'mic.processing') : t(lang, 'mic.tap')}
          />
        )}
        {micSupported && micError !== 'not-allowed' && (
          <button
            type="button"
            onClick={() => setTypingOpen(!typingOpen)}
            data-testid="type-toggle"
            aria-expanded={showTyping}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <KeyboardIcon size={18} />
            {typingOpen ? t(lang, 'home.hideTyping') : t(lang, 'home.typeInstead')}
          </button>
        )}
      </div>

      {showTyping && (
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
            className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-navy-900 placeholder:text-slate-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <button
            type="submit"
            data-testid="text-send"
            disabled={!text.trim() || busy}
            aria-label={t(lang, 'input.send')}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
          >
            <SendIcon size={20} />
          </button>
        </form>
      )}
    </div>
  );
}
