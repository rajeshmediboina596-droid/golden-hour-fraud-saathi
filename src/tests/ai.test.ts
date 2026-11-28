import { afterEach, describe, expect, it, vi } from 'vitest';
import { aiToFields, askChat, buildChatRequest, parseChatResponse } from '../lib/ai';
import { initialState, reducer } from '../lib/flow';
import { messageText } from '../components/ChatBubble';
import { NOW } from './fixtures';

describe('aiToFields', () => {
  it('keeps only well-formed values', () => {
    expect(
      aiToFields({ amount: '₹24,999', bank: 'state bank of india', timeLabel: 'just now', fraudType: 'otp_shared', fraudsterPhone: '+91 98765 43210', fraudsterUpi: 'Fraud@YBL', utr: '633112345678' }),
    ).toEqual({
      amount: 24999,
      bank: 'SBI',
      // the LLM's phrase goes through the same time parser, so it gets the clock time like a spoken "just now"
      time: { label: expect.stringMatching(/^Just now \(around \d{1,2}:\d{2} [AP]M\)$/), iso: expect.any(String) },
      fraudType: 'otp_shared',
      fraudsterPhone: '9876543210',
      fraudsterUpi: 'fraud@ybl',
      utr: '633112345678',
    });
    expect(aiToFields({ amount: -5, fraudType: 'made_up', fraudsterPhone: '12345', fraudsterUpi: 'nope', utr: 'abc' })).toEqual({});
    expect(aiToFields(null)).toEqual({});
  });
});

describe('chat request/response', () => {
  it('builds a masked request with what is already known', () => {
    const s = reducer(initialState, { type: 'USER_INPUT', text: 'SBI se 24999 kat gaye', now: NOW });
    const req = buildChatRequest(s, 'abhi hua, otp 123456 diya', 'hi', (m) => messageText(m, 'hi'));
    expect(req.text).not.toContain('123456');
    expect(req.known).toMatchObject({ amount: 24999, bank: 'SBI' });
    expect(req.asking).toBe('time');
    expect(req.history.length).toBeGreaterThan(0);
    expect(req.history[0]).toEqual({ role: 'user', text: 'SBI se 24999 kat gaye' });
  });

  it('parses and validates the server answer', () => {
    expect(parseChatResponse({ fields: { amount: 500 }, reply: 'ok', next: 'bank' }, 'en')).toEqual({ fields: { amount: 500 }, reply: 'ok', next: 'bank', lang: 'en' });
    expect(parseChatResponse({ fields: {}, reply: 'ok', next: 'weird' }, 'en')?.next).toBeUndefined();
    expect(parseChatResponse({ aiAvailable: false, message: 'AI key not set' }, 'en')).toBeUndefined();
    expect(parseChatResponse(null, 'en')).toBeUndefined();
  });
});

describe('askChat', () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });
  const req = { text: 'x', lang: 'en' as const, known: {}, skipped: [], history: [] };

  it('returns the parsed turn on success', async () => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ fields: {}, reply: 'Which bank?', next: 'bank' }))) as typeof fetch;
    expect(await askChat(req)).toEqual({ fields: {}, reply: 'Which bank?', next: 'bank', lang: 'en' });
  });
  it('returns undefined on HTTP errors or network failures', async () => {
    globalThis.fetch = vi.fn(async () => new Response('{}', { status: 502 })) as typeof fetch;
    expect(await askChat(req)).toBeUndefined();
    globalThis.fetch = vi.fn(async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await askChat(req)).toBeUndefined();
  });
});

describe('messageText for LLM replies', () => {
  const m = { id: 1, role: 'assistant' as const, key: 'q.time' as const, text: 'यह कब हुआ?', aiLang: 'hi' as const };
  it('shows the LLM text in its own language and the i18n line after a switch', () => {
    expect(messageText(m, 'hi')).toBe('यह कब हुआ?');
    expect(messageText(m, 'en')).not.toBe('यह कब हुआ?');
  });
});
