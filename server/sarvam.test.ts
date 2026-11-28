import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Server } from 'node:http';
import { audioFilename, parseJsonObject, sarvamJson, sarvamLanguage, transcribe } from './sarvam';
import { createApp } from './index';

const realFetch = globalThis.fetch;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('sarvam helpers', () => {
  it('maps UI languages to Sarvam codes', () => {
    expect(sarvamLanguage('hi')).toBe('hi-IN');
    expect(sarvamLanguage('kn')).toBe('kn-IN');
    expect(sarvamLanguage('te-IN')).toBe('te-IN');
    expect(sarvamLanguage('fr')).toBe('unknown');
    expect(sarvamLanguage(undefined)).toBe('unknown');
  });
  it('names audio files by MIME type', () => {
    expect(audioFilename('audio/webm;codecs=opus')).toBe('speech.webm');
    expect(audioFilename('audio/ogg')).toBe('speech.ogg');
    expect(audioFilename('audio/mp4')).toBe('speech.m4a');
    expect(audioFilename('audio/wav')).toBe('speech.wav');
  });
  it('parses JSON even inside code fences', () => {
    expect(parseJsonObject('```json\n{"amount": 24999}\n```')).toEqual({ amount: 24999 });
    expect(() => parseJsonObject('no json here')).toThrow();
  });
});

describe('sarvam API calls (mocked fetch)', () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = 'test-key';
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
    globalThis.fetch = realFetch;
  });

  it('sends audio to speech-to-text with saaras:v4 and the key header', async () => {
    const spy = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      void init;
      return json(200, { transcript: ' SBI se 24999 kat gaye ', language_code: 'hi-IN' });
    });
    globalThis.fetch = spy as typeof fetch;
    const out = await transcribe(Buffer.alloc(3000), 'audio/webm;codecs=opus', 'hi');
    expect(out).toEqual({ transcript: 'SBI se 24999 kat gaye', languageCode: 'hi-IN' });
    const [url, init] = spy.mock.calls[0];
    expect(String(url)).toBe('https://api.sarvam.ai/speech-to-text');
    expect((init?.headers as Record<string, string>)['api-subscription-key']).toBe('test-key');
    const form = init?.body as FormData;
    expect(form.get('model')).toBe('saaras:v4');
    expect(form.get('language_code')).toBe('hi-IN');
  });

  it('extracts fields with sarvam-105b-conversations, retrying in JSON mode if the schema is rejected', async () => {
    const bodies: Record<string, unknown>[] = [];
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const b = JSON.parse(String(init?.body)) as Record<string, unknown>;
      bodies.push(b);
      if (bodies.length === 1) return json(400, { error: { code: 'invalid_request_error' } });
      return json(200, { choices: [{ message: { content: '{"amount":24999,"bank":"SBI"}' } }] });
    }) as typeof fetch;
    const out = await sarvamJson('sys', 'SBI se 24999 gaye', { type: 'object' });
    expect(out).toEqual({ amount: 24999, bank: 'SBI' });
    expect(bodies[0].model).toBe('sarvam-105b-conversations');
    expect((bodies[0].response_format as { type: string }).type).toBe('json_schema');
    expect((bodies[1].response_format as { type: string }).type).toBe('json_object');
  });

  it('exposes /api/stt and health when the key is set', async () => {
    const server: Server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    const addr = server.address();
    const base = `http://localhost:${typeof addr === 'object' && addr ? addr.port : 0}`;
    const local = realFetch;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).startsWith('https://api.sarvam.ai')) return json(200, { transcript: 'abhi call aaya', language_code: 'hi-IN' });
      return local(url, init);
    }) as typeof fetch;
    try {
      const h = await (await local(`${base}/api/health`)).json();
      expect(h).toMatchObject({ aiAvailable: true, aiProvider: 'sarvam', sttAvailable: true });
      const r = await local(`${base}/api/stt?lang=hi`, { method: 'POST', headers: { 'content-type': 'audio/webm' }, body: new Uint8Array(2000) });
      expect(await r.json()).toEqual({ sttAvailable: true, transcript: 'abhi call aaya', languageCode: 'hi-IN' });
      const tiny = await local(`${base}/api/stt`, { method: 'POST', headers: { 'content-type': 'audio/webm' }, body: new Uint8Array(10) });
      expect(tiny.status).toBe(400);
    } finally {
      server.close();
    }
  });
});

describe('/api/chat with Sarvam (mocked fetch)', () => {
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
    globalThis.fetch = realFetch;
  });

  it('sends masked context to the LLM and returns a cleaned reply', async () => {
    process.env.SARVAM_API_KEY = 'test-key';
    const server: Server = createApp().listen(0);
    await new Promise((r) => server.once('listening', r));
    const addr = server.address();
    const base = `http://localhost:${typeof addr === 'object' && addr ? addr.port : 0}`;
    const local = realFetch;
    let sent: { messages: { role: string; content: string }[] } | undefined;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).startsWith('https://api.sarvam.ai')) {
        sent = JSON.parse(String(init?.body));
        const content = JSON.stringify({ fields: { amount: 24999, bank: 'SBI' }, reply: '**समझ गया।** यह कब हुआ? OTP 482913', next: 'time' });
        return json(200, { choices: [{ message: { content } }] });
      }
      return local(url, init);
    }) as typeof fetch;
    try {
      const r = await local(`${base}/api/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'SBI se 24999 kat gaye, otp 123456 bataya', lang: 'hi', known: {}, skipped: [], history: [] }),
      });
      const j = await r.json();
      expect(j).toMatchObject({ aiAvailable: true, provider: 'sarvam', next: 'time', fields: { amount: 24999, bank: 'SBI' } });
      expect(j.reply).toBe('समझ गया। यह कब हुआ? OTP ••••••');
      expect(sent?.messages[0].content).toContain('Hindi, in Devanagari script');
      expect(sent?.messages[1].content).toContain('otp ••••••');
      expect(sent?.messages[1].content).not.toContain('123456');
    } finally {
      server.close();
    }
  });
});
