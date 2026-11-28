import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ChatBubble, messageText, TypingBubble } from './components/ChatBubble';
import { ComposerDock } from './components/ComposerDock';
import { FieldChecklist } from './components/FieldChecklist';
import { AlertIcon, BankIcon, ClockIcon, HashIcon, MuteIcon, PhoneIcon, RestartIcon, RupeeIcon, ShieldIcon, SparkIcon, SpeakerIcon } from './components/Icons';
import { HowItWorks } from './components/HowItWorks';
import { TextSizeToggle } from './components/TextSizeToggle';
import { TrustChips } from './components/TrustChips';
import { LanguagePicker } from './components/LanguagePicker';
import type { MicState } from './components/MicButton';
import { PrivacyNote } from './components/PrivacyNote';
import { ResultScreen } from './components/ResultScreen';
import { SampleButton } from './components/SampleButton';
import { SidePanel } from './components/SidePanel';
import { StepIndicator } from './components/StepIndicator';
import { TrustBanner } from './components/TrustBanner';
import { extract } from './lib/extract';
import { initialState, reducer, type FlowState } from './lib/flow';
import { t } from './lib/i18n';
import { SAMPLES } from './lib/samples';
import { isRecognitionSupported, isRecorderSupported, listen, listenServer, speak, stopSpeaking, type Listening, type MicError } from './lib/speech';
import * as storage from './lib/storage';
import { LANGS, SPEECH_LOCALE, type AskField, type Fields, type FraudType, type Lang } from './lib/types';

const params = new URLSearchParams(window.location.search);
const DEMO_HOOK = params.get('demo') === '1';
const FAST = params.get('fast') === '1';
const MUTE = params.get('mute') === '1' || FAST;
const AUTO_SAMPLE = params.get('sample') as Lang | null;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, FAST ? Math.min(ms, 40) : ms));

function initFlow(): FlowState {
  return storage.loadFlow() ?? initialState;
}

/** Convert the optional server AI answer to Fields (only well-formed values pass). */
function aiToFields(raw: Record<string, unknown>): Fields {
  const f: Fields = {};
  if (typeof raw.amount === 'number' && raw.amount > 0) f.amount = raw.amount;
  if (typeof raw.bank === 'string' && raw.bank.trim()) f.bank = extract(raw.bank, { expect: 'bank' }).fields.bank ?? raw.bank.trim();
  if (typeof raw.timeLabel === 'string' && raw.timeLabel.trim()) f.time = { label: raw.timeLabel.trim() };
  if (typeof raw.fraudType === 'string') f.fraudType = raw.fraudType as FraudType;
  if (typeof raw.fraudsterPhone === 'string' && /^\d{10}$/.test(raw.fraudsterPhone)) f.fraudsterPhone = raw.fraudsterPhone;
  if (typeof raw.fraudsterUpi === 'string' && raw.fraudsterUpi.includes('@')) f.fraudsterUpi = raw.fraudsterUpi.toLowerCase();
  if (typeof raw.utr === 'string' && /^[A-Z0-9]{10,22}$/i.test(raw.utr)) f.utr = raw.utr.toUpperCase();
  return f;
}

