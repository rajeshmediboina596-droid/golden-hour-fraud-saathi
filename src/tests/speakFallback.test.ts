import { afterEach, describe, expect, it, vi } from 'vitest';
import { speak } from '../lib/speech';

function fakeSynth(voices: Array<{ lang: string; name: string }>) {
  const spoken: string[] = [];
  vi.stubGlobal('window', { speechSynthesis: { getVoices: () => voices, cancel: () => undefined, speak: (u: { text: string }) => spoken.push(u.text) } });
  vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; voice: unknown; rate = 1; onend: unknown; onerror: unknown; constructor(public text: string) {} });
  return spoken;
}

describe('voice replies never read one language with another language voice', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('stays silent when the device has voices but none for the language', () => {
    const spoken = fakeSynth([{ lang: 'en-US', name: 'David' }]);
    const end = vi.fn();
    expect(speak('నా డబ్బులు పోయాయి', 'te-IN', { onEnd: end })).toBe(false);
    expect(spoken).toEqual([]);
    expect(end).toHaveBeenCalled();
  });

  it('speaks with a matching voice', () => {
    const spoken = fakeSynth([{ lang: 'en-US', name: 'David' }, { lang: 'te-IN', name: 'Shruti' }]);
    expect(speak('నమస్తే', 'te-IN')).toBe(true);
    expect(spoken).toHaveLength(1);
  });

  it('lets the browser try when the voice list has not loaded yet', () => {
    const spoken = fakeSynth([]);
    speak('नमस्ते', 'hi-IN');
    expect(spoken).toHaveLength(1);
  });
});
