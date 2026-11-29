import { lazy, Suspense, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ChatBubble, messageText, TypingBubble } from './components/ChatBubble';
import { ComposerDock } from './components/ComposerDock';
import { FieldChecklist } from './components/FieldChecklist';
import { AlertIcon, BackIcon, BankIcon, ClockIcon, HashIcon, MuteIcon, PhoneIcon, RestartIcon, RupeeIcon, ShieldIcon, SparkIcon, SpeakerIcon } from './components/Icons';
import { HowItWorks } from './components/HowItWorks';
import { TextSizeToggle } from './components/TextSizeToggle';
import { ThemeToggle } from './components/ThemeToggle';
import { TrustChips } from './components/TrustChips';
import { LanguagePicker } from './components/LanguagePicker';
import type { MicState } from './components/MicButton';
import { PrivacyNote } from './components/PrivacyNote';
import { ProgressStrip } from './components/ProgressStrip';
import { SampleButton } from './components/SampleButton';
import { ProblemCard, SidePanel } from './components/SidePanel';
import { StepIndicator } from './components/StepIndicator';
import { TrustBanner } from './components/TrustBanner';
import { AssistBubble, ModeBadge, spokenText, UserBubble } from './components/AssistBubble';
import { askChat, buildChatRequest } from './lib/ai';
import { initialAssist, storyForComplaint, type AssistState } from './lib/assist/state';
import { buildAssistRequest, streamAssist } from './lib/assist/ai';
import { initialState, reducer, type FlowState } from './lib/flow';
import { t } from './lib/i18n';
import { SAMPLES } from './lib/samples';
import { isRecognitionSupported, isRecorderSupported, listen, listenServer, setServerVoice, speak, stopSpeaking, type Listening, type MicError } from './lib/speech';
import * as storage from './lib/storage';
import { LANGS, SPEECH_LOCALE, type AskField, type Fields, type Lang } from './lib/types';

const params = new URLSearchParams(window.location.search);
const DEMO_HOOK = params.get('demo') === '1';
const FAST = params.get('fast') === '1';
const MUTE = params.get('mute') === '1' || FAST;
const AUTO_SAMPLE = params.get('sample') as Lang | null;
/** ?tool=complaint opens the structured complaint builder directly (tests, deep links) */
const TOOL_COMPLAINT = params.get('tool') === 'complaint';

/** The offline assistant (engine + 50+ playbooks in four languages) loads after first paint. */
const loadEngine = () => import('./lib/assist');
/** The result screen (complaint, call script, bank letter) is not needed for first paint either. */
const loadResult = () => import('./components/ResultScreen');
const ResultScreen = lazy(() => loadResult().then((m) => ({ default: m.ResultScreen })));

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, FAST ? Math.min(ms, 40) : ms));

function initFlow(): FlowState {
  return storage.loadFlow() ?? initialState;
}

/** Free-form chat is the default; the complaint builder opens when asked for, or to resume one. */
function initMode(): storage.Mode {
  if (TOOL_COMPLAINT || AUTO_SAMPLE) return 'complaint';
  return storage.loadMode() === 'complaint' && storage.loadFlow() ? 'complaint' : 'assist';
}

type AssistPhase = 'idle' | 'listening' | 'thinking';

