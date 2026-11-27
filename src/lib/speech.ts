/**
 * Thin wrappers over the browser's free, key-less speech APIs:
 *  - SpeechRecognition / webkitSpeechRecognition for voice in
 *  - speechSynthesis for voice out
 * Everything degrades gracefully: callers get an error code and fall back to typing.
 */

export type MicError = 'not-allowed' | 'no-speech' | 'network' | 'unsupported' | 'aborted' | 'other';

interface RecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
}
export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => RecognitionLike;

type SpeechWindow = Window & {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
};

function flags(): URLSearchParams {
  try {
    return new URLSearchParams(window.location.search);
  } catch {
    return new URLSearchParams();
  }
}

export function getRecognitionCtor(): RecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  if (flags().get('nomic') === '1') return undefined;
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export const isRecognitionSupported = (): boolean => getRecognitionCtor() !== undefined;

export interface ListenOptions {
  locale: string;
  onPartial: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (code: MicError) => void;
  /** stop automatically after this much silence (ms) */
  silenceMs?: number;
}

export interface Listening {
  stop(): void;
  abort(): void;
}

export function mapError(code: string): MicError {
  if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') return 'not-allowed';
  if (code === 'no-speech') return 'no-speech';
  if (code === 'network') return 'network';
  if (code === 'aborted') return 'aborted';
  return 'other';
}

/** Start listening. Returns undefined (and calls onError('unsupported')) when the browser has no recognizer. */
export function listen(opts: ListenOptions): Listening | undefined {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    opts.onError('unsupported');
    return undefined;
  }
  let rec: RecognitionLike;
  try {
    rec = new Ctor();
  } catch {
    opts.onError('unsupported');
    return undefined;
  }
  rec.lang = opts.locale;
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  let finalText = '';
  let interim = '';
  let failed = false;
  let delivered = false;
  let silence: ReturnType<typeof setTimeout> | undefined;
  const silenceMs = opts.silenceMs ?? 3500;

  const armSilence = (): void => {
    if (silence) clearTimeout(silence);
    silence = setTimeout(() => {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    }, silenceMs);
  };

  rec.onresult = (e) => {
    interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) finalText += `${r[0].transcript} `;
      else interim += r[0].transcript;
    }
    opts.onPartial(`${finalText}${interim}`.trim());
    armSilence();
  };
  rec.onerror = (e) => {
    const code = mapError(e.error);
    if (code === 'aborted') return;
    failed = true;
    opts.onError(code);
  };
  rec.onend = () => {
    if (silence) clearTimeout(silence);
    if (delivered) return;
    delivered = true;
    const text = `${finalText}${interim}`.trim();
    if (text) opts.onFinal(text);
    else if (!failed) opts.onError('no-speech');
  };

  try {
    rec.start();
    armSilence();
  } catch {
    opts.onError('other');
    return undefined;
  }
  return {
    stop: () => {
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
    },
    abort: () => {
      delivered = true;
      if (silence) clearTimeout(silence);
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    },
  };
}

// ---------------- speech synthesis ----------------

export function synthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function pickVoice(voices: SpeechSynthesisVoice[], locale: string): SpeechSynthesisVoice | undefined {
  const want = locale.toLowerCase();
  const base = want.split('-')[0];
  return (
    voices.find((v) => v.lang.toLowerCase().replace('_', '-') === want) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(base))
  );
}

export function hasVoice(locale: string): boolean {
  if (!synthesisSupported()) return false;
  return pickVoice(window.speechSynthesis.getVoices(), locale) !== undefined;
}

/** Speak text. Resolves when finished (or immediately if synthesis is unavailable). */
export function speak(text: string, locale: string, opts: { rate?: number; onEnd?: () => void } = {}): boolean {
  if (!synthesisSupported() || !text.trim()) {
    opts.onEnd?.();
    return false;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = locale;
  const v = pickVoice(synth.getVoices(), locale);
  if (v) u.voice = v;
  u.rate = opts.rate ?? 0.95;
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  synth.speak(u);
  return v !== undefined;
}

export function stopSpeaking(): void {
  if (synthesisSupported()) window.speechSynthesis.cancel();
}
