/**
 * AI mode client: streams Saathi's reply from /api/assist (Sarvam chat on the server).
 * Returns undefined on any failure (no key, offline, timeout, bad stream) so the caller
 * answers with the offline playbook engine instead. Text is masked before it leaves the phone.
 */
import { maskSensitive } from '../extract';
import type { Lang } from '../types';
import type { AssistState } from './index';

export interface AssistRequest {
  lang: Lang;
  messages: { role: 'user' | 'assistant'; text: string }[];
  /** on-device classification, a hint for the model */
  context?: string;
}

export function buildAssistRequest(state: AssistState, text: string, lang: Lang, context?: string): AssistRequest {
  const history = state.messages.slice(-10).map((m) => ({ role: m.role, text: m.text.slice(0, 1200) }));
  return { lang, messages: [...history, { role: 'user', text: maskSensitive(text).text }], context };
}

export async function streamAssist(
  req: AssistRequest,
  onDelta: (fullSoFar: string) => void,
  opts: { signal?: AbortSignal; endpoint?: string; firstByteMs?: number } = {},
): Promise<string | undefined> {
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  opts.signal?.addEventListener('abort', abort);
  // no first token within this time: give up and let the offline answer show
  let timer = setTimeout(abort, opts.firstByteMs ?? 12_000);
  try {
    const r = await fetch(opts.endpoint ?? '/api/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    if (!r.ok || !r.body || !(r.headers.get('content-type') ?? '').includes('text/event-stream')) return undefined;
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    let full = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(timer);
      timer = setTimeout(abort, 20_000); // stalled stream
      buf += dec.decode(value, { stream: true });
      const events = buf.split('\n\n');
      buf = events.pop() ?? '';
      for (const ev of events) {
        const line = ev.split('\n').find((l) => l.startsWith('data:'));
        if (!line) continue;
        let j: { delta?: unknown; done?: unknown; error?: unknown };
        try {
          j = JSON.parse(line.slice(5));
        } catch {
          continue;
        }
        if (j.error) return undefined;
        if (typeof j.delta === 'string') {
          full += j.delta;
          onDelta(maskSensitive(full).text);
        }
        if (j.done) return full.trim() ? maskSensitive(full).text.trim() : undefined;
      }
    }
    return undefined; // stream ended without "done": treat as failed
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', abort);
  }
}
