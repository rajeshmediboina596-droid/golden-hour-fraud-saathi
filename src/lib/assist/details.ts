/**
 * The person's own details, pulled out of each message so replies can quote them back
 * ("₹24,999 from SBI, just now") and never ask for something already said.
 * Reuses the deterministic complaint extractor, so OTP / card numbers are masked first.
 */
import { bankShort, extract, formatINR, formatPhone } from '../extract';
import { localizeTime } from '../i18n';
import type { Fields, Lang } from '../types';

export type DetailKey = 'amount' | 'bank' | 'time' | 'utr' | 'phone' | 'upi' | 'app' | 'otp';

export interface Details {
  fields: Fields;
  /** apps / services the person named (WhatsApp, Instagram, AnyDesk...) */
  apps: string[];
  /** how many OTP / card-like numbers were hidden */
  masked: number;
}

const APPS: Array<[RegExp, string]> = [
  [/whats\s?app|watsapp|whatsap|व्हाट्स|वॉट्स|व्हॉट्स|వాట్సా|ವಾಟ್ಸಾ|வாட்ஸ|வாட்ச|വാട്സ|വാട്ട്സ|হোয়াটস|વોટ્સ|વ્હોટ્સ|ਵਟਸ|ਵ੍ਹਟਸ|ହ୍ୱାଟସ|ୱାଟସ/iu, 'WhatsApp'],
  [/insta(gram)?|इंस्टा|इन्स्टा|ఇన్‌స్టా|ఇన్స్టా|ಇನ್‌ಸ್ಟಾ|ಇನ್ಸ್ಟಾ|இன்ஸ்டா|ഇൻസ്റ്റ|ইনস্টা|ઇન્સ્ટા|ਇੰਸਟਾ|ଇନଷ୍ଟା/iu, 'Instagram'],
  [/facebook|\bfb\b|फेसबुक|ఫేస్‌బుక్|ಫೇಸ್‌ಬುಕ್/iu, 'Facebook'],
  [/telegram|टेलीग्राम|టెలిగ్రామ్|ಟೆಲಿಗ್ರಾಮ್/iu, 'Telegram'],
  [/any\s?desk|एनीडेस्क/iu, 'AnyDesk'],
  [/team\s?viewer/iu, 'TeamViewer'],
  [/phone\s?pe|फोनपे/iu, 'PhonePe'],
  [/g\s?pay|google pay|गूगल पे/iu, 'Google Pay'],
  [/paytm|पेटीएम/iu, 'Paytm'],
  [/\bolx\b/iu, 'OLX'],
  [/gmail|जीमेल/iu, 'Gmail'],
  [/snapchat/iu, 'Snapchat'],
];

/** Helpline numbers people mention ("how do I call 1930?"): never an amount unless said with ₹ / rupees. */
const HELPLINES = new Set([1930, 112, 100, 1098, 181, 14416, 1915, 155260]);
const CURRENCY = '(?:₹|rs\\.?|inr|rupees?|rupaye|रु\\.?|रुपये|रुपए|रुपया|ரூபாய்|രൂപ|টাকা|રૂપિયા|ਰੁਪਏ|ଟଙ୍କା|రూపాయలు|ರೂಪಾಯಿ)';

function spokenAsMoney(text: string, n: number): boolean {
  return new RegExp(`${CURRENCY}\\s*${n}(?!\\d)|(?<!\\d)${n}\\s*(?:/-|${CURRENCY})`, 'iu').test(text);
}

export function readDetails(text: string, now: Date = new Date()): Details {
  const r = extract(text, { now });
  const apps = APPS.filter(([re]) => re.test(text)).map(([, name]) => name);
  const fields = { ...r.fields };
  if (fields.amount && HELPLINES.has(fields.amount) && !spokenAsMoney(text, fields.amount)) delete fields.amount;
  return { fields, apps, masked: r.maskedCount };
}

export function mergeDetails(a: Details, b: Details): Details {
  return {
    fields: { ...a.fields, ...Object.fromEntries(Object.entries(b.fields).filter(([, v]) => v !== undefined && v !== '')) },
    apps: [...new Set([...a.apps, ...b.apps])],
    masked: a.masked + b.masked,
  };
}

export const emptyDetails = (): Details => ({ fields: {}, apps: [], masked: 0 });

export function has(d: Details, key: DetailKey): boolean {
  const f = d.fields;
  switch (key) {
    case 'amount':
      return Boolean(f.amount);
    case 'bank':
      return Boolean(f.bank);
    case 'time':
      return Boolean(f.time?.label);
    case 'utr':
      return Boolean(f.utr);
    case 'phone':
      return Boolean(f.fraudsterPhone);
    case 'upi':
      return Boolean(f.fraudsterUpi);
    case 'app':
      return d.apps.length > 0;
    case 'otp':
      return f.fraudType === 'otp_shared' || Boolean(f.fraudTags?.includes('otp_shared')) || f.fraudType === 'remote_access';
  }
}

/** Short, language-neutral chips: "₹24,999 · SBI · UTR 407112345678 · 98765 43210 · WhatsApp" */
export function detailChips(d: Details, lang: Lang = 'en'): string[] {
  const f = d.fields;
  const out: string[] = [];
  if (f.amount) out.push(formatINR(f.amount));
  if (f.time?.label) out.push(localizeTime(f.time.label, lang));
  if (f.bank) out.push(bankShort(f.bank));
  if (f.utr) out.push(`UTR ${f.utr}`);
  if (f.fraudsterPhone) out.push(formatPhone(f.fraudsterPhone));
  if (f.fraudsterUpi) out.push(f.fraudsterUpi);
  out.push(...d.apps);
  return out;
}
