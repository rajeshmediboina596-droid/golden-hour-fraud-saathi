/**
 * Call companion: the victim calls 1930 on speaker, Saathi listens to the officer and works out
 * what is being asked ("UTR number batayiye", "ఎంత డబ్బు పోయింది?", "which bank?") so the
 * right answer from the prepared complaint is on screen at once, large, digits spaced out.
 *
 * The person stays on the call and speaks for themselves: 1930 must hear the account holder.
 * Saathi does the thinking: it picks the field, says when something is missing, and spots
 * requests it must never help with (an OTP or PIN: real officers never ask) or that only the
 * person can answer (name, address).
 *
 * Pure and deterministic: keyword scoring over all 11 scripts plus romanised speech.
 */
import { bankName, formatINR, formatPhone } from './extract';
import { groupDigits } from './generate/format';
import type { Fields } from './types';

export type Topic =
  | 'otp'
  | 'utr'
  | 'amount'
  | 'time'
  | 'bank'
  | 'account'
  | 'fraudsterPhone'
  | 'fraudsterUpi'
  | 'payee'
  | 'fraudType'
  | 'ack'
  | 'personal';

/**
 * Keywords per topic. Latin keywords match whole words only ("pin" must not fire on "shopping");
 * Indic keywords match as substrings (inflections attach to the stem).
 * A longer keyword scores more, so "transaction id" beats "id" and "upi ref" is a UTR question.
 */
