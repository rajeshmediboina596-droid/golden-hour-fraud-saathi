import type { Found } from './upi';

/** Indian mobile: 10 digits starting 6-9, optional +91 / 91 / 0 prefix, optional single space or hyphen. */
const PHONE_RE = /(?<![\d+])(?:\+91[\s-]?|91[\s-]|0)?([6-9]\d{4})[\s-]?(\d{5})(?![\d])/g;
const PLAIN12_91 = /(?<![\d])91([6-9]\d{9})(?!\d)/g;

export function findPhone(text: string, loose = false): Found<string> | undefined {
  for (const m of text.matchAll(PHONE_RE)) {
    return { value: m[1] + m[2], raw: m[0] };
  }
  for (const m of text.matchAll(PLAIN12_91)) {
    return { value: m[1], raw: m[0] };
  }
  if (loose) {
    // Answering "what number called you?": accept landlines / other formats too.
    const m = /(?<![\w@])\+?\d[\d\s-]{6,14}\d(?![\w@])/.exec(text);
    if (m) {
      const digits = m[0].replace(/\D/g, '');
      if (digits.length >= 8 && digits.length <= 13) return { value: digits, raw: m[0] };
    }
  }
  return undefined;
}

export function formatPhone(p: string): string {
  return /^\d{10}$/.test(p) ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p;
}
