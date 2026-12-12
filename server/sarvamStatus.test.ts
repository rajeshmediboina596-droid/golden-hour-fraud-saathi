import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noteSarvamHttp, probeSarvam, resetSarvamStatus, sarvamAvailable, sarvamStatus } from './sarvam';

describe('Sarvam account status (a key can be set and still useless)', () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = 'test-key';
    resetSarvamStatus();
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
    resetSarvamStatus();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('no key -> no-key', () => {
    delete process.env.SARVAM_API_KEY;
    expect(sarvamStatus()).toBe('no-key');
    expect(sarvamAvailable()).toBe(false);
  });

  it('402 -> no-credits, 401/403 -> bad-key; a success clears it', () => {
    expect(sarvamStatus()).toBe('ok');
    noteSarvamHttp(402);
    expect(sarvamStatus()).toBe('no-credits');
    expect(sarvamAvailable()).toBe(false);
    noteSarvamHttp(200);
    expect(sarvamStatus()).toBe('ok');
    noteSarvamHttp(403);
    expect(sarvamStatus()).toBe('bad-key');
    noteSarvamHttp(401);
    expect(sarvamStatus()).toBe('bad-key');
  });

  it('other errors (429, 500) do not switch Sarvam off', () => {
    noteSarvamHttp(429);
    noteSarvamHttp(500);
    expect(sarvamStatus()).toBe('ok');
  });

  it('after the hold it tries again, so a top-up works without a restart', () => {
    vi.useFakeTimers();
    noteSarvamHttp(402);
    expect(sarvamStatus()).toBe('no-credits');
    vi.advanceTimersByTime(5 * 60_000 + 1);
    expect(sarvamStatus()).toBe('ok');
  });

  it('the probe learns "no credits" from one tiny request, and only once per hold', async () => {
    const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"error":{"code":"insufficient_quota_error"}}', { status: 402 }));
    await probeSarvam();
    expect(sarvamStatus()).toBe('no-credits');
    await probeSarvam();
    expect(f).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String((f.mock.calls[0][1] as RequestInit).body));
    expect(body.input).toBe('Hi');
  });

  it('a network failure in the probe keeps Sarvam on', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
    await probeSarvam();
    expect(sarvamStatus()).toBe('ok');
  });
});
