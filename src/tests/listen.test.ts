import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addSegment, listen, type RecognitionLike } from '../lib/speech';

/** A scriptable stand-in for the browser's SpeechRecognition. */
class FakeRec implements RecognitionLike {
  static last: FakeRec;
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: RecognitionLike['onresult'] = null;
  onerror: RecognitionLike['onerror'] = null;
  onend: RecognitionLike['onend'] = null;
  starts = 0;
  running = false;
  constructor() {
    FakeRec.last = this;
  }
  start() {
    this.starts++;
    this.running = true;
  }
  stop() {
    if (!this.running) return;
    this.running = false;
    this.onend?.();
  }
  abort() {
    this.running = false;
  }
  /** the browser hears something; `final` marks it finished */
  say(text: string, final = true) {
    this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text, confidence: 1 }], { isFinal: final })] as never });
  }
  /** the browser ends the session by itself (Android Chrome / Edge after a short pause) */
  browserEnds() {
    this.running = false;
    this.onend?.();
  }
}

function start(silenceMs?: number) {
  const out = { final: '' as string, errors: [] as string[], partials: [] as string[] };
  const handle = listen({
    locale: 'hi-IN',
    silenceMs,
    recognition: FakeRec,
    onPartial: (t) => out.partials.push(t),
    onFinal: (t) => (out.final = t),
    onError: (c) => out.errors.push(c),
  });
  return { out, rec: FakeRec.last, handle: handle! };
}

describe('listening hears the whole story', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps listening when the browser stops by itself after a pause, and keeps every part', () => {
    const { out, rec } = start();
    rec.say('abhi SBI se call aaya');
    rec.browserEnds(); // a pause: the browser gives up
    expect(out.final).toBe(''); // not delivered yet
    expect(rec.starts).toBe(2); // restarted
    rec.say('OTP bataya');
    rec.browserEnds();
    rec.say('khate se 24,999 kat gaye');
    vi.advanceTimersByTime(5100); // the person has finished: 5 s of quiet
    expect(out.final).toBe('abhi SBI se call aaya OTP bataya khate se 24,999 kat gaye');
    expect(out.errors).toEqual([]);
  });

  it('a 3-4 second pause in the middle does not end the turn', () => {
    const { out, rec } = start();
    rec.say('mere paise');
    vi.advanceTimersByTime(4000);
    expect(out.final).toBe('');
    rec.say('kat gaye');
    vi.advanceTimersByTime(5100);
    expect(out.final).toBe('mere paise kat gaye');
  });

  it("Android's cumulative results are not repeated", () => {
    const { out, rec, handle } = start();
    rec.say('my');
    rec.say('my money');
    rec.say('my money is gone');
    handle.stop(); // the person taps stop
    expect(out.final).toBe('my money is gone');
  });

  it('words still being recognised when the browser stops are kept', () => {
    const { out, rec, handle } = start();
    rec.say('SBI se call aaya');
    rec.say('24 hazaar', false); // interim only
    rec.browserEnds();
    rec.say('kat gaye');
    handle.stop(); // the person taps stop
    expect(out.final).toBe('SBI se call aaya 24 hazaar kat gaye');
  });

  it('a "no-speech" error after the story does not throw the story away', () => {
    const { out, rec } = start();
    rec.say('UPI se 5000 gaye');
    rec.onerror?.({ error: 'no-speech' });
    rec.browserEnds();
    expect(out.final).toBe('UPI se 5000 gaye');
    expect(out.errors).toEqual([]);
  });

  it('silence from the very start still ends with "no-speech" (after 8 s, not forever)', () => {
    const { out } = start();
    vi.advanceTimersByTime(8100);
    expect(out.errors).toEqual(['no-speech']);
  });

  it('a blocked mic is reported, not retried', () => {
    const { out, rec } = start();
    rec.onerror?.({ error: 'not-allowed' });
    rec.browserEnds();
    expect(out.errors).toEqual(['not-allowed']);
    expect(rec.starts).toBe(1);
  });

  it('tapping stop delivers at once', () => {
    const { out, rec, handle } = start();
    rec.say('phone chori ho gaya');
    handle.stop(); // the person taps stop
    expect(out.final).toBe('phone chori ho gaya');
    expect(rec.starts).toBe(1);
  });
});

describe('addSegment', () => {
  it('joins, replaces cumulative repeats, drops exact repeats', () => {
    expect(addSegment('', 'a')).toBe('a');
    expect(addSegment('hello', 'world')).toBe('hello world');
    expect(addSegment('my money', 'my money is gone')).toBe('my money is gone');
    expect(addSegment('it is gone', 'gone')).toBe('it is gone');
    expect(addSegment('x', '  ')).toBe('x');
  });
});
