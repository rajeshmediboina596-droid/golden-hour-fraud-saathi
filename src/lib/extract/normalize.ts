/**
 * Text normalisation shared by all extractors:
 * - native-script digits (०-९, ౦-౯, ೦-೯) to ASCII
 * - spoken "at the rate" to "@"
 * - spoken / spaced digit sequences ("nine eight seven six ...", "6331 1234 5678") joined into one number
 */

const DIGIT_BLOCKS: Array<[number, number]> = [
  [0x0966, 0x096f], // Devanagari
  [0x0c66, 0x0c6f], // Telugu
  [0x0ce6, 0x0cef], // Kannada
  [0x0be6, 0x0bef], // Tamil
  [0x0d66, 0x0d6f], // Malayalam
  [0x09e6, 0x09ef], // Bengali
  [0x0ae6, 0x0aef], // Gujarati
  [0x0a66, 0x0a6f], // Gurmukhi
  [0x0b66, 0x0b6f], // Odia
  [0xff10, 0xff19], // full width
];

export function toAsciiDigits(s: string): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    const block = DIGIT_BLOCKS.find(([a, b]) => cp >= a && cp <= b);
    out += block ? String(cp - block[0]) : ch;
  }
  return out;
}

/** Single digit words in en / hi / te / kn (script and romanised). */
export const DIGIT_WORDS: Record<string, string> = {
  zero: '0', oh: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9',
  shunya: '0', shoonya: '0', ek: '1', do: '2', teen: '3', char: '4', chaar: '4', paanch: '5', panch: '5', chhe: '6', chhah: '6',
  saat: '7', aath: '8', nau: '9',
  शून्य: '0', ज़ीरो: '0', जीरो: '0', एक: '1', दो: '2', तीन: '3', चार: '4', पांच: '5', पाँच: '5', छह: '6', छः: '6', छे: '6', सात: '7', आठ: '8', नौ: '9',
  sunna: '0', okati: '1', rendu: '2', moodu: '3', mudu: '3', nalugu: '4', aidu: '5', aaru: '6', edu: '7', enimidi: '8', tommidi: '9',
  సున్నా: '0', ఒకటి: '1', రెండు: '2', మూడు: '3', నాలుగు: '4', ఐదు: '5', ఆరు: '6', ఏడు: '7', ఎనిమిది: '8', తొమ్మిది: '9',
  sonne: '0', ondu: '1', eradu: '2', mooru: '3', naalku: '4', nalku: '4', elu: '7', entu: '8', ombattu: '9',
  ಸೊನ್ನೆ: '0', ಒಂದು: '1', ಎರಡು: '2', ಮೂರು: '3', ನಾಲ್ಕು: '4', ಐದು: '5', ಆರು: '6', ಏಳು: '7', ಎಂಟು: '8', ಒಂಬತ್ತು: '9',
};

const REPEAT_WORDS: Record<string, number> = { double: 2, triple: 3, डबल: 2, ट्रिपल: 3, డబుల్: 2, ಡಬಲ್: 2 };

function digitValue(token: string): string | null {
  if (/^\d{1,5}$/.test(token)) return token;
  const w = DIGIT_WORDS[token.toLowerCase()];
  return w ?? null;
}

/** Metro STD codes with 8-digit local numbers: Delhi, Pune, Mumbai, Kolkata, Hyderabad, Chennai, Ahmedabad, Bengaluru. */
export const METRO_STD = new Set(['011', '020', '022', '033', '040', '044', '079', '080']);

/**
 * Join runs of digit tokens when together they make a long number (>= 8 digits),
 * which is how people read out phone numbers and UTRs.
 */
export function joinSpokenDigits(s: string): string {
  const tokens = s.split(/(\s+)/);
  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (!isDigitish(tok)) {
      out.push(tok);
      i++;
      continue;
    }
    // gather a run of digit-ish tokens separated by whitespace
    let j = i;
    let lastDigitTok = i;
    let digits = '';
    let words = 0;
    let repeat = 1;
    let trail = '';
    while (j < tokens.length) {
      const t = tokens[j];
      if (/^\s+$/.test(t) || t === '') {
        j++;
        continue;
      }
      if (!isDigitish(t)) break;
      const { core, punct } = splitPunct(t);
      const rep = REPEAT_WORDS[core.toLowerCase()];
      if (rep) {
        repeat = rep;
      } else {
        const v = digitValue(core)!;
        digits += v.length === 1 ? v.repeat(repeat) : v;
        repeat = 1;
      }
      words++;
      lastDigitTok = j;
      j++;
      if (punct) {
        trail = punct;
        break;
      }
    }
    // long runs are phones / UTRs; short runs right after "OTP" / "PIN" are secrets the masker must see as one number
    const secret = digits.length >= 3 && digits.length < 8 && words >= 3 && nearSecretWord(out);
    // "080 4567 8901": a metro STD code said or typed apart from the 8 digits after it is a landline, not a mobile
    // that starts 80: keep a hyphen after the code so the mobile pattern cannot swallow it
    const std = tok.length === 3 && METRO_STD.has(tok) ? tok : '';
    if (std && words >= 2 && digits.length === 11 && digits.startsWith(std)) {
      out.push(`${std}-${digits.slice(3)}${trail}`);
      i = lastDigitTok + 1;
    } else if ((words >= 2 && digits.length >= 8 && digits.length <= 22) || secret) {
      out.push(digits + trail);
      i = lastDigitTok + 1;
    } else {
      out.push(tok);
      i++;
    }
  }
  return out.join('');
}

