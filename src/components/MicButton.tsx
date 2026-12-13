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

/** The primary control everywhere: a glossy black sphere; while listening it shows a stop icon and a gentle pulse. */
export function MicButton({ state, onClick, label, caption, size = 'lg', disabled, tone = 'light' }: Props) {
  const dark = tone === 'dark';
  const lg = size === 'lg';
  const dim = lg ? 'h-[120px] w-[120px]' : 'h-[72px] w-[72px]';
  const icon = lg ? 46 : 30;
  const listening = state === 'listening';
  const processing = state === 'processing';

  return (
    <div className={`flex flex-col items-center ${lg ? 'gap-6' : 'gap-3'}`}>
      <div className="relative flex items-center justify-center">
        {/* the only motion on the page: a gentle pulse while the mic is listening (none with reduced motion) */}
        {/* a still glass ring frames the sphere; while listening a gentle pulse is the only motion (none with reduced motion) */}
        {!listening && <span className={`pointer-events-none absolute rounded-full border ${dark ? 'border-white/15 bg-white/5' : 'border-white bg-white/60 shadow-card'} ${lg ? '-inset-3' : '-inset-1.5'}`} aria-hidden />}
        {listening && <span className="pointer-events-none absolute inset-0 rounded-full bg-brand-400/40 motion-safe:animate-pulsering" aria-hidden />}
        <button
          type="button"
          onClick={onClick}
          disabled={disabled || processing}
          aria-label={label}
          aria-pressed={listening}
          data-testid="mic-button"
          data-state={state}
          className={`relative ${dim} rounded-full text-white transition-[background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            listening
              ? 'mic-orb scale-[1.03]'
              : state === 'error'
                ? 'bg-slate-600 hover:bg-slate-700 active:scale-95'
                : 'mic-orb hover:scale-[1.02] active:scale-95'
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
          <span className={`text-base font-semibold ${listening ? (dark ? 'text-brand-100' : 'text-brand-700') : dark ? 'text-white' : 'text-ink-900'}`}>{caption}</span>
        </div>
      ) : (
        <span className="sr-only">{caption}</span>
      )}
    </div>
  );
}

export function Bars({ tone = 'danger' }: { tone?: 'danger' | 'white' }) {
  return (
    // a still level marker (no animation): the mic's pulse already shows that it is listening
    <span className="flex h-5 items-end gap-[3px]" data-testid="waveform" aria-hidden>
      {[40, 70, 100, 70, 40].map((h, i) => (
        <span key={i} className={`w-[4px] rounded-full ${tone === 'danger' ? 'bg-brand-600' : 'bg-white'}`} style={{ height: `${h}%` }} />
      ))}
    </span>
  );
}
