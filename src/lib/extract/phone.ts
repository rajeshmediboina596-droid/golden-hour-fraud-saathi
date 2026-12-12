import type { Found } from './upi';

/** Indian mobile: 10 digits starting 6-9, optional +91 / 91 / 0 prefix, optional single space or hyphen. */
const PHONE_RE = /(?<![\d+])(?:\+91[\s-]?|91[\s-]|0)?([6-9]\d{4})[\s-]?(\d{5})(?![\d])/g;
const PLAIN12_91 = /(?<![\d])91([6-9]\d{9})(?!\d)/g;

/**
 * Landline: a metro STD code, then a separator, then 8 digits ("080 4567 8901", "011-23456789").
 * Kept as 11 digits with the leading 0, so it is never mistaken for a mobile that starts 80 / 79 / 40 ...
 * Typed without any separator, "08045678901" stays ambiguous and is read as a mobile with a 0 prefix.
 */
const LANDLINE_RE = /(?<![\d+])(0(?:11|20|22|33|40|44|79|80))[\s-](\d{4})[\s-]?(\d{4})(?!\d)|(?<![\d+])(0(?:11|20|22|33|40|44|79|80))[\s-](\d{8})(?!\d)/g;

export const isLandline = (p: string): boolean => /^0\d{10}$/.test(p);

function findLandline(text: string): Found<string> | undefined {
  for (const m of text.matchAll(LANDLINE_RE)) {
    return { value: m[1] ? m[1] + m[2] + m[3] : m[4] + m[5], raw: m[0] };
  }
  return undefined;
}

export function findPhone(text: string, loose = false): Found<string> | undefined {
  for (const m of text.matchAll(PHONE_RE)) {
    return { value: m[1] + m[2], raw: m[0] };
  }
  for (const m of text.matchAll(PLAIN12_91)) {
    return { value: m[1], raw: m[0] };
  }
  const landline = findLandline(text);
  if (landline) return landline;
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

/** "called from", "caller", "fraudster ka number": the number belongs to the person who called */
const CALLER_BEFORE = /(?:called|caller|calling|call\s+(?:came|aaya|aya|from)|phone\s+(?:came|aaya)|fraud\w*|scammer|thag|ठग|फ्रॉड)\D{0,24}$/iu;
const CALLER_AFTER = /^\s*(?:se|से|ne|ने)\s*(?:call|phone|kol|फोन|फ़ोन|कॉल)/iu;

/**
 * Inside a pasted bank SMS every mobile number is a bank helpline ("SMS BLOCK to 7308080808"), so only a
 * number the person tied to the caller is kept: "Rs 5000 debited ... he called from 98765 43210".
 */
export function findCallerPhone(text: string): Found<string> | undefined {
  for (const m of text.matchAll(PHONE_RE)) {
    const before = text.slice(Math.max(0, m.index! - 40), m.index!);
    const after = text.slice(m.index! + m[0].length, m.index! + m[0].length + 16);
    if (CALLER_BEFORE.test(before) || CALLER_AFTER.test(after)) return { value: m[1] + m[2], raw: m[0] };
  }
  return undefined;
}

export function formatPhone(p: string): string {
  if (isLandline(p)) return `${p.slice(0, 3)} ${p.slice(3, 7)} ${p.slice(7)}`;
  return /^\d{10}$/.test(p) ? `+91 ${p.slice(0, 5)} ${p.slice(5)}` : p;
}
