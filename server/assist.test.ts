import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { assistSystem, chunkDelta, readAssistBody } from './assist';
import { createApp, scrub } from './index';
import { chunkText, synthesize, translate, ttsLanguage } from './sarvam';

const realFetch = globalThis.fetch;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** An OpenAI-style SSE stream, delivered in awkward chunk sizes. */
function sse(pieces: string[]): Response {
  const body = pieces.map((p) => `data: ${JSON.stringify({ choices: [{ delta: { content: p } }] })}\n\n`).join('') + 'data: [DONE]\n\n';
  const bytes = new TextEncoder().encode(body);
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += 37) c.enqueue(bytes.slice(i, i + 37));
      c.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

async function withServer(fn: (base: string) => Promise<void>): Promise<void> {
  const server: Server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  const addr = server.address();
  try {
    await fn(`http://localhost:${typeof addr === 'object' && addr ? addr.port : 0}`);
  } finally {
    server.close();
  }
}

/** Read our own /api/assist SSE response into events. */
async function readEvents(r: Response): Promise<Record<string, unknown>[]> {
  const text = await r.text();
  return text
    .split('\n\n')
    .filter((e) => e.startsWith('data:'))
    .map((e) => JSON.parse(e.slice(5)) as Record<string, unknown>);
}

describe('assist prompt and parsing', () => {
  it('system prompt carries the safety rules', () => {
    const p = assistSystem('te');
    expect(p).toContain('Fraud Saathi');
    expect(p).toContain('Telugu');
    expect(p).toMatch(/at most ONE short question/);
    expect(p).toMatch(/Never ask for, repeat or accept an OTP, PIN, CVV, password/);
    expect(p).toMatch(/Never claim to file a complaint/);
    expect(p).toContain('1930');
    expect(p).toContain('cybercrime.gov.in');
    expect(p).toContain('112');
    expect(p).toMatch(/Never invent phone numbers/);
    expect(p).toMatch(/ONLY phone numbers you may write are 1930, 112, 1098, 181, 14416 and 1915/);
  });
  it('validates, trims and masks the conversation', () => {
    const b = readAssistBody(
      { lang: 'xx', messages: [{ role: 'assistant', text: 'hi' }, { role: 'user', text: 'otp 482913 diya' }, { role: 'assistant', text: 'dangling' }] },
      scrub,
    );
    expect(b?.lang).toBe('en');
    expect(b?.messages.at(-1)).toEqual({ role: 'user', text: 'otp •••••• diya' });
    expect(readAssistBody({ messages: [] }, scrub)).toBeUndefined();
    expect(readAssistBody(null, scrub)).toBeUndefined();
  });
  it('parses stream chunks', () => {
    expect(chunkDelta('data: {"choices":[{"delta":{"content":"Hi"}}]}')).toBe('Hi');
    expect(chunkDelta('data: [DONE]')).toBeNull();
    expect(chunkDelta(': keep-alive')).toBeUndefined();
    expect(chunkDelta('data: {broken')).toBe('');
  });
});

describe('sarvam tts / translate helpers', () => {
  it('chunks long text at sentence ends', () => {
    const t = 'One two three. '.repeat(30).trim();
    const parts = chunkText(t, 100);
    expect(parts.every((p) => p.length <= 100)).toBe(true);
    expect(parts.join(' ')).toBe(t);
    expect(parts[0].endsWith('.')).toBe(true);
  });
  it('speaks unknown languages as Indian English', () => {
    expect(ttsLanguage('kn')).toBe('kn-IN');
    expect(ttsLanguage('fr')).toBe('en-IN');
  });
});