export default function App() {
  const [lang, setLangState] = useState<Lang>(() => (AUTO_SAMPLE && LANGS.includes(AUTO_SAMPLE) ? AUTO_SAMPLE : storage.loadLang('hi')));
  const [sound, setSound] = useState(() => storage.loadSound() && !MUTE);
  const [scale, setScale] = useState(storage.loadScale);
  const [flow, dispatch] = useReducer(reducer, undefined, initFlow);
  const [micError, setMicError] = useState<MicError | undefined>();
  const [partial, setPartial] = useState('');
  const [typingOpen, setTypingOpen] = useState(DEMO_HOOK || !navigator.onLine);
  const [demo, setDemo] = useState<Lang | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [aiOn, setAiOn] = useState(false);
  // Sarvam speech-to-text on the server (only when SARVAM_API_KEY is set); else the browser recognizer
  const [sttAvailable, setSttAvailable] = useState(false);
  const [ack, setAck] = useState(storage.loadAck);
  const useServerStt = sttAvailable && isRecorderSupported();
  const micSupported = useMemo(() => isRecognitionSupported() || useServerStt, [useServerStt]);
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => {
      setOnline(false);
      setTypingOpen(true); // browser speech recognition needs the network
    };
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  const flowRef = useRef(flow);
  flowRef.current = flow;
  const listenRef = useRef<Listening | undefined>();
  const spokenRef = useRef(flow.messages.reduce((m, x) => Math.max(m, x.id), 0));
  const demoToken = useRef(0);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const langRef = useRef(lang);
  langRef.current = lang;
  const aiRef = useRef({ on: aiOn, available: aiAvailable });
  aiRef.current = { on: aiOn, available: aiAvailable };

  const setLang = (l: Lang) => {
    setLangState(l);
    storage.saveLang(l);
  };

  // <html lang> follows the UI language for screen readers and font selection
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Is the optional AI available? (Static hosting without the server simply means "no".)
  useEffect(() => {
    let alive = true;
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : { aiAvailable: false }))
      .then((j: { aiAvailable?: boolean; sttAvailable?: boolean }) => {
        if (!alive) return;
        setAiAvailable(Boolean(j.aiAvailable));
        setSttAvailable(Boolean(j.sttAvailable));
      })
      .catch(() => alive && setAiAvailable(false));
    return () => {
      alive = false;
    };
  }, []);

  // Persist the finished complaint so the victim can come back after the call.
  useEffect(() => {
    if (flow.phase === 'result') storage.saveFlow(flow);
  }, [flow]);

  // Speak new assistant messages (voice-first), never while the mic is open.
  useEffect(() => {
    const fresh = flow.messages.filter((m) => m.id > spokenRef.current);
    if (fresh.length === 0) return;
    spokenRef.current = Math.max(...fresh.map((m) => m.id));
    const text = fresh
      .filter((m) => m.role === 'assistant')
      .map((m) => messageText(m, lang))
      .join(' ');
    if (text && sound && flow.phase !== 'listening') speak(text, SPEECH_LOCALE[lang]);
  }, [flow.messages, flow.phase, lang, sound]);

  // Focus management between steps.
  useEffect(() => {
    if (flow.phase === 'result') {
      resultHeading.current?.focus();
      window.scrollTo({ top: 0 });
    }
  }, [flow.phase]);
  useEffect(() => {
    if (flow.phase === 'result' || flow.messages.length === 0) return;
    // scroll to the very bottom so the newest message sits just above the sticky dock
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [flow.messages.length, flow.phase]);

  const submit = useCallback((text: string) => {
    dispatch({ type: 'BEGIN_PROCESSING' });
    window.setTimeout(() => {
      dispatch({ type: 'USER_INPUT', text, now: new Date() });
      const { on, available } = aiRef.current;
      if (on && available) {
        const safe = extract(text).safeText;
        fetch('/api/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: safe, lang: langRef.current }) })
          .then((r) => (r.ok ? r.json() : null))
          .then((j: { fields?: Record<string, unknown> } | null) => {
            if (j?.fields) dispatch({ type: 'ENRICH', fields: aiToFields(j.fields) });
          })
          .catch(() => undefined);
      }
    }, FAST ? 0 : 450);
  }, []);

  const stopMic = () => listenRef.current?.stop();

  const onMic = () => {
    if (flow.phase === 'listening') {
      stopMic();
      return;
    }
    stopSpeaking();
    navigator.vibrate?.(25); // a small buzz confirms the tap on Android
    setMicError(undefined);
    setPartial('');
    dispatch({ type: 'START_LISTENING' });
    listenRef.current = (useServerStt ? listenServer : listen)({
      lang,
      locale: SPEECH_LOCALE[lang],
      onPartial: setPartial,
      onFinal: (text) => {
        setPartial('');
        listenRef.current = undefined;
        submit(text);
      },
      onError: (code) => {
        listenRef.current = undefined;
        dispatch({ type: 'STOP_LISTENING' });
        setPartial('');
        setMicError(code);
        if (code === 'not-allowed' || code === 'unsupported' || code === 'network') setTypingOpen(true);
      },
    });
    if (!listenRef.current) dispatch({ type: 'STOP_LISTENING' });
  };

  const onChip = (field: AskField, value: Partial<Fields>, label: string) => dispatch({ type: 'SET_FIELD', field, value, label });

  const reset = () => {
    demoToken.current++;
    setDemo(null);
    listenRef.current?.abort();
    stopSpeaking();
    storage.remove(storage.KEYS.state);
    setMicError(undefined);
    setPartial('');
    dispatch({ type: 'RESET' });
    spokenRef.current = 0;
  };

  /** "Try a sample": speaks the story, answers the follow-up, pastes the SMS, opens the result. */
  const runSample = useCallback(
    async (l: Lang) => {
      const token = ++demoToken.current;
      const alive = () => demoToken.current === token;
      const sample = SAMPLES[l];
      listenRef.current?.abort();
      dispatch({ type: 'RESET' });
      spokenRef.current = 0;
      setDemo(l);
      const sayLikeVoice = async (text: string) => {
        dispatch({ type: 'START_LISTENING' });
        const words = text.split(' ');
        for (let i = 1; i <= words.length && alive(); i++) {
          setPartial(words.slice(0, i).join(' '));
          await sleep(110);
        }
        await sleep(350);
        setPartial('');
        if (alive()) submit(text);
      };
      /** wait until the reducer has processed the last input (React state is async) */
      const settled = async (prevCount: number) => {
        for (let i = 0; i < 200 && alive(); i++) {
          const s = flowRef.current;
          if (s.messages.length > prevCount && s.phase !== 'extracting' && s.phase !== 'listening') return;
          await new Promise((r) => window.setTimeout(r, 25));
        }
      };
      await sleep(500);
      if (!alive()) return;
      let count = flowRef.current.messages.length;
      await sayLikeVoice(sample.story);
      await settled(count);
      for (let step = 0; step < 8 && alive(); step++) {
        await sleep(2600);
        if (!alive()) return;
        const s = flowRef.current;
        if (s.phase === 'review') {
          await sleep(1200);
          if (alive()) dispatch({ type: 'CONFIRM' });
          break;
        }
        if (s.phase === 'result') break;
        count = s.messages.length;
        if (s.asking === 'utr') submit(sample.sms);
        else if (s.asking && sample.answers[s.asking]) await sayLikeVoice(sample.answers[s.asking]!);
        else dispatch({ type: 'SKIP', label: t(l, 'btn.skip') });
        await settled(count);
      }
      if (alive()) setDemo(null);
    },
    [submit],
  );

  const stopSample = () => {
    demoToken.current++;
    setDemo(null);
    setPartial('');
    dispatch({ type: 'STOP_LISTENING' });
  };

  // ?sample=hi runs the demo on load; ?demo=1 exposes a hook for automated tests.
  useEffect(() => {
    if (AUTO_SAMPLE && LANGS.includes(AUTO_SAMPLE)) void runSample(AUTO_SAMPLE);
    if (DEMO_HOOK) {
      (window as unknown as { __saathi: unknown }).__saathi = {
        feed: (text: string) => submit(text),
        state: () => flowRef.current,
        sample: (l: Lang) => runSample(l),
      };
    }
  }, [runSample, submit]);

  const micState: MicState = flow.phase === 'listening' ? 'listening' : flow.phase === 'extracting' ? 'processing' : micError && micError !== 'no-speech' ? 'error' : 'idle';
  const isHome = flow.messages.length === 0 && (flow.phase === 'idle' || flow.phase === 'listening' || flow.phase === 'extracting');
  const step: 0 | 1 | 2 = flow.phase === 'result' ? 2 : flow.phase === 'review' ? 1 : 0;
  const lastAssistant = [...flow.messages].reverse().find((m) => m.role === 'assistant');

  const dock = (
    <ComposerDock
      lang={lang}
      flow={flow}
      micState={micState}
      micSupported={micSupported}
      micError={micError}
      partial={partial}
      typingOpen={typingOpen}
      setTypingOpen={setTypingOpen}
      demo={demo !== null}
      onMic={onMic}
      onSubmit={submit}
      onChip={onChip}
      onSkip={(label) => dispatch({ type: 'SKIP', label })}
      onPrepare={() => dispatch({ type: 'CONFIRM' })}
      size={isHome ? 'lg' : 'md'}
      tone={isHome ? 'dark' : 'light'}
    />
  );

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#E0E7FF_0%,#EEF2FF_22%,#F8FAFC_50%,#FFF1E0_100%)] lg:flex lg:items-start lg:justify-center lg:gap-16 lg:bg-[radial-gradient(circle_at_0%_0%,#C7D2FE_0%,transparent_38%),radial-gradient(circle_at_100%_100%,#FED7AA_0%,transparent_42%),linear-gradient(135deg,#EEF2FF,#F8FAFC_50%,#FFF7ED)] lg:px-8">
      <SidePanel lang={lang} />
      <div className="relative mx-auto flex min-h-screen w-full max-w-[480px] flex-col lg:my-8 lg:min-h-[calc(100vh-4rem)] lg:rounded-[28px] lg:border lg:border-white lg:bg-[linear-gradient(180deg,#E0E7FF_0%,#EEF2FF_22%,#F8FAFC_50%,#FFF1E0_100%)] lg:shadow-2xl">
        <header className="sticky top-0 z-30 flex items-center gap-2 bg-gradient-to-r from-navy-900 to-navy-800 px-4 py-3 text-white shadow-md lg:static lg:rounded-t-[28px]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-inner" aria-hidden>
            <ShieldIcon size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[22px] font-semibold leading-none">Saathi</p>
            <p className="mt-0.5 hidden text-[13px] leading-tight text-brand-100 min-[430px]:block">{t(lang, 'app.tagline')}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !sound;
              setSound(next);
              storage.saveSound(next);
              if (!next) stopSpeaking();
            }}
            aria-pressed={sound}
            aria-label={sound ? t(lang, 'sound.on') : t(lang, 'sound.off')}
            title={sound ? t(lang, 'sound.on') : t(lang, 'sound.off')}
            className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            data-testid="sound-toggle"
          >
            {sound ? <SpeakerIcon size={22} /> : <MuteIcon size={22} />}
          </button>
          <TextSizeToggle
            lang={lang}
            scale={scale}
            onChange={(v) => {
              setScale(v);
              storage.saveScale(v);
            }}
          />
          <LanguagePicker lang={lang} onChange={setLang} variant="compact" />
        </header>
        {/* everything below the header grows with the text-size control */}
        <div className="flex flex-1 flex-col" style={scale !== 1 ? { zoom: scale } : undefined} data-scale={scale}>
        <TrustBanner lang={lang} />
        {!online && (
          <p role="status" data-testid="offline-banner" className="flex items-start gap-2 border-b border-warn-500/40 bg-warn-50 px-4 py-2 text-[15px] leading-snug text-navy-900">
            <AlertIcon size={18} className="mt-0.5 shrink-0 text-warn-700" />
            {t(lang, 'net.offline')}
          </p>
        )}
        <StepIndicator lang={lang} step={step} />

        {/* Screen-reader announcement of the assistant's latest line */}
        <div className="sr-only" aria-live="polite" aria-atomic="true" data-testid="live-region">
          {lastAssistant ? messageText(lastAssistant, lang) : ''}
        </div>

        <main className="flex flex-1 flex-col px-4 py-4">
          {flow.phase === 'result' ? (
            <ResultScreen
              ref={resultHeading}
              lang={lang}
              flow={flow}
              ack={ack}
              onAckChange={setAck}
              onEdit={(patch) => dispatch({ type: 'EDIT', patch })}
              onBack={() => dispatch({ type: 'BACK' })}
              onReset={reset}
            />
          ) : isHome ? (
            <div className="flex flex-1 flex-col gap-5" data-testid="home">
              <section className="relative overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#0B1F3A_0%,#1E3A8A_55%,#4338CA_100%)] px-4 pb-6 pt-6 text-center text-white shadow-[0_24px_48px_-16px_rgba(30,58,138,0.6)]">
                {/* "golden hour" sun glow + a cool glow below (gradients, not blur filters: cheap to paint on slow phones) */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_88%_6%,rgba(251,191,36,0.45)_0%,rgba(251,146,60,0.18)_22%,transparent_45%),radial-gradient(circle_at_0%_100%,rgba(96,165,250,0.35),transparent_45%)]"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]"
                  aria-hidden
                />
                <div className="relative">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-display text-[14px] font-semibold text-amber-200">
                    <span className="relative flex h-2 w-2" aria-hidden>
                      <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-70 motion-safe:animate-ping" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                    </span>
                    {t(lang, 'home.badge')}
                  </span>
                  <h1 className="mt-3 text-balance text-[34px] leading-[1.1] text-white">{t(lang, 'home.title')}</h1>
                  <p className="mx-auto mt-2 max-w-[32ch] text-balance text-[17px] leading-snug text-blue-100">{t(lang, 'home.subtitle')}</p>
                  <div className="mt-5">
                    <LanguagePicker lang={lang} onChange={setLang} tone="dark" />
                  </div>
                  <div className="relative mt-7">
                    {flow.phase === 'idle' && <OrbitChips lang={lang} />}
                    {dock}
                  </div>
                  {flow.phase === 'listening' && <p className="mt-2 text-[16px] font-semibold text-red-200">{t(lang, 'home.listening')}</p>}
                  <div className="mt-5">
                    <TrustChips lang={lang} tone="dark" />
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-3">
                <SampleButton lang={lang} running={demo !== null} onClick={() => void runSample(lang)} onStop={stopSample} />
                <a
                  href="tel:1930"
                  data-testid="home-call-1930"
                  className="flex min-h-[96px] flex-col justify-between rounded-3xl bg-gradient-to-br from-danger-600 to-danger-700 p-4 text-white shadow-card transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-danger-600/30"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20" aria-hidden>
                    <PhoneIcon size={20} />
                  </span>
                  <span className="text-left font-display text-[18px] font-semibold leading-tight">{t(lang, 'home.callNow')}</span>
                </a>
              </div>

              <figure className="relative rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4 pl-12 shadow-sm">
                <span className="absolute left-4 top-3 font-display text-[44px] leading-none text-brand-500/40" aria-hidden>
                  &ldquo;
                </span>
                <figcaption className="font-display text-[14px] font-semibold text-brand-700">{t(lang, 'home.tryHint')}</figcaption>
                <blockquote className="mt-0.5 text-[17px] leading-snug text-navy-900">{t(lang, 'home.example').replace(/[\u201C\u201D]/g, '')}</blockquote>
              </figure>

              <HowItWorks lang={lang} />

              <p className="flex items-start gap-2 rounded-2xl border border-warn-500/30 bg-warn-50 px-4 py-3 text-[15px] leading-snug text-navy-900">
                <AlertIcon size={18} className="mt-0.5 shrink-0 text-warn-700" />
                {t(lang, 'home.urgent')}
              </p>

              <PrivacyNote lang={lang} onDelete={() => { storage.clearAll(); setAck(''); }} />
              <AiStatus lang={lang} available={aiAvailable} on={aiOn} setOn={setAiOn} />
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4" data-testid="chat">
              <div className="-mb-2 flex justify-end">
                <button
                  type="button"
                  data-testid="chat-restart"
                  onClick={() => {
                    if (window.confirm(`${t(lang, 'btn.startOver')}?`)) reset();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-slate-700 hover:bg-white hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  <RestartIcon size={16} /> {t(lang, 'btn.startOver')}
                </button>
              </div>
              <FieldChecklist lang={lang} fields={flow.fields} skipped={flow.skipped} asking={flow.asking} lastFilled={flow.lastFilled} />
              {demo && (
                <div className="flex justify-center">
                  <SampleButton lang={lang} running variant="pill" onClick={() => undefined} onStop={stopSample} />
                </div>
              )}
              <div className="flex flex-col gap-3" role="log" aria-label="Saathi" data-testid="messages">
                {flow.messages.map((m) => (
                  <ChatBubble key={m.id} message={m} lang={lang} onReplay={m.role === 'assistant' ? (txt) => speak(txt, SPEECH_LOCALE[lang]) : undefined} />
                ))}
                {flow.phase === 'extracting' && <TypingBubble lang={lang} />}
                <div ref={chatEnd} />
              </div>
              <div className="sticky bottom-0 -mx-4 -mb-4 mt-auto rounded-t-3xl border-t border-slate-200 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(11,31,58,0.08)] backdrop-blur lg:rounded-b-[28px]">{dock}</div>
            </div>
          )}
        </main>
        </div>
      </div>
    </div>
  );
}

