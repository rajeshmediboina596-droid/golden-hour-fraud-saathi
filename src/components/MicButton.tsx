import { MicIcon, StopIcon } from './Icons';

export type MicState = 'idle' | 'listening' | 'processing' | 'error';

interface Props {
  state: MicState;
  onClick: () => void;
  label: string;
  /** status text; on the large button it sits below, on the compact one it is announced only */
  caption: string;
  size?: 'lg' | 'md';
  disabled?: boolean;
  tone?: 'light' | 'dark';
}

/** The primary control everywhere: blue circle that breathes when idle, turns red with live bars while listening. */
export function MicButton({ state, onClick, label, caption, size = 'lg', disabled, tone = 'light' }: Props) {
  const dark = tone === 'dark';
  const lg = size === 'lg';
  const dim = lg ? 'h-[120px] w-[120px]' : 'h-[72px] w-[72px]';
  const icon = lg ? 46 : 30;
  const listening = state === 'listening';
  const processing = state === 'processing';
  const idle = state === 'idle' && !disabled;

  return (
    <div className={`flex flex-col items-center ${lg ? 'gap-6' : 'gap-3'}`}>
      <div className="relative flex items-center justify-center">
        {/* idle: a soft halo that invites a tap */}
        {idle && (
          <span
            className={`pointer-events-none absolute rounded-full motion-safe:animate-breathe ${dark ? 'bg-white/15' : 'bg-brand-100'} ${lg ? '-inset-4' : '-inset-2'}`}
            aria-hidden
          />
        )}
        {listening && (
          <>
            <span className="pointer-events-none absolute inset-0 rounded-full bg-danger-600/30 motion-safe:animate-pulsering" aria-hidden />
            <span className="pointer-events-none absolute inset-0 rounded-full bg-danger-600/20 motion-safe:animate-pulsering [animation-delay:0.8s]" aria-hidden />
          </>
        )}
        <button
          type="button"
          onClick={onClick}
          disabled={disabled || processing}
          aria-label={label}
          aria-pressed={listening}
          data-testid="mic-button"
          data-state={state}
          className={`relative ${dim} rounded-full text-white shadow-lift ring-4 ring-white transition duration-200 focus-visible:outline-none focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60 ${
            listening
              ? 'scale-105 bg-gradient-to-br from-danger-600 to-danger-700'
              : state === 'error'
                ? 'bg-gradient-to-br from-slate-500 to-slate-700'
                : dark
                  ? 'bg-gradient-to-br from-brand-400 via-brand-500 to-brand-600 hover:scale-[1.03] active:scale-95'
                  : 'bg-gradient-to-br from-brand-500 to-brand-700 hover:scale-[1.03] active:scale-95'
          }`}
        >
          <span className="flex h-full w-full items-center justify-center">
            {processing ? (
              <span className={`${lg ? 'h-10 w-10' : 'h-7 w-7'} rounded-full border-4 border-white/40 border-t-white motion-safe:animate-spin`} />
            ) : listening ? (
              <StopIcon size={icon} />
            ) : (
              <MicIcon size={icon} />
            )}
          </span>
        </button>
      </div>
      {lg ? (
        <div className="flex min-h-[28px] items-center gap-2">
          {listening && <Bars />}
          <span className={`text-[17px] font-semibold ${listening ? (dark ? 'text-red-200' : 'text-danger-700') : dark ? 'text-white' : 'text-ink-900'}`}>{caption}</span>
        </div>
      ) : (
        <span className="sr-only">{caption}</span>
      )}
    </div>
  );
}

export function Bars({ tone = 'danger' }: { tone?: 'danger' | 'white' }) {
  return (
    <span className="flex h-5 items-end gap-[3px]" data-testid="waveform" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={`w-[4px] origin-bottom rounded-full motion-safe:animate-bar ${tone === 'danger' ? 'bg-danger-600' : 'bg-white'}`}
          style={{ height: '100%', animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </span>
  );
}