describe('Sarvam AI endpoints (mocked fetch)', () => {
  beforeEach(() => {
    process.env.SARVAM_API_KEY = 'test-key';
  });
  afterEach(() => {
    delete process.env.SARVAM_API_KEY;
    globalThis.fetch = realFetch;
  });

  it('health reports every Sarvam feature', async () => {
    await withServer(async (base) => {
      const h = await (await realFetch(`${base}/api/health`)).json();
      expect(h).toMatchObject({ aiAvailable: true, aiProvider: 'sarvam', sttAvailable: true, ttsAvailable: true, translateAvailable: true, sarvam: 'Sarvam AI available' });
    });
  });

  it('/api/assist streams the Sarvam reply and sends only masked history with the system prompt', async () => {
    let sent: { stream?: boolean; messages: { role: string; content: string }[] } | undefined;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).startsWith('https://api.sarvam.ai/v1/chat/completions')) {
        sent = JSON.parse(String(init?.body));
        return sse(['तुरंत ', '1930 पर ', 'कॉल करें।']);
      }
      return realFetch(url, init);
    }) as typeof fetch;
    await withServer(async (base) => {
      const r = await realFetch(`${base}/api/assist`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lang: 'hi', messages: [{ role: 'user', text: 'SBI se call aaya, OTP 482913 bataya, 24999 gaye' }], context: 'likely: OTP shared' }),
      });
      expect(r.headers.get('content-type')).toContain('text/event-stream');
      const events = await readEvents(r);
      const text = events.map((e) => e.delta ?? '').join('');
      expect(text).toBe('तुरंत 1930 पर कॉल करें।');
      expect(events.at(-1)).toMatchObject({ done: true, provider: 'sarvam' });
    });
    expect(sent?.stream).toBe(true);
    expect(sent?.messages[0].role).toBe('system');
    expect(sent?.messages[0].content).toContain('Fraud Saathi');
    expect(sent?.messages[0].content).toContain('likely: OTP shared');
    expect(sent?.messages[1].content).not.toContain('482913');
  });

  it('/api/assist reports an error event when Sarvam fails, so the client answers offline', async () => {
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) =>
      String(url).startsWith('https://api.sarvam.ai') ? json(500, { error: { message: 'down' } }) : realFetch(url, init)) as typeof fetch;
    await withServer(async (base) => {
      const r = await realFetch(`${base}/api/assist`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: 'en', messages: [{ role: 'user', text: 'phone stolen' }] }) });
      const events = await readEvents(r);
      expect(events.at(-1)).toHaveProperty('error');
    });
  });

  it('/api/tts returns base64 mp3 audio from bulbul and never reads an OTP aloud', async () => {
    const bodies: Record<string, unknown>[] = [];
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url) === 'https://api.sarvam.ai/text-to-speech') {
        bodies.push(JSON.parse(String(init?.body)));
        expect((init?.headers as Record<string, string>)['api-subscription-key']).toBe('test-key');
        return json(200, { request_id: 'x', audios: ['SUQz'] });
      }
      return realFetch(url, init);
    }) as typeof fetch;
    await withServer(async (base) => {
      const r = await realFetch(`${base}/api/tts`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: 'अपना OTP 482913 किसी को न बताएँ', lang: 'hi-IN' }) });
      expect(await r.json()).toEqual({ ttsAvailable: true, audios: ['SUQz'], mime: 'audio/mpeg' });
      const bad = await realFetch(`${base}/api/tts`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: ' ' }) });
      expect(bad.status).toBe(400);
    });
    expect(bodies[0]).toMatchObject({ language_code: 'hi-IN', model: 'bulbul:v3', output_audio_codec: 'mp3' });
    expect(String(bodies[0].text)).not.toContain('482913');
  });

  it('synthesize splits long text into several calls', async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      return json(200, { audios: [`A${calls}`] });
    }) as typeof fetch;
    const out = await synthesize('Call 1930 right now. '.repeat(150), 'en');
    expect(calls).toBeGreaterThan(1);
    expect(out.audios.length).toBe(calls);
  });

  it('/api/translate uses mayura and masks both ways', async () => {
    let sent: Record<string, unknown> | undefined;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url) === 'https://api.sarvam.ai/translate') {
        sent = JSON.parse(String(init?.body));
        return json(200, { translated_text: 'A call came from SBI. OTP 123456.', source_language_code: 'hi-IN' });
      }
      return realFetch(url, init);
    }) as typeof fetch;
    await withServer(async (base) => {
      const r = await realFetch(`${base}/api/translate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: 'SBI se call aaya, OTP 482913', source: 'auto', target: 'en' }),
      });
      expect(await r.json()).toEqual({ translateAvailable: true, translatedText: 'A call came from SBI. OTP ••••••.', sourceLanguageCode: 'hi-IN' });
    });
    expect(sent).toMatchObject({ source_language_code: 'auto', target_language_code: 'en-IN', model: 'mayura:v1' });
    expect(String(sent?.input)).not.toContain('482913');
  });

  it('translate rejects an unsupported target', async () => {
    await expect(translate('hello', 'en', 'fr')).rejects.toThrow();
  });
});

describe('no key: every Sarvam endpoint says "key not set"', () => {
  it('answers gracefully', async () => {
    delete process.env.SARVAM_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    await withServer(async (base) => {
      const post = (path: string, body: unknown) => realFetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.json());
      expect(await post('/api/tts', { text: 'hi' })).toEqual({ ttsAvailable: false, message: 'Sarvam key not set' });
      expect(await post('/api/translate', { text: 'hi', target: 'hi' })).toEqual({ translateAvailable: false, message: 'Sarvam key not set' });
      expect(await post('/api/assist', { lang: 'en', messages: [{ role: 'user', text: 'help' }] })).toEqual({ aiAvailable: false, message: 'AI key not set' });
    });
  });
});