/** Decorative chips around the mic: the details Saathi will pick out of what you say. */
function OrbitChips({ lang }: { lang: Lang }) {
  const chips: Array<[string, typeof RupeeIcon, string, string]> = [
    [t(lang, 'fields.amount'), RupeeIcon, 'left-0 top-1 -rotate-6 text-ok-700', '0s'],
    [t(lang, 'fields.bank'), BankIcon, 'right-0 top-4 rotate-6 text-brand-700', '0.6s'],
    ['UTR', HashIcon, 'left-1 top-[104px] rotate-3 text-warn-700', '1.2s'],
    [t(lang, 'fields.time'), ClockIcon, 'right-1 top-[110px] -rotate-3 text-danger-700', '1.8s'],
  ];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-40 max-[369px]:hidden" aria-hidden>
      {chips.map(([label, Icon, pos, delay]) => (
        <span
          key={label}
          className={`absolute inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 font-display text-[13px] font-semibold shadow-md motion-safe:animate-float ${pos}`}
          style={{ animationDelay: delay }}
        >
          <Icon size={14} />
          <span className="text-navy-900">{label}</span>
        </span>
      ))}
    </div>
  );
}

function AiStatus({ lang, available, on, setOn }: { lang: Lang; available: boolean | null; on: boolean; setOn: (v: boolean) => void }) {
  if (available === null) return null;
  if (!available) {
    return (
      <p className="flex items-center justify-center gap-2 text-sm text-slate-700" data-testid="ai-status">
        <SparkIcon size={16} /> {t(lang, 'ai.notSet')}
      </p>
    );
  }
  return (
    <label className="flex min-h-[44px] items-center justify-center gap-2 text-sm text-slate-700" data-testid="ai-status">
      <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-5 w-5 accent-blue-700" />
      {t(lang, 'ai.toggle')}
    </label>
  );
}
