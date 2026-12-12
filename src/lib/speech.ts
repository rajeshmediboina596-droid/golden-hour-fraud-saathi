/**
 * Thin wrappers over the browser's free, key-less speech APIs:
 *  - SpeechRecognition / webkitSpeechRecognition for voice in
 *  - speechSynthesis for voice out
 * plus the optional Sarvam AI voice (via our server) when SARVAM_API_KEY is set:
 *  - listenServer(): MediaRecorder -> /api/stt (saaras)
 *  - speak() with setServerVoice(true): /api/tts (bulbul), browser voice as fallback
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
export type RecognitionCtor = new () => RecognitionLike;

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
  /** test hook: a recognizer constructor to use instead of the browser's */
  recognition?: RecognitionCtor;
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

/**
 * Add one final recognition segment to what this session has heard so far.
 * Android Chrome sends cumulative finals ("my", "my money", "my money is gone"): a segment that
 * starts with what we already have replaces it instead of repeating it. An exact repeat is dropped.
 */
export function addSegment(acc: string, seg: string): string {
  const a = acc.trim();
  const b = seg.trim();
  if (!b) return a;
  if (!a) return b;
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  if (lb.startsWith(la)) return b;
  if (la.endsWith(lb)) return a;
  return `${a} ${b}`;
}

/** How long one listening turn may run in total, however many times the browser restarts. */
const MAX_LISTEN_MS = 120_000;

/**
 * Start listening. Returns undefined (and calls onError('unsupported')) when the browser has no recognizer.
 *
 * People in panic tell their story in bursts with long pauses. Browsers end recognition on their
 * own after a short pause (Android Chrome and Edge do so even in continuous mode), which used to
 * deliver half the story. Here the session is restarted transparently until the person has been
 * quiet for `silenceMs` (5 s by default) or taps stop, and everything heard is kept.
 */
export function listen(opts: ListenOptions): Listening | undefined {
  const Ctor = opts.recognition ?? getRecognitionCtor();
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

  /** text from earlier browser sessions of this same turn */
  let committed = '';
  /** finals of the current browser session */
  let sessionFinal = '';
  let interim = '';
  let failed = false;
  let delivered = false;
  /** we asked it to stop (silence timer, tap, or time limit): do not restart */
  let finishing = false;
  let restarts = 0;
  const startedAt = Date.now();
  let silence: ReturnType<typeof setTimeout> | undefined;
  const silenceMs = opts.silenceMs ?? 5000;

  const heard = (): string => addSegment(addSegment(committed, sessionFinal), interim);

  const finish = (): void => {
    finishing = true;
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
  };

  /** a panicked or elderly speaker often needs a few seconds to start: wait longer before the first word */
  const armSilence = (first = false): void => {
    if (silence) clearTimeout(silence);
    silence = setTimeout(finish, first ? Math.max(silenceMs, 8000) : silenceMs);
  };

  rec.onresult = (e) => {
    interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) sessionFinal = addSegment(sessionFinal, r[0].transcript);
      else interim += r[0].transcript;
    }
    opts.onPartial(heard());
    armSilence();
  };
  rec.onerror = (e) => {
    const code = mapError(e.error);
    if (code === 'aborted') return;
    // Something was already heard: a later "no-speech" or network hiccup must not throw it away.
    if (code !== 'not-allowed' && heard()) {
      finishing = true;
      return;
    }
    failed = true;
    finishing = true;
    opts.onError(code);
  };
  rec.onend = () => {
    if (delivered) return;
    const overTime = Date.now() - startedAt > MAX_LISTEN_MS;
    if (!finishing && !failed && !overTime && restarts < 30) {
      // the browser stopped by itself: keep what it heard and listen on
      committed = heard();
      sessionFinal = '';
      interim = '';
      restarts++;
      try {
        rec.start();
        return;
      } catch {
        /* cannot restart: deliver what we have */
      }
    }
    if (silence) clearTimeout(silence);
    delivered = true;
    const text = heard();
    if (text) opts.onFinal(text);
    else if (!failed) opts.onError('no-speech');
  };

  try {
    rec.start();
    armSilence(true);
  } catch {
    opts.onError('other');
    return undefined;
  }
  return {
    stop: finish,
    abort: () => {
      delivered = true;
      finishing = true;
      if (silence) clearTimeout(silence);
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    },
  };
}

// ---------------- server speech-to-text (Sarvam, optional) ----------------

