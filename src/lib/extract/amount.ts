import { findNumbers } from './numbers';

/**
 * Pick the stolen amount out of free speech. Numbers that belong to phones, UTRs,
 * times and accounts are removed before this runs, so what's left is scored by context.
 */

const CURRENCY_BEFORE = /(?:rs\.?|inr|₹|rupees?|amount|amt|रु\.?|रू\.?|రూ\.?|ರೂ\.?)\s*$/i;
const CURRENCY_AFTER =
  /^\s*(?:rs\b|rupees?|rupay(?:a|e|ee)?|rupaiye|rupaye|ruppe|rupiya|₹|\/-|रुपये|रुपए|रुपया|रूपये|रुपयों|రూపాయలు|రూపాయి|రూపాయల|రూ|ರೂಪಾಯಿ|ರೂಪಾಯಿಗಳು|ರೂ)/iu;
const DEBIT_NEAR =
  /^\s*\S*\s*(?:\S+\s+)?(?:kat|kaat|cut|debit|gaye|gaya|gayi|gone|lost|nikal|chale|udd?|transfer|bhej|sent|paid|loot|poyindi|poyayi|poyay|pōyindi|hogide|hoytu|hogiddu|कट|गए|गये|निकल|चले|उड़|కట్|పోయింది|పోయాయి|డెబిట్|ಹೋಯಿತು|ಹೋಗಿದೆ|ಕಟ್|ಡೆಬಿಟ್)/iu;

export interface AmountOptions {
  /** The user was just asked "how much?", so a bare small number is fine. */
  expected?: boolean;
}

export function findAmount(text: string, opts: AmountOptions = {}): number | undefined {
  const spans = findNumbers(text);
  let best: { value: number; score: number } | undefined;
  for (const sp of spans) {
    if (!(sp.value > 0)) continue;
    const before = text.slice(Math.max(0, sp.start - 12), sp.start);
    const after = text.slice(sp.end, sp.end + 40);
    const currency = CURRENCY_BEFORE.test(before) || CURRENCY_AFTER.test(after);
    let score = 0;
    if (currency) score += 3;
    if (sp.hasMultiplier) score += 2;
    if (DEBIT_NEAR.test(after)) score += 1;
    if (sp.hasDigits && sp.value >= 100) score += 1;
    // filter out things that are probably not money
    if (!currency && !sp.hasMultiplier) {
      if (!sp.hasDigits) continue; // "ek call aaya" is not ₹1
      if (sp.value < 100 && !opts.expected) continue;
    }
    if (sp.value > 100000000) continue; // > ₹10 crore: almost certainly not an amount
    if (opts.expected) score += 1;
    if (score < 1) continue;
    if (!best || score > best.score || (score === best.score && sp.value > best.value)) {
      best = { value: sp.value, score };
    }
  }
  return best?.value;
}

export function formatINR(n: number): string {
  const [int, dec] = n.toFixed(2).split('.');
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `₹${grouped}${dec === '00' ? '' : `.${dec}`}`;
}