export default function App() {
  const [lang, setLangState] = useState<Lang>(() => (AUTO_SAMPLE && LANGS.includes(AUTO_SAMPLE) ? AUTO_SAMPLE : storage.loadLang('hi')));
  const [sound, setSound] = useState(() => storage.loadSound() && !MUTE);
  const [scale, setScale] = useState(storage.loadScale);
  const [flow, dispatch] = useReducer(reducer, undefined, initFlow);
  const [micError, setMicError] = useState<MicError | undefined>();
  const [partial, setPartial] = useState('');
  const [draft, setDraft] = useState('');
  const [typingOpen, setTypingOpen] = useState(DEMO_HOOK || !navigator.onLine);
  const [demo, setDemo] = useState<Lang | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  // Use the server LLM for the chat whenever a key is configured; the person can switch it off.
  const [aiOn, setAiOnState] = useState(storage.loadAi);
  const setAiOn = (on: boolean) => {
    setAiOnState(on);
    storage.saveAi(on);
  };
  // Sarvam speech-to-text on the server (only when SARVAM_API_KEY is set); else the browser recognizer
  const [sttAvailable, setSttAvailable] = useState(false);
  // Sarvam voice (bulbul) and translation (mayura), also only with SARVAM_API_KEY
  const [ttsAvailable, setTtsAvailable] = useState(false);
  const [translateAvailable, setTranslateAvailable] = useState(false);
  const [mode, setModeState] = useState<storage.Mode>(initMode);
  const setMode = (m: storage.Mode) => {
    setModeState(m);
    storage.saveMode(m);
  };
  const [assist, setAssist] = useState<AssistState>(() => storage.loadAssist() ?? initialAssist());
  const assistRef = useRef(assist);
  assistRef.current = assist;
  const [assistPhase, setAssistPhase] = useState<AssistPhase>('idle');
  const [pendingUser, setPendingUser] = useState('');
  const [streamText, setStreamText] = useState('');
  const assistToken = useRef(0);
  const [ack, setAck] = useState(storage.loadAck);
  // audio only leaves the phone when the person keeps AI assist switched on
  const useServerStt = sttAvailable && aiOn && isRecorderSupported();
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
  /** bumped on reset so a late LLM answer can't land in a fresh conversation */
  const turnToken = useRef(0);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const checklistRef = useRef<HTMLDivElement>(null);
  // the header shows a compact progress strip once the checklist has scrolled out of view
  const [checklistInView, setChecklistInView] = useState(true);
  const inChat = flow.messages.length > 0 && flow.phase !== 'result';
  useEffect(() => {
    const el = checklistRef.current;
    if (!inChat || !el || typeof IntersectionObserver === 'undefined') {
      setChecklistInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setChecklistInView(e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [inChat]);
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
      .then((j: { aiAvailable?: boolean; sttAvailable?: boolean; ttsAvailable?: boolean; translateAvailable?: boolean }) => {
        if (!alive) return;
        setAiAvailable(Boolean(j.aiAvailable));
        setSttAvailable(Boolean(j.sttAvailable));
        setTtsAvailable(Boolean(j.ttsAvailable));
        setTranslateAvailable(Boolean(j.translateAvailable));
      })
      .catch(() => alive && setAiAvailable(false));
    return () => {
      alive = false;
    };
  }, []);

  // fetch the offline engine once the page is idle, so the first reply is instant (and works offline later)
  // (a few seconds after load: it must never compete with the first screen on a slow network)
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const go = () => {
      void loadEngine();
      void loadResult();
    };
    const t = window.setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 4000 }) : go()), FAST ? 0 : 4000);
    return () => window.clearTimeout(t);
  }, []);

  // Sarvam's voice reads replies when the key is set and AI assist is on; else the browser voice.
  useEffect(() => {
    setServerVoice(ttsAvailable && aiOn);
  }, [ttsAvailable, aiOn]);

  useEffect(() => {
    storage.saveAssist(assist);
  }, [assist]);

  // Speak each new assistant reply in the chat (voice-first), never while the mic is open.
  const assistSpoken = useRef(assist.messages.at(-1)?.id ?? 0);
  useEffect(() => {
    const m = assist.messages.at(-1);
    if (!m || m.id <= assistSpoken.current) return;
    assistSpoken.current = m.id;
    if (m.role === 'assistant' && m.reply && sound && mode === 'assist') speak(spokenText(m.reply), SPEECH_LOCALE[m.reply.lang]);
  }, [assist.messages, sound, mode]);

  // Persist the conversation (this device only) so a reload or a phone call never loses it.
  // A running "Try a sample" demo is not the person's own complaint: only its finished result is kept.
  useEffect(() => {
    if (flow.messages.length > 0 && demo === null) storage.saveFlow(flow);
  }, [flow, demo]);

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
    if (flow.phase !== 'result') return;
    window.scrollTo({ top: 0 });
    // the screen may still be loading its chunk: focus the heading as soon as it exists
    let tries = 0;
    const focus = () => {
      if (resultHeading.current) resultHeading.current.focus();
      else if (tries++ < 60) window.requestAnimationFrame(focus);
    };
    focus();
  }, [flow.phase]);
  useEffect(() => {
    if (flow.phase === 'result' || flow.messages.length === 0) return;
    // scroll to the very bottom so the newest message sits just above the sticky dock
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [flow.messages.length, flow.phase]);

  const submit = useCallback((text: string) => {
    dispatch({ type: 'BEGIN_PROCESSING' });
    const now = new Date();
    const token = turnToken.current;
    const { on, available } = aiRef.current;
    if (on && available) {
      // Real LLM turn: it reads the masked text, fills gaps and writes the reply. The typing bubble
      // shows meanwhile; on any failure or timeout the on-device parser and canned lines take over.
      const l = langRef.current;
      const req = buildChatRequest(flowRef.current, text, l, (m) => messageText(m, l));
      void askChat(req).then((ai) => {
        if (turnToken.current === token) dispatch({ type: 'USER_INPUT', text, now, ai });
      });
      return;
    }
    window.setTimeout(() => {
      if (turnToken.current === token) dispatch({ type: 'USER_INPUT', text, now });
    }, FAST ? 0 : 450);
  }, []);

  /** One assistant turn: AI mode streams from the server; offline (or on any failure) the playbooks answer. */
  const submitAssist = useCallback((raw: string) => {
    const text = raw.trim();
    if (!text) return;
    const token = ++assistToken.current;
    const l = langRef.current;
    setAssistPhase('thinking');
    setPendingUser(text);
    setStreamText('');
    const finish = (next: AssistState) => {
      if (assistToken.current !== token) return;
      setAssist(next);
      setPendingUser('');
      setStreamText('');
      setAssistPhase('idle');
    };
    const { on, available } = aiRef.current;
    if (on && available) {
      const before = assistRef.current;
      void loadEngine().then(({ classify, recordAiTurn, respond }) => {
        const cls = classify(text);
        const context = cls.playbooks.length ? `likely: ${cls.playbooks.map((p) => p.title[0]).join('; ')}${cls.danger ? '; possible danger' : ''}` : undefined;
        return streamAssist(buildAssistRequest(before, text, l, context), (soFar) => {
          if (assistToken.current === token) setStreamText(soFar);
        }).then((reply) => finish(reply ? recordAiTurn(before, text, reply, l) : respond(before, text, l)));
      });
      return;
    }
    void Promise.all([loadEngine(), new Promise((r) => window.setTimeout(r, FAST ? 0 : 350))]).then(([{ respond }]) => finish(respond(assistRef.current, text, l)));
  }, []);

  const resetAssist = () => {
    assistToken.current++;
    stopSpeaking();
    setAssist(initialAssist());
    setPendingUser('');
    setStreamText('');
    setAssistPhase('idle');
    setDraft('');
  };

  /** "Prepare my complaint": hand the person's own words to the structured complaint builder. */
  const openComplaint = (seed?: string) => {
    stopSpeaking();
    demoToken.current++;
    turnToken.current++;
    setDemo(null);
    storage.clearComplaint();
    setAck('');
    dispatch({ type: 'RESET' });
    spokenRef.current = 0;
    setMode('complaint');
    if (seed) window.setTimeout(() => submit(seed), 0);
  };

  const stopMic = () => listenRef.current?.stop();

  /** Starting over deletes the saved complaint and its ack number, so ask first. */
  const confirmReset = () => {
    if (window.confirm(t(lang, ack ? 'confirm.reset' : 'confirm.resetNoAck'))) reset();
  };

  const onAssistMic = () => {
    if (assistPhase === 'listening') {
      stopMic();
      return;
    }
    stopSpeaking();
    navigator.vibrate?.(25);
    setMicError(undefined);
    setPartial('');
    setAssistPhase('listening');
    listenRef.current = (useServerStt ? listenServer : listen)({
      lang,
      locale: SPEECH_LOCALE[lang],
      onPartial: setPartial,
      onFinal: (text) => {
        setPartial('');
        listenRef.current = undefined;
        submitAssist(text);
      },
      onError: (code) => {
        listenRef.current = undefined;
        setAssistPhase('idle');
        setPartial('');
        setMicError(code);
        if (code === 'not-allowed' || code === 'unsupported' || code === 'network') setTypingOpen(true);
      },
    });
    if (!listenRef.current) setAssistPhase('idle');
  };

  const onMic = () => {
    if (mode === 'assist') {
      onAssistMic();
      return;
    }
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
    turnToken.current++;
    setDemo(null);
    listenRef.current?.abort();
    stopSpeaking();
    storage.clearComplaint();
    setAck('');
    setDraft('');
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
      setModeState('complaint');
      storage.saveMode('complaint');
      listenRef.current?.abort();
      turnToken.current++;
      storage.remove(storage.KEYS.state); // a reload mid-demo starts fresh instead of a half-finished sample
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
        // up to ~12 s: an LLM turn can take a few seconds
        for (let i = 0; i < 480 && alive(); i++) {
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
        // feed() drives the structured complaint builder (it opens it first); ask() drives the chat
        feed: (text: string) => {
          setModeState('complaint');
          submit(text);
        },
        ask: (text: string) => {
          setModeState('assist');
          submitAssist(text);
        },
        assist: () => assistRef.current,
        state: () => flowRef.current,
        sample: (l: Lang) => runSample(l),
      };
    }
  }, [runSample, submit, submitAssist]);

  const inAssist = mode === 'assist';
  const micState: MicState = inAssist
    ? assistPhase === 'listening'
      ? 'listening'
      : assistPhase === 'thinking'
        ? 'processing'
        : micError && micError !== 'no-speech'
          ? 'error'
          : 'idle'
    : flow.phase === 'listening'
      ? 'listening'
      : flow.phase === 'extracting'
        ? 'processing'
        : micError && micError !== 'no-speech'
          ? 'error'
          : 'idle';
  const assistHome = assist.messages.length === 0 && assistPhase !== 'thinking';
  const isHome = inAssist ? assistHome : flow.messages.length === 0 && (flow.phase === 'idle' || flow.phase === 'listening' || flow.phase === 'extracting');
  // the composer only needs a phase from the chat: idle / listening / processing
  const assistFlow: FlowState = { ...initialState, phase: assistPhase === 'listening' ? 'listening' : assistPhase === 'thinking' ? 'extracting' : 'idle' };
  const lastReply = [...assist.messages].reverse().find((m) => m.role === 'assistant');
  const step: 0 | 1 | 2 = flow.phase === 'result' ? 2 : flow.phase === 'review' ? 1 : 0;
  const lastAssistant = [...flow.messages].reverse().find((m) => m.role === 'assistant');
  const showStrip = !isHome && flow.phase !== 'result' && !checklistInView;

  const dock = (
    <ComposerDock
      lang={lang}
      flow={inAssist ? assistFlow : flow}
      micState={micState}
      micSupported={micSupported}
      micError={micError}
      partial={partial}
      draft={draft}
      setDraft={setDraft}
      typingOpen={typingOpen}
      setTypingOpen={setTypingOpen}
      demo={demo !== null}
      onMic={onMic}
      onSubmit={inAssist ? submitAssist : submit}
      onChip={onChip}
      onSkip={(label) => dispatch({ type: 'SKIP', label })}
      onPrepare={() => dispatch({ type: 'CONFIRM' })}
      size={isHome ? 'lg' : 'md'}
      tone={isHome ? 'dark' : 'light'}
    />
  );

  return (
    <div className="app-shell flex min-h-screen flex-col bg-[#F3F2EF] lg:bg-[radial-gradient(circle_at_100%_0%,rgba(135,72,45,0.10),transparent_40%),#EEEDE9]">
        {/* one full-width header on every screen size; below it a single column on phones, two columns on desktop */}
        <header className="sticky top-0 z-30 bg-gradient-to-r from-ink-900 to-ink-800 text-white shadow-md">
          <div className="mx-auto flex w-full max-w-[480px] items-center gap-1 px-4 py-3 min-[390px]:gap-2 md:max-w-[560px] lg:max-w-6xl lg:px-8">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-inner min-[390px]:h-10 min-[390px]:w-10" aria-hidden>
            <ShieldIcon size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[20px] font-semibold leading-none min-[390px]:text-[22px]">Saathi</p>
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
          </div>
          {showStrip && (
            <div className="mx-auto w-full max-w-[480px] md:max-w-[560px] lg:max-w-6xl lg:px-4">
            <ProgressStrip
              lang={lang}
              fields={flow.fields}
              skipped={flow.skipped}
              asking={flow.asking}
              onOpen={() => checklistRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })}
            />
            </div>
          )}
        </header>
      <div className="mx-auto flex w-full max-w-[480px] flex-1 md:max-w-[560px] lg:max-w-6xl lg:gap-12 lg:px-8">
      <SidePanel lang={lang} />
      <div className="app-frame relative flex min-w-0 flex-1 flex-col lg:w-[520px] lg:flex-none lg:pt-6">
        {/* everything below the header grows with the text-size control */}
        <div className="flex flex-1 flex-col" style={scale !== 1 ? { zoom: scale } : undefined} data-scale={scale}>
        <TrustBanner lang={lang} scale={scale} />
        {!online && (
          <p role="status" data-testid="offline-banner" className="flex items-start gap-2 border-b border-warn-500/40 bg-warn-50 px-4 py-2 text-[15px] leading-snug text-ink-900">
            <AlertIcon size={18} className="mt-0.5 shrink-0 text-warn-700" />
            {t(lang, 'net.offline')}
          </p>
        )}
        {/* on the home screen the hero and "How it works" explain the steps; keep the mic above the fold */}
        {!isHome && !inAssist && <StepIndicator lang={lang} step={step} />}
        {!isHome && (
          <div className="px-4 pt-3">
            <ModeBadge lang={lang} aiAvailable={aiAvailable} aiOn={aiOn} />
          </div>
        )}
        {!inAssist && (
          <div className="px-4 pt-2">
            <button
              type="button"
              data-testid="back-to-chat"
              onClick={() => {
                stopSpeaking();
                setMode('assist');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-brand-700 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              <BackIcon size={16} /> {t(lang, 'assist.backToChat')}
            </button>
          </div>
        )}

        {/* Screen-reader announcement of the assistant's latest line */}
        <div className="sr-only" aria-live="polite" aria-atomic="true" data-testid="live-region">
          {inAssist ? (lastReply && assistPhase === 'idle' ? lastReply.text : '') : lastAssistant ? messageText(lastAssistant, lang) : ''}
        </div>

        <main className="flex flex-1 flex-col px-4 py-4">
          {inAssist && !assistHome ? (
            <div className="flex flex-1 flex-col gap-4" data-testid="assist-chat">
              <div className="-mb-2 flex justify-end">
                <button
                  type="button"
                  data-testid="assist-restart"
                  onClick={() => {
                    if (window.confirm(t(lang, 'assist.confirmReset'))) resetAssist();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-slate-700 hover:bg-white hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  <RestartIcon size={16} /> {t(lang, 'assist.startOver')}
                </button>
              </div>
              <div className="flex flex-col gap-3" role="log" aria-label="Saathi" data-testid="assist-messages">
                {assist.messages.map((m) => (
                  <AssistBubble
                    key={m.id}
                    message={m}
                    lang={lang}
                    onReplay={(txt, l) => speak(txt, SPEECH_LOCALE[l])}
                    showPrepare={m.role === 'assistant' && m.id === lastReply?.id && assist.financial && assistPhase === 'idle'}
                    onPrepare={() => openComplaint(storyForComplaint(assist))}
                  />
                ))}
                {pendingUser && <UserBubble text={pendingUser} />}
                {assistPhase === 'thinking' &&
                  (streamText ? (
                    <AssistBubble message={{ id: -1, role: 'assistant', text: streamText }} lang={lang} streaming />
                  ) : (
                    <TypingBubble lang={lang} />
                  ))}
                <div ref={chatEnd} />
              </div>
              <div className="sticky bottom-0 -mx-4 -mb-4 mt-auto rounded-t-3xl border-t border-slate-200 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(24,25,26,0.08)] backdrop-blur md:bottom-4 md:mx-0 md:mb-0 md:rounded-3xl md:border">{dock}</div>
            </div>
          ) : flow.phase === 'result' ? (
            <Suspense fallback={<p className="py-10 text-center text-slate-700" role="status">…</p>}>
            <ResultScreen
              ref={resultHeading}
              lang={lang}
              flow={flow}
              ack={ack}
              onAckChange={setAck}
              onEdit={(patch) => dispatch({ type: 'EDIT', patch })}
              onBack={() => dispatch({ type: 'BACK' })}
              onReset={confirmReset}
              scale={scale}
              translate={translateAvailable && aiOn}
            />
            </Suspense>
          ) : isHome ? (
            <div className="flex flex-1 flex-col gap-5" data-testid="home">
              {/* phones and tablets: say why Saathi exists before anything else (desktop shows this in the side panel) */}
              <ProblemCard lang={lang} scale={scale} />
              {/* the hero (title, big mic) is already large: it stays at 1x when the text-size control is raised, so the mic stays on the first screen */}
              <section
                className="relative overflow-hidden rounded-[28px] bg-ink-900 px-4 pb-5 pt-5 text-center text-white shadow-[0_24px_48px_-20px_rgba(24,25,26,0.55)]"
                style={scale !== 1 ? { zoom: 1 / scale } : undefined}
              >
                {/* "golden hour" sun glow + a cool glow below (gradients, not blur filters: cheap to paint on slow phones) */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_0%,rgba(232,150,80,0.42)_0%,rgba(135,72,45,0.30)_28%,transparent_58%),radial-gradient(circle_at_0%_100%,rgba(135,72,45,0.28),transparent_50%)]"
                  aria-hidden
                />
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]"
                  aria-hidden
                />
                <div className="relative">
                  <h1 className="text-balance text-[30px] leading-[1.1] text-white min-[400px]:text-[34px]">{t(lang, 'home.title')}</h1>
                  {/* phones and tablets: the "Why Saathi?" card above already explains this, and the mic must stay on the first screen */}
                  <p className="mx-auto mt-2 hidden max-w-[32ch] text-balance text-[17px] leading-snug text-stone-300 lg:block">{t(lang, inAssist ? 'assist.subtitle' : 'home.subtitle')}</p>
                  <p className="mt-3 inline-flex items-center gap-2 text-[15px] font-semibold text-amber-200" data-testid="golden-hour">
                    <span className="relative flex h-2 w-2" aria-hidden>
                      <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-70 motion-safe:animate-ping" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                    </span>
                    {t(lang, 'home.badge')}
                  </p>
                  <div className="mt-4">
                    <LanguagePicker lang={lang} onChange={setLang} tone="dark" />
                  </div>
                  <div className="relative mt-5">
                    {!inAssist && flow.phase === 'idle' && <OrbitChips lang={lang} />}
                    {dock}
                  </div>
                  {micState === 'listening' && <p className="mt-2 text-[16px] font-semibold text-red-200">{t(lang, 'home.listening')}</p>}
                  <div className="mt-5">
                    <TrustChips lang={lang} tone="dark" />
                  </div>
                  <div className="mt-3">
                    <ModeBadge lang={lang} aiAvailable={aiAvailable} aiOn={aiOn} />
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
                <blockquote className="mt-0.5 text-[17px] leading-snug text-ink-900">{t(lang, 'home.example').replace(/[\u201C\u201D]/g, '')}</blockquote>
              </figure>

              {/* desktop: the side panel already explains the steps */}
              <div className="lg:hidden">
                <HowItWorks lang={lang} />
              </div>

              <p className="flex items-start gap-2 rounded-2xl border border-warn-500/30 bg-warn-50 px-4 py-3 text-[15px] leading-snug text-ink-900">
                <AlertIcon size={18} className="mt-0.5 shrink-0 text-warn-700" />
                {t(lang, 'home.urgent')}
              </p>

              <PrivacyNote lang={lang} aiOn={Boolean(aiAvailable && aiOn)} sarvamOn={Boolean(ttsAvailable && aiOn)} onDelete={() => { storage.clearAll(); setAck(''); resetAssist(); }} />
              <AiStatus lang={lang} available={aiAvailable} sarvam={ttsAvailable} on={aiOn} setOn={setAiOn} />
              <ThemeToggle lang={lang} />
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4" data-testid="chat">
              <div className="-mb-2 flex justify-end">
                <button
                  type="button"
                  data-testid="chat-restart"
                  onClick={confirmReset}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-slate-700 hover:bg-white hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  <RestartIcon size={16} /> {t(lang, 'btn.startOver')}
                </button>
              </div>
              <div ref={checklistRef} className="scroll-mt-24">
                <FieldChecklist lang={lang} fields={flow.fields} skipped={flow.skipped} asking={flow.asking} lastFilled={flow.lastFilled} />
              </div>
              {demo && (
                <div className="flex justify-center">
                  <SampleButton lang={lang} running variant="pill" onClick={() => undefined} onStop={stopSample} />
                </div>
              )}
              <div className="flex flex-col gap-3" role="log" aria-label="Saathi" data-testid="messages">
                {flow.messages.map((m, i) => (
                  <ChatBubble
                    key={m.id}
                    message={m}
                    lang={lang}
                    grouped={m.role === 'assistant' && flow.messages[i + 1]?.role === 'assistant'}
                    onReplay={m.role === 'assistant' ? (txt) => speak(txt, SPEECH_LOCALE[lang]) : undefined}
                  />
                ))}
                {flow.phase === 'extracting' && <TypingBubble lang={lang} />}
                <div ref={chatEnd} />
              </div>
              <div className="sticky bottom-0 -mx-4 -mb-4 mt-auto rounded-t-3xl border-t border-slate-200 bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(24,25,26,0.08)] backdrop-blur md:bottom-4 md:mx-0 md:mb-0 md:rounded-3xl md:border">{dock}</div>
            </div>
          )}
        </main>
        </div>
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
          <span className="text-ink-900">{label}</span>
        </span>
      ))}
    </div>
  );
}

function AiStatus({ lang, available, sarvam, on, setOn }: { lang: Lang; available: boolean | null; sarvam: boolean; on: boolean; setOn: (v: boolean) => void }) {
  if (available === null) return null;
  const sarvamLine = (
    <p className="flex items-center justify-center gap-2 text-center text-sm text-slate-700" data-testid="sarvam-status" data-on={sarvam ? '1' : '0'}>
      <SpeakerIcon size={16} /> {t(lang, sarvam ? 'sarvam.on' : 'sarvam.notSet')}
    </p>
  );
  if (!available) {
    return (
      <div className="space-y-1">
        <p className="flex items-center justify-center gap-2 text-sm text-slate-700" data-testid="ai-status">
          <SparkIcon size={16} /> {t(lang, 'ai.notSet')}
        </p>
        {sarvamLine}
      </div>
    );
  }
  return (
    <div className="space-y-1">
      <label className="flex min-h-[44px] items-center justify-center gap-2 text-sm text-slate-700" data-testid="ai-status">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} className="h-5 w-5 accent-brand-600" />
        {t(lang, 'ai.toggle')}
      </label>
      {sarvamLine}
    </div>
  );
}