export function isRecorderSupported(): boolean {
  if (typeof window === 'undefined' || flags().get('nomic') === '1') return false;
  return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

function pickMime(): string {
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) {
    if (MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return '';
}

export interface ServerListenOptions extends ListenOptions {
  /** UI language, sent to the server as a hint (hi / te / kn / en) */
  lang: string;
  /** hard stop for the whole turn (default 2 min; recorded in 25 s segments for Sarvam's 30 s limit) */
  maxMs?: number;
  endpoint?: string;
}

/**
 * Record with MediaRecorder, stop on silence (simple RMS gate) or at maxMs, then POST the audio
 * to /api/stt for Sarvam transcription, 25 s segment by segment. Same callbacks as listen(), so callers can swap them.
 */
/** Length of one recorded piece sent to Sarvam (its synchronous API accepts up to 30 s). */
const SEGMENT_MS = 25_000;

export function listenServer(opts: ServerListenOptions): Listening | undefined {
  if (!isRecorderSupported()) {
    opts.onError('unsupported');
    return undefined;
  }
  let cancelled = false;
  let stopNow: (() => void) | undefined;
  let pendingStop = false;

  void (async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
    } catch {
      if (!cancelled) opts.onError('not-allowed');
      return;
    }
    if (cancelled) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const mime = pickMime();

    // silence detection: stop after `silenceMs` of quiet once the person has started talking
    let ctx: AudioContext | undefined;
    let raf = 0;
    const silenceMs = opts.silenceMs ?? 4500;
    let finishing = false;
    try {
      ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      let heard = false;
      let quietSince = performance.now();
      const tick = () => {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += v * v;
        const loud = Math.sqrt(sum / buf.length) > 0.02;
        const now = performance.now();
        if (loud) {
          heard = true;
          quietSince = now;
        } else if (heard && now - quietSince > silenceMs) {
          stop();
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } catch {
      /* no AudioContext: rely on the tap-to-stop and the max timer */
    }

    // Sarvam's synchronous API takes up to 30 s of audio. A longer story is recorded in
    // segments of SEGMENT_MS, each a complete file, transcribed in order and joined, so
    // nothing the person says after 30 s is lost.
    const segments: Blob[] = [];
    let rec: MediaRecorder;
    let segTimer: ReturnType<typeof setTimeout> | undefined;
    const hardStop = setTimeout(() => stop(), opts.maxMs ?? 120_000);

    function startSegment(): void {
      const chunks: Blob[] = [];
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' });
        if (blob.size >= 1000) segments.push(blob);
        if (finishing || cancelled) void finishAll();
        else startSegment();
      };
      rec.start(250);
      segTimer = setTimeout(() => rec.state !== 'inactive' && rec.stop(), SEGMENT_MS);
    }

    function stop(): void {
      if (finishing) return;
      finishing = true;
      clearTimeout(hardStop);
      clearTimeout(segTimer);
      cancelAnimationFrame(raf);
      if (rec.state !== 'inactive') rec.stop();
    }
    stopNow = stop;

    async function finishAll(): Promise<void> {
      stream.getTracks().forEach((t) => t.stop());
      void ctx?.close().catch(() => undefined);
      if (cancelled) return;
      if (!segments.length) {
        opts.onError('no-speech');
        return;
      }
      opts.onPartial('…');
      try {
        const texts: string[] = [];
        for (const blob of segments) {
          const r = await fetch(`${opts.endpoint ?? '/api/stt'}?lang=${encodeURIComponent(opts.lang)}`, {
            method: 'POST',
            headers: { 'Content-Type': blob.type },
            body: blob,
          });
          const j = (await r.json().catch(() => ({}))) as { transcript?: string };
          if (cancelled) return;
          if (!r.ok) {
            // keep the segments already understood; only fail if nothing was
            if (texts.length) break;
            opts.onError('network');
            return;
          }
          if (j.transcript?.trim()) texts.push(j.transcript.trim());
          if (texts.length) opts.onPartial(texts.join(' '));
        }
        const all = texts.join(' ').trim();
        if (all) opts.onFinal(all);
        else opts.onError('no-speech');
      } catch {
        if (!cancelled) opts.onError('network');
      }
    }

    startSegment();
    if (pendingStop) stop();
  })();

  return {
    stop: () => {
      if (stopNow) stopNow();
      else pendingStop = true;
    },
    abort: () => {
      cancelled = true;
      stopNow?.();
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

// ---------------- server text-to-speech (Sarvam bulbul, optional) ----------------

/**
 * When on, speak() first asks /api/tts for a Sarvam voice (natural Hindi / Telugu / Kannada even
 * on phones with no Indic voice installed) and falls back to speechSynthesis if that fails.
 * The app turns it on only when the server reports a key AND the person keeps AI assist on.
 */
let serverVoice = false;
let serverVoiceEndpoint = '/api/tts';
export function setServerVoice(on: boolean, endpoint = '/api/tts'): void {
  serverVoice = on;
  serverVoiceEndpoint = endpoint;
}
export const serverVoiceOn = (): boolean => serverVoice && typeof Audio !== 'undefined';

/** Any way to speak at all? (browser voice or Sarvam) */
export const canSpeak = (): boolean => synthesisSupported() || serverVoiceOn();

let token = 0;
let audio: HTMLAudioElement | undefined;
let inflight: AbortController | undefined;
/** small cache so "replay" and "read it again" don't call the service twice */
const voiceCache = new Map<string, string[]>();

async function fetchVoice(text: string, locale: string, signal: AbortSignal): Promise<string[] | undefined> {
  const key = `${locale}|${text}`;
  const hit = voiceCache.get(key);
  if (hit) return hit;
  const r = await fetch(serverVoiceEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, lang: locale }),
    signal: typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : signal,
  });
  if (!r.ok) return undefined;
  const j = (await r.json().catch(() => ({}))) as { audios?: unknown; mime?: unknown };
  const mime = typeof j.mime === 'string' && /^audio\/[\w.+-]+$/.test(j.mime) ? j.mime : 'audio/mpeg';
  const urls = Array.isArray(j.audios) ? j.audios.filter((a): a is string => typeof a === 'string' && a.length > 0).map((a) => `data:${mime};base64,${a}`) : [];
  if (!urls.length) return undefined;
  if (voiceCache.size >= 24) voiceCache.delete(voiceCache.keys().next().value as string);
  voiceCache.set(key, urls);
  return urls;
}

/** Play the pieces in order. 'done' when all played, 'failed' if playback broke, 'stopped' if cancelled. */
function playAll(urls: string[], mine: number): Promise<'done' | 'failed' | 'stopped'> {
  return new Promise((resolve) => {
    let i = 0;
    const next = (): void => {
      if (mine !== token) return resolve('stopped');
      if (i >= urls.length) return resolve('done');
      const el = new Audio(urls[i++]);
      audio = el;
      el.onended = next;
      el.onerror = () => resolve(mine === token ? 'failed' : 'stopped');
      el.play().catch(() => resolve(mine === token ? 'failed' : 'stopped'));
    };
    next();
  });
}

function speakBrowser(text: string, locale: string, opts: { rate?: number; onEnd?: () => void }): boolean {
  if (!synthesisSupported()) {
    opts.onEnd?.();
    return false;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = synth.getVoices();
  const v = pickVoice(voices, locale);
  // The device lists its voices and none speaks this language: an English voice would read
  // Telugu or Tamil script as noise, so stay silent (the text is on screen) and say so.
  // An empty list means "not loaded yet" on some phones: then let the browser try.
  if (!v && voices.length > 0) {
    opts.onEnd?.();
    return false;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = locale;
  if (v) u.voice = v;
  u.rate = opts.rate ?? 0.95;
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  synth.speak(u);
  return v !== undefined;
}

/**
 * The name is written "Saathi" in every language (in Telugu, Kannada, Odia… the letters for "th" and "dh"
 * look alike, so the local spelling was misread as "saadhi"). Voices get the local spelling back, so an
 * Indian-language voice says "saathi" instead of spelling out or anglicising a Latin word.
 */
const SPOKEN_NAME: Record<string, string> = {
  hi: 'साथी',
  mr: 'साथी',
  te: 'సాథీ',
  kn: 'ಸಾಥಿ',
  ta: 'சாத்தி',
  ml: 'സാഥി',
  bn: 'সাথী',
  gu: 'સાથી',
  pa: 'ਸਾਥੀ',
  or: 'ସାଥୀ',
  od: 'ସାଥୀ',
};
export function spokenName(text: string, locale: string): string {
  const native = SPOKEN_NAME[locale.slice(0, 2).toLowerCase()];
  return native ? text.replace(/Saathi/g, native) : text;
}

/**
 * Speak text. Returns true when a voice for the locale is (probably) available.
 * With the Sarvam voice on, the browser voice is used only if the server voice fails.
 */
export function speak(raw: string, locale: string, opts: { rate?: number; onEnd?: () => void } = {}): boolean {
  stopSpeaking();
  const text = spokenName(raw, locale);
  if (!text.trim()) {
    opts.onEnd?.();
    return false;
  }
  if (!serverVoiceOn()) return speakBrowser(text, locale, opts);
  const mine = token;
  const ctrl = new AbortController();
  inflight = ctrl;
  void (async () => {
    const urls = await fetchVoice(text, locale, ctrl.signal).catch(() => undefined);
    if (mine !== token) return;
    const outcome = urls ? await playAll(urls, mine) : 'failed';
    if (outcome === 'stopped') return;
    if (outcome === 'done') opts.onEnd?.();
    else speakBrowser(text, locale, opts); // Sarvam unreachable: the device voice takes over
  })();
  return true;
}

export function stopSpeaking(): void {
  token++;
  inflight?.abort();
  inflight = undefined;
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio = undefined;
  }
  if (synthesisSupported()) window.speechSynthesis.cancel();
}
