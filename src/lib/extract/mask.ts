/**
 * Sensitive-number masking.
 *
 * Saathi must never store, show or output an OTP, PIN, CVV, password or card
 * number. This runs before any other extraction so those digits can never be
 * mistaken for an amount or a reference number either.
 */

export const MASK = '••••••';

const SECRET_WORDS = [
  'otp',
  'o\\.t\\.p\\.?',
  'o t p',
  'one[ -]time[ -]password',
  'm?pin',
  'upi pin',
  'atm pin',
  'cvv',
  'cvc',
  'password',
  'passcode',
  'pass code',
  'verification code',
  'security code',
  'ओटीपी',
  'ओ टी पी',
  'पिन',
  'सीवीवी',
  'पासवर्ड',
  'ఓటీపీ',
  'ఓటిపి',
  'ఒటిపి',
  'పిన్',
  'పాస్‌వర్డ్',
  'ಒಟಿಪಿ',
  'ಓಟಿಪಿ',
  'ಒಟಿಪಿಯನ್ನು',
  'ಪಿನ್',
  'ಪಾಸ್‌ವರ್ಡ್',
];

const SECRET = `(?:${SECRET_WORDS.join('|')})`;
// Small connector words that can sit between the keyword and the digits.
const CONNECT = `(?:is|was|tha|thi|hai|ha|number|no\\.?|code|ka|ki|ke|bola|bataya|diya|=|:|-|#|था|है|బతాయా|అంటే|ಅಂದರೆ)`;

const AFTER_KEYWORD = new RegExp(
  `(${SECRET}\\s*(?:${CONNECT}\\s*){0,3}[:#=-]?\\s*)(\\d(?:[ -]?\\d){2,7})(?![\\d,.])`,
  'giu',
);
const BEFORE_KEYWORD = new RegExp(
  `(?<![\\d,.₹])(\\d{4,8})(\\s*(?:was|is|tha|thi|hai|था|है)?\\s*(?:the|my|mera|meri|apna)?\\s*${SECRET})`,
  'giu',
);
const CARD_CONTIG = /(?<![\w@])\d{13,19}(?![\w@])/g;
const CARD_GROUPED = /(?<![\w@])\d{4}([ -])\d{4}\1\d{4}\1\d{1,7}(?![\w@])/g;
const SIX_DIGIT = /(?<![\w.,/:@₹-])(\d{6})(?![\w,.:/@])/g;

const MONEY_BEFORE = /(?:rs\.?|inr|₹|rupees?|rupay[ae]?|रु\.?|रुपये|रुपए|amount|amt|debited by|debited for|for)\s*$/i;
const MONEY_AFTER =
  /^\s*(?:rs|rupees?|rupay[ae]?|rupaye|ruppe|₹|\/-|रुपये|रुपए|రూపాయలు|రూపాయి|ರೂಪಾಯಿ|ರೂ|kat|cut|debit|gaye|gaya|gone|nikal|chale|poyindi|pōyindi|hogide|hogiddu|कट|गए|गये|నిలువ|పోయాయి|పోయింది|ಹೋಯಿತು|ಹೋಗಿದೆ|ಕಟ್)/i;

export interface MaskResult {
  text: string;
  count: number;
}

export function maskSensitive(input: string): MaskResult {
  let count = 0;
  let text = input;

  text = text.replace(CARD_GROUPED, () => {
    count++;
    return MASK;
  });
  text = text.replace(CARD_CONTIG, () => {
    count++;
    return MASK;
  });
  text = text.replace(AFTER_KEYWORD, (m: string, lead: string, digits: string, offset: number, whole: string) => {
    const after = whole.slice(offset + m.length, offset + m.length + 16);
    // "OTP bataya, 24999 kat gaye": the number after the OTP is the stolen amount.
    if (MONEY_AFTER.test(after) && digits.replace(/\D/g, '').length !== 6) return m;
    count++;
    return `${lead}${MASK}`;
  });
  text = text.replace(BEFORE_KEYWORD, (_m, _digits: string, tail: string) => {
    count++;
    return `${MASK}${tail}`;
  });
  text = text.replace(SIX_DIGIT, (m: string, _d: string, offset: number, whole: string) => {
    const before = whole.slice(Math.max(0, offset - 16), offset);
    const after = whole.slice(offset + m.length, offset + m.length + 16);
    if (MONEY_BEFORE.test(before) || MONEY_AFTER.test(after)) return m;
    count++;
    return MASK;
  });

  return { text, count };
}

/** Final safety net for any generated output. */
export function scrubOutput(text: string): string {
  return maskSensitive(text).text;
}
