import type { AssistState } from './assist/state';
import type { FlowState } from './flow';
import type { Lang } from './types';
import { LANGS } from './types';

/** localStorage only. Nothing is ever sent to a server. All access is wrapped so private mode / quota errors never break the app. */

export const KEYS = {
  lang: 'saathi.lang',
  ack: 'saathi.ack',
  state: 'saathi.state',
  steps: 'saathi.steps',
  sound: 'saathi.sound',
  scale: 'saathi.scale',
  ai: 'saathi.ai',
  assist: 'saathi.assist',
  mode: 'saathi.mode',
  theme: 'saathi.theme',
} as const;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function store(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

let backend: StorageLike | undefined;
/** For tests. */
export function setBackend(s: StorageLike | undefined): void {
  backend = s;
}
const get = (): StorageLike | undefined => backend ?? store();

export function read(key: string): string | null {
  try {
    return get()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function write(key: string, value: string): boolean {
  try {
    get()?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function remove(key: string): void {
  try {
    get()?.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function loadLang(fallback: Lang = 'hi'): Lang {
  const v = read(KEYS.lang);
  return LANGS.includes(v as Lang) ? (v as Lang) : fallback;
}

export const saveLang = (l: Lang): boolean => write(KEYS.lang, l);

export function loadAck(): string {
  return read(KEYS.ack) ?? '';
}

export function saveAck(ack: string): boolean {
  const clean = ack.replace(/[^\w\- /]/g, '').trim().slice(0, 40);
  if (!clean) {
    remove(KEYS.ack);
    return true;
  }
  return write(KEYS.ack, clean);
}

export function loadSteps(): boolean[] {
  try {
    const v = JSON.parse(read(KEYS.steps) ?? '[]');
    return Array.isArray(v) ? v.map(Boolean) : [];
  } catch {
    return [];
  }
}

export const saveSteps = (s: boolean[]): boolean => write(KEYS.steps, JSON.stringify(s));

export function loadSound(): boolean {
  return read(KEYS.sound) !== 'off';
}

export const saveSound = (on: boolean): boolean => write(KEYS.sound, on ? 'on' : 'off');

/** Server LLM for the chat: on by default (only used when the server has a key). */
export function loadAi(): boolean {
  return read(KEYS.ai) !== 'off';
}

export const saveAi = (on: boolean): boolean => write(KEYS.ai, on ? 'on' : 'off');

export function loadScale(): number {
  const v = Number(read(KEYS.scale));
  return v >= 1 && v <= 1.5 ? v : 1;
}

export const saveScale = (v: number): boolean => write(KEYS.scale, String(v));

const TRANSIENT = new Set(['listening', 'extracting']);

/**
 * Any started conversation is persisted (on this device only), so an accidental reload, a phone call
 * or Android discarding the tab never makes a panicked victim start again. Transient phases
 * (mic open, parsing) are saved as the phase they return to.
 */
export function saveFlow(state: FlowState): boolean {
  if (state.messages.length === 0) return false;
  const stable: FlowState = TRANSIENT.has(state.phase) ? { ...state, phase: state.resume } : state;
  return write(KEYS.state, JSON.stringify({ v: 1, state: stable }));
}

export function loadFlow(): FlowState | undefined {
  try {
    const raw = read(KEYS.state);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { v?: number; state?: FlowState };
    const s = parsed.state;
    if (parsed.v !== 1 || !s || typeof s !== 'object' || !Array.isArray(s.messages) || typeof s.fields !== 'object' || !s.fields) return undefined;
    if (s.messages.length === 0) return undefined;
    const phase = TRANSIENT.has(s.phase) ? s.resume : s.phase;
    return { ...s, phase, skipped: Array.isArray(s.skipped) ? s.skipped : [], lastFilled: [] };
  } catch {
    return undefined;
  }
}

/** Forgets the current complaint and everything tied to it (ack number, follow-up ticks). */
export function clearComplaint(): void {
  for (const k of [KEYS.ack, KEYS.state, KEYS.steps]) remove(k);
}

/** The open-ended assistant chat (masked text only), kept on this device so a reload never loses it. */
export function saveAssist(state: AssistState): boolean {
  if (state.messages.length === 0) {
    remove(KEYS.assist);
    return false;
  }
  return write(KEYS.assist, JSON.stringify({ v: 1, state: { ...state, messages: state.messages.slice(-40) } }));
}

export function loadAssist(): AssistState | undefined {
  try {
    const raw = read(KEYS.assist);
    if (!raw) return undefined;
    const p = JSON.parse(raw) as { v?: number; state?: AssistState };
    const s = p.state;
    if (p.v !== 1 || !s || !Array.isArray(s.messages) || !Array.isArray(s.sent) || !s.details) return undefined;
    return s;
  } catch {
    return undefined;
  }
}

export type Theme = 'system' | 'light' | 'dark';
export function loadTheme(): Theme {
  const v = read(KEYS.theme);
  return v === 'light' || v === 'dark' ? v : 'system';
}
export const saveTheme = (t: Theme): boolean => write(KEYS.theme, t);

export type Mode = 'assist' | 'complaint';
export function loadMode(): Mode {
  return read(KEYS.mode) === 'complaint' ? 'complaint' : 'assist';
}
export const saveMode = (m: Mode): boolean => write(KEYS.mode, m);

/** Deletes everything personal. Language and sound preferences are kept. */
export function clearAll(): void {
  clearComplaint();
  remove(KEYS.assist);
  remove(KEYS.mode);
}
