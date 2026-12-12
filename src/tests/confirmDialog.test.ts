import { describe, expect, it } from 'vitest';
import { splitQuestion } from '../components/ConfirmDialog';

describe('splitQuestion (confirm sheet title + description from one translated string)', () => {
  it('splits at the first question mark', () => {
    expect(splitQuestion('Start a new conversation? This chat will be deleted from this phone.')).toEqual({
      title: 'Start a new conversation?',
      body: 'This chat will be deleted from this phone.',
    });
  });
  it('works for Indic scripts', () => {
    expect(splitQuestion('కొత్త సంభాషణ మొదలుపెట్టాలా? ఈ చాట్ ఈ ఫోన్ నుంచి తొలగిపోతుంది.')).toEqual({
      title: 'కొత్త సంభాషణ మొదలుపెట్టాలా?',
      body: 'ఈ చాట్ ఈ ఫోన్ నుంచి తొలగిపోతుంది.',
    });
  });
  it('keeps text with no question, or a question only at the end, as a title', () => {
    expect(splitQuestion('Delete everything.')).toEqual({ title: 'Delete everything.', body: '' });
    expect(splitQuestion('Start over? ')).toEqual({ title: 'Start over?', body: '' });
  });
});
