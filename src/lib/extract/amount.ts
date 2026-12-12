import { findNumbers } from './numbers';

/**
 * Pick the stolen amount out of free speech. Numbers that belong to phones, UTRs,
 * times and accounts are removed before this runs, so what's left is scored by context.
 */

const CURRENCY_BEFORE = /(?:rs\.?|inr|₹|rupees?|amount|amt|रु\.?|रू\.?|రూ\.?|ರೂ\.?)\s*$/i;
const CURRENCY_AFTER = new RegExp(
  String.raw`^\s*(?:rs\b|rupees?|rupay(?:a|e|ee)?|rupaiye|rupaye|ruppe|rupiya|roopa|rupa|taka|tanka|₹|\/-|रुपये|रुपए|रुपया|रूपये|रुपयों|రూపాయలు|రూపాయి|రూపాయల|రూ|ರೂಪಾಯಿ|ರೂಪಾಯಿಗಳು|ರೂ|ரூபாய்|ரூ|രൂപ|টাকা|রুপি|રૂપિયા|રૂ|ਰੁਪਏ|ਰੁਪਈਏ|ଟଙ୍କା)`.normalize('NFC'),
  'iu',
);
const DEBIT_NEAR = new RegExp(
  String.raw`^\s*\S*\s*(?:\S+\s+)?(?:kat|kaat|cut|debit|gaye|gaya|gayi|gone|lost|nikal|chale|udd?|transfer|bhej|sent|paid|loot|poyindi|poyayi|poyay|pōyindi|hogide|hoytu|hogiddu|poyi|pochu|gele|kete|kapai|कट|गए|गये|निकल|चले|उड़|కట్|పోయింది|పోయాయి|డెబిట్|ಹೋಯಿತು|ಹೋಗಿದೆ|ಕಟ್|ಡೆಬಿಟ್|போச்சு|போனது|போயிடுச்சு|எடுக்க|പോയി|നഷ്ട|गेले|कापले|কেটে|চলে গে|গেছে|કપાઈ|ગયા|ਕੱਟ|ਗਏ|କଟି|ଗଲା)`.normalize('NFC'),
  'iu',
);

/** "balance 45000 bacha", "Avl Lmt: Rs 50,000": what is left, not what was taken */
const BALANCE_BEFORE = /(?:bal(?:ance)?|avl|avbl|available|limit|lmt|baki|baaki|bacha|bache)\b[^\d]{0,14}$/iu;
const BALANCE_AFTER = /^\s*(?:rs\.?|rupees?|rupay[ae]?|rupaye|₹|रुपये)?\s*(?:bacha|bache|bachi|baki|baaki|left|remaining|balance|बचे|बचा|बाकी)/iu;

const LAST_DIGITS = /(?:last|aakhri|akhri|aakhiri|ending|ending with|ends with)\s*(?:\d|four|char|chaar)?\s*(?:digits?|ank|number|no\.?)?\s*(?:hai|is|are|tha|was|:)?\s*$/i;

const NEGATED = new RegExp(
  String.raw`^\s*(?:rs\.?|rupees?|rupaye|rupay[ae]|ரூபாய்|രൂപ|रुपये|টাকা|રૂપિયા|ਰੁਪਏ|ଟଙ୍କା)?\s*(?:nahi|nahin|not|illa|illai|alla|kaadu|kadu|ledu|नहीं|కాదు|లేదు|ಅಲ್ಲ|இல்லை|அல்ல|അല്ല|नाही|নয়|না|નહીં|નહિ|ਨਹੀਂ|ନୁହେଁ|ନା)(?![\p{L}])`.normalize('NFC'),
  'iu',
);

export interface AmountOptions {
  /** The user was just asked "how much?", so a bare small number is fine. */
  expected?: boolean;
  /**
   * The user was asked about something else (bank, UTR, phone...). Only take an amount that is clearly
   * money (currency, "thousand / lakh", or a "kat gaye" verb), so "UTR ka last 4 digit 5678" can't replace it.
   */
  strict?: boolean;
}

export function findAmount(text: string, opts: AmountOptions = {}): number | undefined {
  const spans = findNumbers(text);
  let best: { value: number; score: number } | undefined;
  for (const sp of spans) {
    if (!(sp.value > 0)) continue;
    const before = text.slice(Math.max(0, sp.start - 12), sp.start);
    const after = text.slice(sp.end, sp.end + 40);
    if (BALANCE_BEFORE.test(text.slice(Math.max(0, sp.start - 24), sp.start)) || BALANCE_AFTER.test(after)) continue;
    // "kotak811", "card ka last 4 digit 1111", "ending 4821": part of a name or an account / card number
    const glued = text.slice(Math.max(0, sp.start - 8), sp.start);
    if (sp.hasDigits && /[\p{L}]$/u.test(glued) && !/(?:rs|inr|rupees?)$/i.test(glued)) continue;
    if (LAST_DIGITS.test(text.slice(Math.max(0, sp.start - 28), sp.start))) continue;
    if (NEGATED.test(after)) continue; // "10 hazaar nahi, 25 hazaar": not this one
    const currency = CURRENCY_BEFORE.test(before) || CURRENCY_AFTER.test(after);
    const debit = DEBIT_NEAR.test(after);
    if (opts.strict && !currency && !sp.hasMultiplier && !debit) continue;
    let score = 0;
    if (currency) score += 3;
    if (sp.hasMultiplier) score += 2;
    // "99 rupaye ka link bheja, phir 49,999 kat gaye": the number the money-gone verb follows is the loss
    if (debit) score += 2;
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
