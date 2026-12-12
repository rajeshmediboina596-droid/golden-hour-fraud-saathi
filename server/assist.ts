/**
 * AI mode for the open-ended assistant: the conversation goes to Sarvam's chat model
 * (or Claude when only ANTHROPIC_API_KEY is set) with a detailed cyber-safety system prompt,
 * and the reply is streamed back to the browser as server-sent events.
 * The client always has the offline playbook engine to fall back on.
 */
import { SarvamError, llmModel, noteSarvamHttp } from './sarvam.js';

export const LANG_NAMES: Record<string, string> = {
  hi: 'Hindi (Devanagari script)',
  te: 'Telugu (Telugu script)',
  kn: 'Kannada (Kannada script)',
  ta: 'Tamil (Tamil script)',
  ml: 'Malayalam (Malayalam script)',
  mr: 'Marathi (Devanagari script)',
  bn: 'Bengali (Bengali script)',
  gu: 'Gujarati (Gujarati script)',
  pa: 'Punjabi (Gurmukhi script)',
  or: 'Odia (Odia script)',
  en: 'simple Indian English',
};

export function assistSystem(lang: string, context?: string): string {
  return `You are Fraud Saathi, a calm, warm Indian cyber-safety guide. People come to you scared: they may have just lost money to a UPI or fake-bank-call fraud, lost their phone, had WhatsApp or Instagram hacked, be blackmailed, harassed by a loan app, or simply be unsure whether a message is real.

How to reply:
- Reply in the same language and script the person uses (any Indian language: Hindi, Telugu, Kannada, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, English, or mixed speech like Hinglish). If unclear, use ${LANG_NAMES[lang] ?? LANG_NAMES.en}.
- First understand their exact problem. Briefly reflect it back using their own details (amount, bank, app, time, what the caller said).
- If something critical is missing, ask at most ONE short question, at the end.
- Give prioritised next steps as a short numbered list (at most 5): protect first (stop paying, block bank / UPI / card / SIM, cut the call, remove remote-access apps), report second (1930, cybercrime.gov.in, police), then recovery.
- Keep it short and easy to speak aloud: plain sentences, no markdown headings, no bold, no emojis, under about 120 words.
- Answer every message according to their actual situation; never send a generic or repeated reply.
- If you mention your own name, write it as "Saathi" in Latin letters in every language, never in a local script.

Safety rules (never break these):
- Never ask for, repeat or accept an OTP, PIN, CVV, password or full card number. If they share one, tell them not to share it with anyone. Masked values look like ••••••.
- Never claim to file a complaint, contact the police or bank, or freeze money yourself. Only 1930 and cybercrime.gov.in can take the official complaint. You can offer to prepare their complaint details.
- Official channels: 1930 (National Cyber Crime Helpline) and cybercrime.gov.in for fraud; 112 for any danger or threat to safety; sancharsaathi.gov.in for lost phones and fraud calls; 1098 for children; 181 for women; 14416 (Tele-MANAS) for emotional distress.
- If anyone is threatening their safety or they mention self-harm, tell them to call 112 first.
- If you are not sure about a fact, say so. Never invent phone numbers, websites, laws or amounts. The ONLY phone numbers you may write are 1930, 112, 1098, 181, 14416 and 1915. For a bank, mobile operator, app or any other company, tell them to use the number on their card, bill or inside the official app, never a number you remember.${context ? `\n\nOn-device analysis of the conversation (may help): ${context}` : ''}`;
}

export interface AssistTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistBody {
  lang: string;
  messages: AssistTurn[];
  context?: string;
}

/** Validate and trim: only the last 12 turns, each short, all masked by `scrub`. */
export function readAssistBody(body: unknown, scrub: (s: string) => string): AssistBody | undefined {
  const b = (body ?? {}) as Record<string, unknown>;
  const lang = typeof b.lang === 'string' && b.lang in LANG_NAMES ? b.lang : 'en';
  const raw = Array.isArray(b.messages) ? (b.messages as unknown[]) : [];
  const messages = raw
    .slice(-12)
    .filter((m): m is { role: string; text: string } => !!m && typeof m === 'object' && typeof (m as { text?: unknown }).text === 'string')
    .map((m) => ({ role: (m.role === 'assistant' ? 'assistant' : 'user') as AssistTurn['role'], text: scrub(m.text.slice(0, 1500)).trim() }))
    .filter((m) => m.text);
  // the conversation must end with the person's message
  while (messages.length && messages[messages.length - 1].role !== 'user') messages.pop();
  if (!messages.length) return undefined;
  const context = typeof b.context === 'string' ? scrub(b.context.slice(0, 300)) : undefined;
  return { lang, messages, context };
}

/** Pull the text out of one OpenAI-style streaming chunk ("data: {...}"). */
export function chunkDelta(line: string): string | null | undefined {
  const t = line.trim();
  if (!t.startsWith('data:')) return undefined;
  const payload = t.slice(5).trim();
  if (payload === '[DONE]') return null;
  try {
    const j = JSON.parse(payload) as { choices?: { delta?: { content?: string | null } }[] };
    return j.choices?.[0]?.delta?.content ?? '';
  } catch {
    return '';
  }
}

/** Stream a Sarvam chat completion, calling onDelta for each piece of text. Returns the full reply. */
export async function streamSarvam(body: AssistBody, onDelta: (text: string) => void, signal?: AbortSignal): Promise<string> {
  const base = process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
  const res = await fetch(`${base}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-subscription-key': process.env.SARVAM_API_KEY?.trim() || '' },
    body: JSON.stringify({
      model: llmModel(),
      temperature: 0.3,
      max_tokens: 500,
      reasoning_effort: null,
      stream: true,
      messages: [{ role: 'system', content: assistSystem(body.lang, body.context) }, ...body.messages.map((m) => ({ role: m.role, content: m.text }))],
    }),
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
  });
  noteSarvamHttp(res.status);
  if (!res.ok || !res.body) throw new SarvamError(`HTTP ${res.status}`, res.status);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let full = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      const d = chunkDelta(line);
      if (d === null) return full;
      if (d) {
        full += d;
        onDelta(d);
      }
    }
  }
  const tail = chunkDelta(buf);
  if (tail) {
    full += tail;
    onDelta(tail);
  }
  return full;
}