const KEYWORDS: Record<Topic, string[]> = {
  otp: ['otp', 'pin', 'upi pin', 'atm pin', 'cvv', 'password', 'passcode', 'one time password', 'ओटीपी', 'पिन', 'पासवर्ड', 'ఓటీపీ', 'పిన్', 'పాస్‌వర్డ్', 'ಒಟಿಪಿ', 'ಓಟಿಪಿ', 'ಪಿನ್', 'ஓடிபி', 'ஓ.டி.பி', 'பின்', 'ഒടിപി', 'പിൻ', 'ওটিপি', 'পিন', 'ઓટીપી', 'પિન', 'ਓਟੀਪੀ', 'ਪਿੰਨ', 'ଓଟିପି', 'ପିନ'],
  utr: [
    'utr', 'u t r', 'transaction id', 'transaction number', 'transaction no', 'txn', 'txn id', 'reference', 'reference number', 'ref no', 'ref number', 'rrn', 'upi ref', 'upi reference', 'transaction ka number',
    'यूटीआर', 'ट्रांजैक्शन', 'ट्रांजेक्शन', 'ट्रांज़ैक्शन', 'लेनदेन', 'लेन-देन', 'रेफरेंस',
    'యూటీఆర్', 'ట్రాన్సాక్షన్', 'లావాదేవీ', 'రిఫరెన్స్',
    'ಯುಟಿಆರ್', 'ಟ್ರಾನ್ಸಾಕ್ಷನ್', 'ವಹಿವಾಟು', 'ರೆಫರೆನ್ಸ್',
    'பரிவர்த்தனை', 'ட்ரான்ஸாக்ஷன்', 'யுடிஆர்', 'ഇടപാട്', 'ട്രാൻസാക്ഷൻ', 'യുടിആർ', 'व्यवहार', 'লেনদেন', 'ট্রানজ্যাকশন', 'ইউটিআর', 'વ્યવહાર', 'ટ્રાન્ઝેક્શન', 'યુટીઆર', 'ਲੈਣ-ਦੇਣ', 'ਟ੍ਰਾਂਜ਼ੈਕਸ਼ਨ', 'ਯੂਟੀਆਰ', 'କାରବାର', 'ଟ୍ରାଞ୍ଜାକ୍ସନ', 'ୟୁଟିଆର',
  ],
  amount: [
    'amount', 'how much', 'how many rupees', 'kitna', 'kitne', 'kitni', 'rupees', 'rupaye', 'kitna paisa', 'entha', 'enta', 'eshtu', 'evvalavu', 'ethra', 'kiti',
    'रकम', 'राशि', 'कितने', 'कितना', 'कितनी', 'रुपये', 'ఎంత', 'మొత్తం', 'డబ్బు ఎంత', 'ಎಷ್ಟು', 'ಮೊತ್ತ', 'எவ்வளவு', 'தொகை', 'എത്ര', 'തുക', 'किती', 'रक्कम', 'কত টাকা', 'কত', 'পরিমাণ', 'કેટલા', 'રકમ', 'ਕਿੰਨੇ', 'ਰਕਮ', 'କେତେ', 'ପରିମାଣ',
  ],
  time: [
    'what time', 'when', 'time', 'date', 'which day', 'kab', 'kis din', 'kitne baje', 'baje', 'samay', 'eppudu', 'yavaga', 'eppo', 'eppol', 'kevha',
    'समय', 'कब', 'तारीख', 'तारीख़', 'कितने बजे', 'టైం', 'టైమ్', 'ఎప్పుడు', 'సమయం', 'తేదీ', 'ಯಾವಾಗ', 'ಸಮಯ', 'ದಿನಾಂಕ', 'ಟೈಮ್', 'எப்போது', 'நேரம்', 'தேதி', 'എപ്പോൾ', 'സമയം', 'തീയതി', 'केव्हा', 'वेळ', 'কখন', 'সময়', 'তারিখ', 'ક્યારે', 'સમય', 'તારીખ', 'ਕਦੋਂ', 'ਸਮਾਂ', 'ਤਾਰੀਖ', 'କେବେ', 'ସମୟ', 'ତାରିଖ',
  ],
  bank: ['bank', 'which bank', 'bank name', 'बैंक', 'బ్యాంక్', 'బ్యాంకు', 'ಬ್ಯಾಂಕ್', 'ಬ್ಯಾಂಕು', 'வங்கி', 'ബാങ്ക്', 'बँक', 'ব্যাংক', 'ব্যাঙ্ক', 'બેંક', 'ਬੈਂਕ', 'ବ୍ୟାଙ୍କ'],
  account: [
    'account number', 'account no', 'a c number', 'last four', 'last 4', 'last four digits', 'khata number', 'khate ka number',
    'खाता', 'खाते', 'अकाउंट नंबर', 'అకౌంట్ నంబర్', 'ఖాతా', 'ಖಾತೆ', 'ಅಕೌಂಟ್ ನಂಬರ್', 'கணக்கு எண்', 'அக்கவுண்ட் நம்பர்', 'അക്കൗണ്ട് നമ്പർ', 'खाते क्रमांक', 'অ্যাকাউন্ট নম্বর', 'খাতা', 'ખાતા', 'એકાઉન્ટ નંબર', 'ਖਾਤਾ', 'ਅਕਾਊਂਟ ਨੰਬਰ', 'ଆକାଉଣ୍ଟ ନମ୍ବର', 'ଖାତା',
  ],
  fraudsterPhone: [
    'which number', 'what number called', 'caller', 'called you', 'call came', 'who called', 'fraud number', 'fraudster', 'scammer', 'suspect', 'suspect number', 'kis number', 'kisne call', 'kaun sa number', 'number se call',
    'किस नंबर', 'किसने', 'कॉल करने वाले', 'फ्रॉड', 'ठग', 'ఏ నంబర్', 'ఎవరు కాల్', 'ఫ్రాడ్', 'మోసగాడు', 'ಯಾವ ನಂಬರ್', 'ಯಾರು ಕರೆ', 'ವಂಚಕ', 'ಫ್ರಾಡ್', 'எந்த நம்பர்', 'யார் அழைத்தார்', 'மோசடி', 'ഏത് നമ്പർ', 'ആരാണ് വിളിച്ചത്', 'कोणत्या नंबर', 'কোন নম্বর', 'প্রতারক', 'કયા નંબર', 'ઠગ', 'ਕਿਹੜੇ ਨੰਬਰ', 'ਠੱਗ', 'କେଉଁ ନମ୍ବର', 'ଠକ',
  ],
  fraudsterUpi: ['upi id', 'upi', 'vpa', 'upi address', 'यूपीआई', 'యూపీఐ', 'ಯುಪಿಐ', 'யுபிஐ', 'യുപിഐ', 'ইউপিআই', 'યુપીઆઈ', 'ਯੂਪੀਆਈ', 'ୟୁପିଆଇ'],
  payee: [
    'beneficiary', 'payee', 'to whom', 'whose account', 'which account did', 'kisko', 'kis ko', 'kiske khate',
    'किसको', 'किसे', 'किसके खाते', 'ఎవరికి', 'ಯಾರಿಗೆ', 'யாருக்கு', 'ആർക്ക്', 'कोणाला', 'কাকে', 'કોને', 'ਕਿਸ ਨੂੰ', 'କାହାକୁ',
  ],
  fraudType: [
    'what happened', 'how did it happen', 'how did this happen', 'explain', 'tell me what happened', 'kya hua', 'kaise hua', 'kya hua tha', 'emaindi', 'enaythu',
    'क्या हुआ', 'कैसे हुआ', 'ఏమైంది', 'ఏం జరిగింది', 'ఎలా జరిగింది', 'ಏನಾಯಿತು', 'ಏನಾಯ್ತು', 'ಹೇಗಾಯಿತು', 'என்ன நடந்தது', 'എന്ത് സംഭവിച്ചു', 'काय झाले', 'কী হয়েছে', 'কি হয়েছে', 'શું થયું', 'ਕੀ ਹੋਇਆ', 'କଣ ହେଲା',
  ],
  ack: [
    'acknowledgement', 'acknowledgment', 'ack number', 'complaint number', 'complaint id', 'note down', 'write down', 'likh lo', 'likhiye', 'note kar',
    'शिकायत नंबर', 'लिख लीजिए', 'लिख लो', 'నోట్ చేసుకోండి', 'రాసుకోండి', 'ಬರೆದುಕೊಳ್ಳಿ', 'ಬರ್ಕೊಳ್ಳಿ', 'எழுதிக்கொள்ளுங்கள்', 'എഴുതിക്കോളൂ', 'लिहून घ्या', 'লিখে নিন', 'લખી લો', 'ਲਿਖ ਲਓ', 'ଲେଖି ନିଅନ୍ତୁ',
  ],
  personal: [
    'your name', 'name', 'naam', 'address', 'pata', 'email', 'aadhaar', 'aadhar', 'date of birth', 'your mobile', 'your number', 'registered mobile', 'pin code', 'pincode', 'age',
    'नाम', 'पता', 'आधार', 'పేరు', 'చిరునామా', 'అడ్రస్', 'ఆధార్', 'ಹೆಸರು', 'ವಿಳಾಸ', 'ಆಧಾರ್', 'பெயர்', 'முகவரி', 'ആധാർ', 'പേര്', 'വിലാസം', 'नाव', 'पत्ता', 'নাম', 'ঠিকানা', 'નામ', 'સરનામું', 'ਨਾਮ', 'ਪਤਾ', 'ନାମ', 'ଠିକଣା',
  ],
};