const SECRET_TOKENS = new Set([
  'otp', 'pin', 'mpin', 'cvv', 'cvc', 'password', 'passcode', 'code',
  'ओटीपी', 'पिन', 'सीवीवी', 'पासवर्ड', 'ఓటీపీ', 'ఓటిపి', 'ఒటిపి', 'పిన్', 'ಒಟಿಪಿ', 'ಓಟಿಪಿ', 'ಪಿನ್',
]);

/** Is an OTP / PIN / CVV word among the last few words already emitted? */
function nearSecretWord(out: string[]): boolean {
  let seen = 0;
  for (let k = out.length - 1; k >= 0 && seen < 4; k--) {
    if (/^\s*$/.test(out[k])) continue;
    seen++;
    const w = splitPunct(out[k]).core.toLowerCase().replace(/[:#=-]+$/, '');
    if (SECRET_TOKENS.has(w)) return true;
  }
  return false;
}

function splitPunct(t: string): { core: string; punct: string } {
  // `s`: a token can be a run of line breaks (pasted SMS); without dotAll the match was null and extract() threw
  const m = /^(.*?)([.,;!?]*)$/su.exec(t)!;
  return { core: m[1], punct: m[2] };
}

function isDigitish(t: string): boolean {
  const { core } = splitPunct(t);
  if (core === '') return false;
  return digitValue(core) !== null || REPEAT_WORDS[core.toLowerCase()] !== undefined;
}

const AT_THE_RATE = /\s*(?:at\s*the\s*rate(?:\s*of)?|at-the-rate|एट\s*द\s*रेट|एट\s*दी\s*रेट|ఎట్\s*ద\s*రేట్|ಅಟ್\s*ದ\s*ರೇಟ್)\s*/giu;

export const UPI_HANDLES = [
  'ybl', 'ibl', 'axl', 'oksbi', 'okaxis', 'okhdfcbank', 'okicici', 'paytm', 'ptyes', 'ptaxis', 'pthdfc', 'ptsbi', 'upi',
  'apl', 'yapl', 'freecharge', 'axisbank', 'icici', 'hdfcbank', 'sbi', 'kotak', 'kkbk', 'pnb', 'barodampay', 'cnrb',
  'unionbank', 'idfcbank', 'indus', 'yesbank', 'jupiteraxis', 'fbl', 'ikwik', 'waaxis', 'wahdfcbank', 'wasbi', 'waicici',
  'airtel', 'jio', 'postbank', 'aubank', 'rbl', 'federal', 'dbs', 'abfspay', 'slice', 'naviaxis', 'superyes', 'amazonpay',
];

const SPOKEN_AT_HANDLE = new RegExp(`([a-z0-9._-]{2,})\\s+at\\s+(${UPI_HANDLES.join('|')})\\b`, 'gi');

/** "ramesh dot kumar@oksbi" -> "ramesh.kumar@oksbi" (only inside something that ends in @handle) */
const SPOKEN_DOT = /([a-z0-9])\s+(?:dot|डॉट|underscore|अंडरस्कोर)\s+(?=[a-z0-9][a-z0-9._-]*(?:\s+(?:dot|डॉट|underscore|अंडरस्कोर)\s+[a-z0-9._-]+)*@)/giu;

export function normalizeUpiSpeech(s: string): string {
  let t = s
    .replace(AT_THE_RATE, '@')
    .replace(SPOKEN_AT_HANDLE, '$1@$2')
    .replace(/([\w.-])\s+@\s*([a-z])/gi, '$1@$2')
    .replace(/([\w.-])@\s+([a-z])/gi, '$1@$2');
  for (let i = 0; i < 4; i++) {
    const next = t.replace(SPOKEN_DOT, (m, c: string) => `${c}${/under|अंडर/i.test(m) ? '_' : '.'}`);
    if (next === t) break;
    t = next;
  }
  return t;
}

export function normalize(s: string): string {
  let t = toAsciiDigits(s.normalize('NFC'));
  t = t.replace(/‌|‍/g, (m) => m); // keep ZWNJ/ZWJ: Indic words depend on them
  t = normalizeUpiSpeech(t);
  t = joinSpokenDigits(t);
  return t;
}
