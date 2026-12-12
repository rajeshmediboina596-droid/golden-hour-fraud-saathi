/**
 * Assistant conversation state: types and helpers that are cheap to load.
 * The engine and its 50+ playbooks (./index) are loaded lazily after first paint.
 */
import type { QuestionId } from '../../data/playbooks/questions';
import type { StepId } from '../../data/playbooks/steps';
import type { Lang } from '../types';
import type { Details } from './details';

export interface AssistReply {
  /** everything, as one plain string (spoken aloud, and used to guarantee no repeats) */
  text: string;
  intro: string[];
  steps: string[];
  question?: string;
  channels: string;
  note: string;
  /** offer the structured 1930 complaint builder */
  offerComplaint: boolean;
  playbooks: string[];
  danger: boolean;
  lang: Lang;
  source: 'offline' | 'ai';
}

export interface AssistMessage {
  id: number;
  role: 'user' | 'assistant';
  /** user text is stored masked */
  text: string;
  reply?: AssistReply;
}

export interface AssistState {
  messages: AssistMessage[];
  /** playbooks in play, most urgent first */
  active: string[];
  given: StepId[];
  asked: QuestionId[];
  details: Details;
  /** every reply text sent so far (no repeats) */
  sent: string[];
  turn: number;
  triage: number;
  offered: boolean;
  /** any money-related problem seen in this conversation */
  financial: boolean;
  /** the question our last reply asked, so a "yes" / "no" / "haan" can be read as its answer */
  lastQ?: QuestionId;
}

export const initialAssist = (): AssistState => ({
  messages: [],
  active: [],
  given: [],
  asked: [],
  details: { fields: {}, apps: [], masked: 0 },
  sent: [],
  turn: 0,
  triage: 0,
  offered: false,
  financial: false,
});

/** The person's own messages, joined: the seed for the structured complaint builder. */
export function storyForComplaint(state: AssistState): string {
  return state.messages
    .filter((m) => m.role === 'user')
    .map((m) => m.text)
    .join('. ')
    .slice(0, 1500);
}
