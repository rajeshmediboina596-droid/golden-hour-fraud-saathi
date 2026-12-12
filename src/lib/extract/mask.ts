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
  // Tamil, Malayalam, Bengali, Gujarati, Punjabi, Odia (Marathi shares the Hindi spelling)
  'ஓடிபி',
  'ഒടിപി',
  'ওটিপি',
  'পিন',
  'ઓટીપી',
  'પિન',
  'ਓਟੀਪੀ',
  'ਪਿੰਨ',
  'ଓଟିପି',
  'ପିନ',
].map((w) => w.normalize('NFC'));

const SECRET = `(?:${SECRET_WORDS.join('|')})`;
// Small connector words that can sit between the keyword and the digits.
const CONNECT = `(?:is|was|tha|thi|hai|ha|number|no\\.?|code|ka|ki|ke|bola|bataya|diya|=|:|-|#|था|है|బతాయా|అంటే|ಅಂದರೆ)`;

const AFTER_KEYWORD = new RegExp(
  `(${SECRET}\\s*(?:${CONNECT}\\s*){0,3}[:#=-]?\\s*)(\\d(?:[ -]?\\d){2,7})(?!\\d|[,.]\\d)`,
  'giu',
);
const BEFORE_KEYWORD = new RegExp(
  `(?<![\\d,.₹])(\\d{4,8})(\\s*(?:was|is|tha|thi|hai|था|है)?\\s*(?:the|my|mera|meri|apna)?\\s*${SECRET})`,
  'giu',
);
const CARD_CONTIG = /(?<![\w@])\d{13,19}(?![\w@])/g;
const CARD_GROUPED = /(?<![\w@])\d{4}([ -])\d{4}\1\d{4}\1\d{1,7}(?![\w@])/g;
// sentence punctuation ("482913.", "482913,") still ends the number; "4,82,913" / "4.5" do not
const SIX_DIGIT = /(?<![\w.,/:@₹-])(\d{6})(?![\w@]|[,.:/]\d)/g;
/** a labelled transaction reference ("Txn ID 1234567890123") is not a card unless it passes the card checksum */
const REF_LABEL = /(?:utr|rrn|ref(?:erence)?|txn|transaction|upi)\s*(?:id|no\.?|number)?\s*[:.#-]?\s*$/i;

const MONEY_BEFORE =
  /(?:rs\.?|inr|₹|rupees?|rupay[ae]?|रु\.?|रुपये|रुपए|amount|amt|debited by|debited for|for|lost|lose|loss of|worth|total|kul|of)\s*$/i;
/** A bare 6-digit number (no OTP word) followed by these is money: "maine 150000 bheja", "150000 ka fraud". */
const MONEY_AFTER_LOOSE =
  /^\s*(?:bhej|transfer|sent|paid|lost|le (?:liye|liya|li|gaya|gaye)|liye|nikale|ka (?:fraud|nuksan|nuksaan|loss|chuna)|ki (?:thagi|chori)|loot|chori|thag|भेज|ट्रांसफर|का (?:फ्रॉड|नुकसान)|ले (?:लिए|गए|लिया))/iu;
/** "OTP bataya, 150000 kat gaye": a telling-verb between the word OTP and the number means the number is separate. */
const TOLD_VERB = /(?:bataya|btaya|diya|bola|share kiya|de diya|बताया|दिया|बोला)\s*[:,-]?\s*$/iu;

function luhn(d: string): boolean {
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}
const MONEY_AFTER = new RegExp(
  String.raw`^\s*(?:rs|rupees?|rupay[ae]?|rupaye|ruppe|taka|₹|\/-|रुपये|रुपए|రూపాయలు|రూపాయి|ರೂಪಾಯಿ|ರೂ|ரூபாய்|രൂപ|টাকা|રૂપિયા|ਰੁਪਏ|ଟଙ୍କା|kat|cut|debit|gaye|gaya|gone|nikal|chale|poyindi|pōyindi|hogide|hogiddu|कट|गए|गये|गेले|నిలువ|పోయాయి|పోయింది|ಹೋಯಿತು|ಹೋಗಿದೆ|ಕಟ್|போச்சு|போனது|പോയി|কেটে|গেছে|ગયા|કપાઈ|ਕੱਟ|ਗਏ|କଟି|ଗଲା)`.normalize('NFC'),
  'i',
);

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
  text = text.replace(CARD_CONTIG, (m: string, offset: number, whole: string) => {
    if (REF_LABEL.test(whole.slice(Math.max(0, offset - 24), offset)) && !luhn(m)) return m;
    count++;
    return MASK;
  });
  text = text.replace(AFTER_KEYWORD, (m: string, lead: string, digits: string, offset: number, whole: string) => {
    const after = whole.slice(offset + m.length, offset + m.length + 16);
    // "OTP bataya, 24999 kat gaye": the number after the OTP is the stolen amount.
    if (MONEY_AFTER.test(after) && (digits.replace(/\D/g, '').length !== 6 || TOLD_VERB.test(lead))) return m;
    count++;
    return `${lead}${MASK}`;
  });
  text = text.replace(BEFORE_KEYWORD, (m: string, _digits: string, tail: string, offset: number, whole: string) => {
    // "Rs 5000 PIN daal ke bheja": a rupee amount right before the word PIN is still money
    if (MONEY_BEFORE.test(whole.slice(Math.max(0, offset - 16), offset))) return m;
    count++;
    return `${MASK}${tail}`;
  });
  text = text.replace(SIX_DIGIT, (m: string, _d: string, offset: number, whole: string) => {
    const before = whole.slice(Math.max(0, offset - 16), offset);
    const after = whole.slice(offset + m.length, offset + m.length + 16);
    if (MONEY_BEFORE.test(before) || MONEY_AFTER.test(after) || MONEY_AFTER_LOOSE.test(after)) return m;
    count++;
    return MASK;
  });

  return { text, count };
}

/** Final safety net for any generated output. */
export function scrubOutput(text: string): string {
  return maskSensitive(text).text;
}