/** When two topics score the same, the more important one wins (safety first). */
const PRIORITY: Topic[] = ['otp', 'utr', 'fraudsterUpi', 'fraudsterPhone', 'account', 'payee', 'amount', 'time', 'bank', 'fraudType', 'ack', 'personal'];

const isLatin = (kw: string): boolean => /^[a-z0-9 ]+$/.test(kw);

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}@./-]+/gu, ' ').replace(/\s+/g, ' ').trim()} `;
}

function scoreTopic(norm: string, topic: Topic): number {
  let score = 0;
  for (const kw of KEYWORDS[topic]) {
    const hit = isLatin(kw) ? norm.includes(` ${kw} `) : norm.includes(kw);
    if (hit) score = Math.max(score, kw.length + (kw.includes(' ') ? 2 : 0));
  }
  return score;
}

/**
 * What the officer is asking for, best first (at most two: "amount and time?" gets both).
 * Empty when nothing in the sentence is a question we can help with.
 */
export function detectTopics(text: string): Topic[] {
  const norm = normalize(text);
  if (norm.trim().length < 2) return [];
  const scores = new Map<Topic, number>();
  for (const topic of PRIORITY) {
    const s = scoreTopic(norm, topic);
    if (s > 0) scores.set(topic, s);
  }
  // "pin code" is part of an address, not a PIN
  if (/ pin ?code /.test(norm)) scores.delete('otp');
  // a UTR / account / UPI question mentions "bank" or "number" in passing: the specific one wins
  if (scores.has('account') || scores.has('utr')) scores.delete('bank');
  if (scores.has('utr')) scores.delete('fraudsterUpi');
  // "the fraudster's UPI ID": the UPI words decide, "fraudster" only says whose
  if (scores.has('fraudsterUpi')) scores.delete('fraudsterPhone');
  if (scores.has('payee') || scores.has('fraudsterUpi') || scores.has('fraudsterPhone') || scores.has('utr')) scores.delete('personal');
  if (scores.has('otp')) return ['otp']; // never pair a PIN request with an answer
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1] || PRIORITY.indexOf(a[0]) - PRIORITY.indexOf(b[0]));
  if (!ranked.length) return [];
  const [first, second] = ranked;
  // a second topic only when it is as clearly asked as the first ("amount and time")
  return second && second[1] >= first[1] * 0.6 ? [first[0], second[0]] : [first[0]];
}

export type AnswerKind = 'value' | 'missing' | 'warning' | 'yourself' | 'note';

export interface Answer {
  topic: Topic;
  kind: AnswerKind;
  /** what to show, large ("6331 1234 5678", "₹24,999"); empty for warnings and prompts */
  value: string;
  /** spoken form: long numbers digit by digit */
  speak: string;
}

const spell = (digits: string): string => digits.split('').join(' ');

/** The answer to one topic, from the prepared complaint. Never invents anything. */
export function answerFor(topic: Topic, f: Fields, opts: { fraudLabel?: (ft: NonNullable<Fields['fraudType']>) => string; timeLabel?: (label: string) => string } = {}): Answer {
  const value = (v: string | undefined, speak?: string): Answer => (v ? { topic, kind: 'value', value: v, speak: speak ?? v } : { topic, kind: 'missing', value: '', speak: '' });
  switch (topic) {
    case 'otp':
      return { topic, kind: 'warning', value: '', speak: '' };
    case 'personal':
      return { topic, kind: 'yourself', value: '', speak: '' };
    case 'ack':
      return { topic, kind: 'note', value: '', speak: '' };
    case 'utr': {
      if (!f.utr) return value(undefined);
      const shown = /^\d{12}$/.test(f.utr) ? groupDigits(f.utr) : f.utr;
      return value(shown, /^\d+$/.test(f.utr) ? groupDigits(f.utr).split(' ').map(spell).join(', ') : f.utr.split('').join(' '));
    }
    case 'amount':
      return value(f.amount ? formatINR(f.amount) : undefined);
    case 'time':
      return value(f.time ? (opts.timeLabel ? opts.timeLabel(f.time.label) : f.time.label) : undefined);
    case 'bank':
      return value(f.bank ? bankName(f.bank) : undefined);
    case 'account':
      return value(f.accountLast4 ? `XXXX ${f.accountLast4}` : undefined, f.accountLast4 ? spell(f.accountLast4) : undefined);
    case 'fraudsterPhone':
      if (f.fraudsterPhone) return value(formatPhone(f.fraudsterPhone), f.fraudsterPhone.replace(/\D/g, '').replace(/^(\d{5})(\d{5})$/, '$1 $2').split(' ').map(spell).join(', '));
      return value(f.fraudsterUpi, f.fraudsterUpi?.replace('@', ' at '));
    case 'fraudsterUpi':
      if (f.fraudsterUpi) return value(f.fraudsterUpi, f.fraudsterUpi.replace('@', ' at '));
      return f.fraudsterPhone ? value(formatPhone(f.fraudsterPhone), spell(f.fraudsterPhone.replace(/\D/g, ''))) : value(undefined);
    case 'payee': {
      const v = f.payeeName ?? f.fraudsterUpi ?? (f.fraudsterPhone ? formatPhone(f.fraudsterPhone) : undefined);
      return value(v, v?.replace('@', ' at '));
    }
    case 'fraudType':
      return value(f.fraudType && opts.fraudLabel ? opts.fraudLabel(f.fraudType) : undefined);
  }
}

/** Topics shown as tap tiles (the fallback when the mic cannot hear the call), in the order 1930 usually asks. */
export const TILE_TOPICS: Topic[] = ['amount', 'time', 'bank', 'utr', 'fraudsterPhone', 'fraudsterUpi', 'account', 'payee', 'fraudType'];

/** Keep only the tail of a long running transcript: the officer's latest question. */
export function latestQuestion(transcript: string, maxWords = 14): string {
  const words = transcript.trim().split(/\s+/);
  return words.slice(-maxWords).join(' ');
}
