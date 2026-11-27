import { MicIcon, StopIcon } from './Icons';

export type MicState = 'idle' | 'listening' | 'processing' | 'error';

interface Props {
  state: MicState;
  onClick: () => void;
  label: string;
  caption: string;
  size?: 'lg' | 'md';
  disabled?: boolean;
}

/** The primary control everywhere: 120px blue circle, pulsing ring + live bars while listening. */
export function MicButton({ state, onClick, label, caption, size = 'lg', disabled }: Props) {
  const dim = size === 'lg' ? 'h-[120px] w-[120px]' : 'h-[76px] w-[76px]';
  const icon = size === 'lg' ? 44 : 30;
  const listening = state === 'listening';
  const processing = state === 'processing';
  return (
    <div className={size === 'lg' ? 'flex flex-col items-center gap-3' : 'flex items-center gap-3'}>
      <div className="relative">
        {listening && (
          <>
            <span className="pointer-events-none absolute inset-0 rounded-full bg-brand-500/40 motion-safe:animate-pulsering" />
            <span className="pointer-events-none absolute inset-0 rounded-full bg-brand-500/30 motion-safe:animate-pulsering [animation-delay:0.8s]" />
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
          className={`relative ${dim} rounded-full text-white shadow-lift transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-70 ${
            listening
              ? 'bg-gradient-to-br from-danger-600 to-danger-700'
              : state === 'error'
                ? 'bg-gradient-to-br from-slate-500 to-slate-700'
                : 'bg-gradient-to-br from-brand-500 to-brand-700 hover:brightness-110 active:scale-95'
          }`}
        >
          <span className="flex h-full w-full items-center justify-center">
            {processing ? (
              <span className="h-9 w-9 rounded-full border-4 border-white/40 border-t-white motion-safe:animate-spin" />
            ) : listening ? (
              <StopIcon size={icon} />
            ) : (
              <MicIcon size={icon} />
            )}
          </span>
        </button>
      </div>
      <div className="flex h-6 items-center gap-2" aria-hidden={!listening}>
        {listening && (
          <span className="flex h-5 items-end gap-[3px]" data-testid="waveform">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                className="w-[4px] origin-bottom rounded-full bg-danger-600 motion-safe:animate-bar"
                style={{ height: '100%', animationDelay: `${i * 0.12}s` }}
              />
            ))}
          </span>
        )}
        <span className={`text-base font-semibold ${listening ? 'text-danger-700' : 'text-navy-900'}`}>{caption}</span>
      </div>
    </div>
  );
}
