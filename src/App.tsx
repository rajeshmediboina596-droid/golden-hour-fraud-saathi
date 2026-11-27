import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ChatBubble, messageText } from './components/ChatBubble';
import { ComposerDock } from './components/ComposerDock';
import { FieldChecklist } from './components/FieldChecklist';
import { MuteIcon, PhoneIcon, ShieldIcon, SparkIcon, SpeakerIcon } from './components/Icons';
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
import { isRecognitionSupported, listen, speak, stopSpeaking, type Listening, type MicError } from './lib/speech';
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
  const [flow, dispatch] = useReducer(reducer, undefined, initFlow);
  const [micError, setMicError] = useState<MicError | undefined>();
  const [partial, setPartial] = useState('');
  const [typingOpen, setTypingOpen] = useState(DEMO_HOOK);
  const [demo, setDemo] = useState<Lang | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [aiOn, setAiOn] = useState(false);
  const [ack, setAck] = useState(storage.loadAck);
  const micSupported = useMemo(() => isRecognitionSupported(), []);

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
      .then((j: { aiAvailable?: boolean }) => alive && setAiAvailable(Boolean(j.aiAvailable)))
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
    setMicError(undefined);
    setPartial('');
    dispatch({ type: 'START_LISTENING' });
    listenRef.current = listen({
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
    />
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex lg:items-start lg:justify-center lg:gap-12 lg:px-8">
      <SidePanel lang={lang} />
      <div className="relative mx-auto flex min-h-screen w-full max-w-[480px] flex-col bg-slate-50 lg:my-8 lg:min-h-[calc(100vh-4rem)] lg:rounded-[28px] lg:border lg:border-slate-200 lg:bg-white lg:shadow-2xl">
        <header className="flex items-center gap-3 bg-navy-900 px-4 py-3 text-white lg:rounded-t-[28px]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600" aria-hidden>
            <ShieldIcon size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold leading-tight">Saathi</p>
            <p className="text-xs leading-tight text-brand-100">{t(lang, 'app.tagline')}</p>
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
          <LanguagePicker lang={lang} onChange={setLang} variant="compact" />
        </header>
        <TrustBanner lang={lang} />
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
              <div className="text-center">
                <h1 className="text-[28px] font-bold leading-tight text-navy-900">{t(lang, 'home.title')}</h1>
                <p className="mt-2 text-base text-slate-700">{t(lang, 'home.subtitle')}</p>
              </div>
              <LanguagePicker lang={lang} onChange={setLang} />
              {dock}
              <p className="text-center text-[15px] italic text-slate-700">{t(lang, 'home.example')}</p>
              <div className="flex justify-center">
                <SampleButton lang={lang} running={demo !== null} onClick={() => void runSample(lang)} onStop={stopSample} />
              </div>
              <p className="-mt-3 text-center text-sm text-slate-700">{t(lang, 'home.sampleHint')}</p>
              <div className="rounded-2xl border border-danger-600/25 bg-danger-50 p-4">
                <p className="text-[15px] text-navy-900">{t(lang, 'home.urgent')}</p>
                <a
                  href="tel:1930"
                  data-testid="home-call-1930"
                  className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-danger-600 px-4 font-bold text-white hover:bg-danger-700"
                >
                  <PhoneIcon size={18} /> {t(lang, 'home.callNow')}
                </a>
              </div>
              <PrivacyNote lang={lang} onDelete={() => { storage.clearAll(); setAck(''); }} />
              <AiStatus lang={lang} available={aiAvailable} on={aiOn} setOn={setAiOn} />
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4" data-testid="chat">
              <FieldChecklist lang={lang} fields={flow.fields} skipped={flow.skipped} asking={flow.asking} lastFilled={flow.lastFilled} />
              {demo && (
                <div className="flex justify-center">
                  <SampleButton lang={lang} running onClick={() => undefined} onStop={stopSample} />
                </div>
              )}
              <div className="flex flex-col gap-3" role="log" aria-label="Saathi" data-testid="messages">
                {flow.messages.map((m) => (
                  <ChatBubble key={m.id} message={m} lang={lang} onReplay={m.role === 'assistant' ? (txt) => speak(txt, SPEECH_LOCALE[lang]) : undefined} />
                ))}
                <div ref={chatEnd} />
              </div>
              <div className="sticky bottom-0 -mx-4 -mb-4 mt-auto border-t border-slate-200 bg-white/95 px-4 pb-4 pt-3 backdrop-blur lg:rounded-b-[28px]">{dock}</div>
            </div>
          )}
        </main>
      </div>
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
