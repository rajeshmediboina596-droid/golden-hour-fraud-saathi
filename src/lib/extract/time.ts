import type { TimeInfo } from '../types';
import { wordValue } from './numbers';

/**
 * When did it happen? Handles "just now", "abhi", "ఇప్పుడే", "ಈಗ ತಾನೇ", "10 minutes ago",
 * "aaj subah 10:30", "kal raat", "2 baje", explicit HH:MM, dd/mm[/yy], "27 Nov".
 * Produces an English label (the complaint is filed in English) and an ISO timestamp when possible.
 */

export interface TimeMatch {
  info: TimeInfo;
  raws: string[];
}

const NOW_WORDS = [
  'just now', 'right now', 'abhi abhi', 'abhi', 'abi', 'turant', 'just happened', 'few minutes ago', 'a few minutes ago',
  'अभी अभी', 'अभी-अभी', 'अभी', 'थोड़ी देर पहले', 'ippude', 'ippudu', 'ఇప్పుడే', 'ఇప్పుడు', 'కాసేపటి క్రితం',
  'eega taane', 'eegashte', 'ega', 'ಈಗ ತಾನೇ', 'ಈಗತಾನೇ', 'ಈಗಷ್ಟೇ', 'ಈಗ', 'ಸ್ವಲ್ಪ ಹೊತ್ತಿನ ಹಿಂದೆ',
  // Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia (longest first)
  'இப்போதுதான்', 'இப்பதான்', 'இப்போது', 'ഇപ്പോൾ തന്നെ', 'ഇപ്പോൾ', 'आत्ताच', 'आत्ता', 'এইমাত্র', 'এখনই',
  'હમણાં જ', 'હમણાં', 'ਹੁਣੇ ਹੁਣੇ', 'ਹੁਣੇ', 'ଏବେ ଏବେ', 'ଏଇମାତ୍ର', 'ଏବେ',
  // the same, romanised (Tanglish, Manglish, Banglish ...)
  'ippo thaan', 'ippothaan', 'ippo than', 'ippodhan', 'ippo', 'ippol thanne', 'ippol', 'ekhuni', 'eimatro', 'ei matro',
  'hamna j', 'hamnaj', 'hamna', 'hune hune', 'hune', 'aattach', 'aatach', 'ebe ebe',
].map((w) => w.normalize('NFC'));

/** "I just lost", "it just happened", "they just took": English "just" before a past verb */
const JUST_RE = /(?<![a-z])just\s+(?:lost|got|now|happened|took|taken|been|debited|deducted|cut|went|gone|transferred|sent|paid|received)(?![a-z])/i;

const MIN_UNITS = 'minutes?|mins?|minat|minit|मिनिटांपूर्वी|मिनिटापूर्वी|मिनट|मिनिट(?:ां)?|నిమిషాల|నిమిషాలు|నిమిషం|నిమిషాల్లో|ನಿಮಿಷ(?:ದ|ಗಳ|ಗಳು)?|நிமிட(?:ம்|ங்களுக்கு|த்துக்கு)?|മിനിറ്റ്|মিনিট|મિનિટ|ਮਿੰਟ|ମିନିଟ';
const HOUR_UNITS = [
  'hours?|hrs?|ghante|ghanta|ghantey|gantala|gantalu|ganta|tasapurvi|tasanpurvi|tas|taas|ghonta|kalak|घंटे|घंटा|గంటల|గంట|ಗಂಟೆ(?:ಯ|ಗಳ)?',
  'மணி\\s*நேர(?:ம்|த்திற்கு|த்துக்கு|த்திற்கு முன்)?|மணிக்கூர்|മണിക്കൂർ|तासांपूर्वी|तासापूर्वी|तासां|तास|ঘণ্টা|ঘন্টা|કલાક|ਘੰਟੇ|ਘੰਟਾ|ଘଣ୍ଟା',
].join('|').normalize('NFC');
const AGO_WORDS = 'ago|back|before|pehle|pahle|पहले|క్రితం|ಹಿಂದೆ|kritam|hinde|munbu|munnadi|mumbu|purvi|aage|pehla|pahilan|aagaru|முன்பு|முன்னாடி|മുമ്പ്|മുൻപ്|पूर्वी|আগে|પહેલાં|પહેલા|ਪਹਿਲਾਂ|ପୂର୍ବରୁ|ଆଗରୁ'.normalize('NFC');
const AGO = `(?:\\s*(?:${AGO_WORDS}))?`;
const NUM = '(\\d{1,3}|[\\p{L}\\p{M}]+)';

const REL_RE = new RegExp(`(?<![\\p{L}\\p{M}\\d])${NUM}\\s*(${MIN_UNITS}|${HOUR_UNITS})(?![\\p{L}\\p{M}])${AGO}`, 'giu');
const HALF_HOUR_RE = new RegExp(
  `(?:half an hour|half hour|aadha ghanta|adha ghanta|आधा घंटा|आधे घंटे|అరగంట|ಅರ್ಧ ಗಂಟೆ|அரை மணி நேர(?:ம்|த்திற்கு)?|അര മണിക്കൂർ|अर्धा तास|আধ ঘণ্টা|আধা ঘণ্টা|અડધો કલાક|ਅੱਧਾ ਘੰਟਾ|ଅଧ ଘଣ୍ଟା)(?:\\s*(?:${AGO_WORDS}))?`.normalize('NFC'),
  'giu',
);
/** builds a word regex from an NFC-normalised alternation (speech text is NFC; see numbers.ts) */
const words = (alt: string): RegExp => new RegExp(`(?<![\\p{L}\\p{M}])(?:${alt})(?![\\p{L}])`.normalize('NFC'), 'iu');

const DAY_WORDS: Array<[RegExp, number]> = [
  [/(?<![\p{L}])(?:day before yesterday|parso|parson|परसों|monna|మొన్న|monne|ಮೊನ್ನೆ)(?![\p{L}])/iu, -2],
  [words('நேற்று முன்தினம்|முந்தாநாள்|മിനിഞ്ഞാന്ന്|परवा|পরশু|પરમ દિવસે|ਪਰਸੋਂ|ପଅରଦିନ'), -2],
  [/(?<![\p{L}])(?:yesterday|last(?=\s+(?:night|evening))|kal|कल|ninna|నిన్న|ninne|ನಿನ್ನೆ|நேற்று|ഇന്നലെ|काल|গতকাল|ગઈકાલે|ਕੱਲ੍ਹ|ଗତକାଲି)(?![\p{L}\p{M}])/iu, -1],
  [words('netru|nethu|nethikku|innale|gotokal|gatokal|gotkal|gaikale|kallh|gatakali|ਕੱਲ|ગઈ કાલે|কাল রাতে'), -1],
  [/(?<![\p{L}])(?:today|aaj|आज|ee roju|eeroju|ఈరోజు|ఈ రోజు|indu|ಇಂದು|ivattu|ಇವತ್ತು|இன்று|ഇന്ന്|আজ|આજે|ਅੱਜ|ଆଜି)(?![\p{L}\p{M}])/iu, 0],
  [words('இன்னைக்கு|innaikku|inniki|indru|innu|aaje|ajj|aaji'), 0],
];

type Part = 'morning' | 'afternoon' | 'evening' | 'night';
const PART_WORDS: Array<[RegExp, Part]> = [
  [
    words('morning|subah|subha|सुबह|सवेरे|udayam|ఉదయం|poddunna|పొద్దున|పొద్దున్న|belige|ಬೆಳಿಗ್ಗೆ|ಬೆಳಗ್ಗೆ|காலையில்|காலை|kaalai|രാവിലെ|raavile|सकाळी|sakali|sakaali|সকালে|সকাল|sokale|સવારે|savare|ਸਵੇਰੇ|ਸਵੇਰ|savere|ସକାଳେ|ସକାଳ|sakale'),
    'morning',
  ],
  [words('afternoon|dopahar|dopehar|दोपहर|madhyahnam|మధ్యాహ్నం|madhyahna|ಮಧ್ಯಾಹ್ನ|மதியம்|madhiyam|ഉച്ചയ്ക്ക്|ഉച്ചക്ക്|uchakku|दुपारी|dupari|দুপুরে|দুপুর|dupure|બપોરે|bapore|ਦੁਪਹਿਰ|dupahir|ମଧ୍ୟାହ୍ନ|ଅପରାହ୍ନ'), 'afternoon'],
  [
    words('evening|shaam|sham|शाम|sayantram|సాయంత్రం|sanje|ಸಂಜೆ|மாலை|சாயங்காலம்|maalai|വൈകുന്നേരം|vaikunneram|संध्याकाळी|sandhyakali|সন্ধ্যায়|সন্ধ্যা|সন্ধেবেলা|বিকেলে|sondhyay|bikele|સાંજે|ਸ਼ਾਮ|ਸ਼ਾਮੀਂ|ସନ୍ଧ୍ୟାରେ|ସନ୍ଧ୍ୟା'),
    'evening',
  ],
  [
    words('night|raat|rat|रात|ratri|raatri|raathri|రాత్రి|ರಾತ್ರಿ|இரவு|ராத்திரி|iravu|rathiri|രാത്രി|रात्री|রাতে|রাত|raate|રાત્રે|રાત|raatre|ਰਾਤੀਂ|ਰਾਤ|ରାତିରେ|ରାତି|raatire'),
    'night',
  ],
];

// a ":" before the hour is part of something else ("2026:11:27 14:15:10" in a Bank of Baroda SMS)
const CLOCK_RE = new RegExp(
  String.raw`(?<![\d,.:])(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*((?:a\.?m\.?|p\.?m\.?|baje|बजे|o'?clock|గంటలకు|గంటకు|ಗಂಟೆಗೆ|மணிக்கு|மணி|manikku|mani|മണിക്ക്|മണി|वाजता|वाजे|vajta|টার সময়|টায়|টা|વાગ્યે|વાગે|vagye|ਵਜੇ|vaje|ଟାରେ|ଟା)(?![\p{L}]))?(?![\d,]|\.\d)`.normalize('NFC'),
  'giu',
);

/** "kal raat 10 hazaar kat gaye": a number followed by a money word is an amount, not a clock time */
const MONEY_NEXT =
  /^\s*(?:hazaa?r|hajaa?r|thousand|k\b|lakh|lac|laakh|crore|karod|sau|hundred|rs\b|rupees?|rupay|rupaye|₹|हज़ार|हजार|लाख|सौ|रुपये|ஆயிரம்|லட்சம்|ரூபாய்|ആയിരം|ലക്ഷം|രൂപ|রুপি|টাকা|হাজার|লাখ|লক্ষ|હજાર|લાખ|રૂપિયા|ਹਜ਼ਾਰ|ਹਜਾਰ|ਲੱਖ|ਰੁਪਏ|ହଜାର|ଲକ୍ଷ|ଟଙ୍କା|రూపాయ|వేల|వేలు|లక్ష|వంద|ಸಾವಿರ|ಲಕ್ಷ|ನೂರು|ರೂ|vela|velu|saavira|savira|laksha)/iu;
/** "2 din pehle", "3 days ago", "రెండు రోజుల క్రితం" */
const DAYS_AGO_RE = new RegExp(
  `(?<![\\p{L}\\p{M}\\d])${NUM}\\s*(?:(?:din|dino|days?|दिन|రోజుల|రోజులు|రోజు|ದಿನ(?:ಗಳ)?|நாட்களுக்கு|நாள்|ദിവസം|दिवस|দিন|દિવસ|ਦਿਨ|ଦିନ)\\s*(?:${AGO_WORDS})|दिवसांपूर्वी|दिवसापूर्वी)`.normalize('NFC'),
  'iu',
);

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DATE_NUM_RE = /(?<![\d.,:])(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?(?![\d/])/;
/** "5 tarikh ko": the 5th of this month (or of last month, if the 5th is still to come) */
const TARIKH_RE = new RegExp(String.raw`(?<![\d.,/])(\d{1,2})\s*(?:st|nd|rd|th)?\s*(?:tarikh|tareekh|tarik|tareek|तारीख|तारीख़|तारीक|తారీఖు|తేదీ|ತಾರೀಖು|ತಾರೀಕು|ತಾರೀಖಿನಂದು|date\s+(?:ko|ku|ki))(?![\p{L}])`.normalize('NFC'), 'iu');
/** "2026-11-27", "2026:11:27" (Bank of Baroda), "2026/11/27" */
const DATE_ISO_RE = /(?<!\d)(20\d{2})[-/:.](\d{1,2})[-/:.](\d{1,2})(?!\d)/;
const DATE_MON_RE = /(?<![\d])(\d{1,2})(?:st|nd|rd|th)?[\s-]?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?:[\s,-]*(\d{2,4}))?/i;

const MONTH_LABEL = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PART_LABEL: Record<Part, string> = { morning: 'morning', afternoon: 'afternoon', evening: 'evening', night: 'night' };

export function fmtClock(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export function fmtDate(d: Date): string {
  return `${d.getDate()} ${MONTH_LABEL[d.getMonth()]} ${d.getFullYear()}`;
}

function dayLabel(offset: number, d: Date): string {
  if (offset === 0) return 'Today';
  if (offset === -1) return 'Yesterday';
  return fmtDate(d);
}

function fullYear(y: string | undefined, now: Date): number {
  if (!y) return now.getFullYear();
  const n = Number(y);
  return y.length <= 2 ? 2000 + n : n;
}

/** Parse a date + optional time from an SMS-style string, e.g. "27-11-26 14:05", "27Nov26", "27/11/2026". */
export function parseDateTime(text: string, now: Date): TimeInfo | undefined {
  let date: Date | undefined;
  const iso = DATE_ISO_RE.exec(text);
  if (iso) {
    const mm = Number(iso[2]);
    const dd = Number(iso[3]);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) date = new Date(Number(iso[1]), mm - 1, dd);
    text = text.replace(iso[0], ' ');
  }
  const mon = date ? null : DATE_MON_RE.exec(text);
  const num = date ? null : DATE_NUM_RE.exec(text);
  if (date) {
    // found above
  } else if (mon) {
    date = new Date(fullYear(mon[3], now), MONTHS.indexOf(mon[2].toLowerCase()), Number(mon[1]));
  } else if (num) {
    const dd = Number(num[1]);
    const mm = Number(num[2]);
    if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) date = new Date(fullYear(num[3], now), mm - 1, dd);
  }
  if (!date || Number.isNaN(date.getTime())) return undefined;
  const clock = /(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\s*(am|pm)?/i.exec(text);
  if (clock) {
    let h = Number(clock[1]);
    if (clock[3]?.toLowerCase() === 'pm' && h < 12) h += 12;
    if (clock[3]?.toLowerCase() === 'am' && h === 12) h = 0;
    date.setHours(h, Number(clock[2]), 0, 0);
    return { label: `${fmtDate(date)}, ${fmtClock(date)}`, iso: date.toISOString() };
  }
  return { label: fmtDate(date) };
}

function relativeAmount(numWord: string): number | null {
  if (/^\d+$/.test(numWord)) return Number(numWord);
  const v = wordValue(numWord);
  if (v !== null) return v;
  if (/^(?:few|kuch|thodi|konni|kelavu|ಕೆಲವು|కొన్ని|कुछ|சில|കുറച്ച്|काही|কয়েক|થોડી|ਕੁਝ|କିଛି)$/iu.test(numWord.normalize('NFC'))) return 5;
  if (/^(?:an?|ek)$/i.test(numWord)) return 1;
  return null;
}

export function findTime(text: string, now: Date = new Date(), loose = false): TimeMatch | undefined {
  const raws: string[] = [];

  // 1. "10 minutes ago" / "2 ghante pehle"
  for (const m of text.matchAll(REL_RE)) {
    const n = relativeAmount(m[1]);
    if (n === null || n <= 0 || n > 999) continue;
    const isHour = new RegExp(`^(?:${HOUR_UNITS})$`, 'iu').test(m[2]);
    const mins = isHour ? n * 60 : n;
    const d = new Date(now.getTime() - mins * 60000);
    const span = isHour ? `${n} hour${n === 1 ? '' : 's'}` : `${n} minute${n === 1 ? '' : 's'}`;
    raws.push(m[0]);
    return { info: { label: `About ${span} ago (around ${fmtClock(d)})`, iso: d.toISOString() }, raws };
  }
  const half = HALF_HOUR_RE.exec(text);
  if (half) {
    const d = new Date(now.getTime() - 30 * 60000);
    return { info: { label: `About 30 minutes ago (around ${fmtClock(d)})`, iso: d.toISOString() }, raws: [half[0]] };
  }

  // 2. Explicit date (dd/mm, 27 Nov)
  const iso = DATE_ISO_RE.exec(text);
  const mon = iso ? null : DATE_MON_RE.exec(text);
  const num = iso ? null : DATE_NUM_RE.exec(text);
  let explicitDate: Date | undefined;
  if (iso && Number(iso[2]) >= 1 && Number(iso[2]) <= 12 && Number(iso[3]) >= 1 && Number(iso[3]) <= 31) {
    explicitDate = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    raws.push(iso[0]);
  } else if (mon) {
    explicitDate = new Date(fullYear(mon[3], now), MONTHS.indexOf(mon[2].toLowerCase()), Number(mon[1]));
    raws.push(mon[0]);
  } else if (num && Number(num[1]) <= 31 && Number(num[2]) >= 1 && Number(num[2]) <= 12) {
    explicitDate = new Date(fullYear(num[3], now), Number(num[2]) - 1, Number(num[1]));
    raws.push(num[0]);
  } else {
    const tk = TARIKH_RE.exec(text);
    const d = tk ? Number(tk[1]) : 0;
    if (tk && d >= 1 && d <= 31) {
      explicitDate = new Date(now.getFullYear(), now.getMonth() - (d > now.getDate() ? 1 : 0), d);
      raws.push(tk[0]);
    }
  }
  // a fraud is in the past: "31/12" said on 28 Nov means last 31 Dec
  const yearGiven = iso ? iso[1] : mon ? mon[3] : num?.[3];
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (explicitDate && !yearGiven && explicitDate.getTime() > todayStart) explicitDate.setFullYear(explicitDate.getFullYear() - 1);

  // 3. Day words + part of day
  let dayOffset: number | undefined;
  const ago = DAYS_AGO_RE.exec(text);
  const agoN = ago ? relativeAmount(ago[1]) : null;
  if (ago && agoN !== null && agoN >= 1 && agoN <= 60) {
    dayOffset = -Math.round(agoN);
    raws.push(ago[0]);
  }
  for (const [re, off] of dayOffset === undefined ? DAY_WORDS : []) {
    const m = re.exec(text);
    if (m) {
      dayOffset = off;
      raws.push(m[0]);
      break;
    }
  }
  let part: Part | undefined;
  for (const [re, p] of PART_WORDS) {
    const m = re.exec(text);
    if (m) {
      part = p;
      raws.push(m[0]);
      break;
    }
  }

  // 4. Clock time
  let hour: number | undefined;
  let minute = 0;
  let ampmKnown = false;
  const textNoDate = raws.reduce((t, r) => t.replace(r, ' '), text);
  for (const m of textNoDate.matchAll(CLOCK_RE)) {
    const h = Number(m[1]);
    const hasColon = m[2] !== undefined && /:/.test(m[0]);
    const marker = m[3]?.toLowerCase();
    // a bare number is only a time when the user was asked "when?" (loose) or a part of day is given
    if (!hasColon && !marker && !(loose || part || dayOffset !== undefined)) continue;
    if (!hasColon && !marker && MONEY_NEXT.test(textNoDate.slice(m.index! + m[0].length, m.index! + m[0].length + 16))) continue;
    if (m[2] !== undefined && !hasColon && !marker) continue; // "1.5" is not a time
    if (h > 23 || (m[2] !== undefined && Number(m[2]) > 59)) continue;
    if (!hasColon && !marker && h > 12) continue;
    hour = h;
    minute = m[2] ? Number(m[2]) : 0;
    ampmKnown = /^[ap]/.test(marker ?? '') || h > 12 || h === 0;
    if (marker?.startsWith('p') && hour < 12) hour += 12;
    if (marker?.startsWith('a') && hour === 12) hour = 0;
    if (!ampmKnown && part) {
      ampmKnown = true;
      if (part === 'afternoon' && hour < 7) hour += 12;
      else if (part === 'evening' && hour < 12) hour += 12;
      else if (part === 'night' && hour >= 6 && hour < 12) hour += 12;
    }
    raws.push(m[0]);
    break;
  }

  // 5. "just now"
  if (hour === undefined && dayOffset === undefined && !explicitDate && !part) {
    const lower = text.toLowerCase();
    for (const w of NOW_WORDS) {
      const re = /^[\x20-\x7e]+$/.test(w)
        ? new RegExp(`(?<![a-z])${w}(?![a-z])`, 'i')
        : new RegExp(`(?<![\\p{L}\\p{M}])${w}(?![\\p{L}\\p{M}])`, 'u');
      const m = re.exec(lower);
      if (m) {
        return { info: { label: `Just now (around ${fmtClock(now)})`, iso: now.toISOString() }, raws: [m[0]] };
      }
    }
    const just = JUST_RE.exec(text);
    if (just) return { info: { label: `Just now (around ${fmtClock(now)})`, iso: now.toISOString() }, raws: [] };
    return undefined;
  }

  const base = explicitDate ?? new Date(now.getFullYear(), now.getMonth(), now.getDate() + (dayOffset ?? 0));
  const effOffset = explicitDate
    ? Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - base.getTime()) / -86400000)
    : (dayOffset ?? 0);
  const dl = dayLabel(effOffset, base);
  if (hour !== undefined) {
    if (dayOffset === undefined && !explicitDate) {
      // No day given: pick the most recent past moment that matches ("2 baje" at 3 PM means 2 PM today).
      const limit = now.getTime() + 5 * 60000;
      const hours = ampmKnown ? [hour] : [hour, (hour + 12) % 24];
      const candidates: Date[] = [];
      for (const dOff of [0, -1]) {
        for (const h of hours) {
          candidates.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + dOff, h, minute));
        }
      }
      const best = candidates.filter((c) => c.getTime() <= limit).sort((a, b) => b.getTime() - a.getTime())[0];
      const sameDay = best.getDate() === now.getDate();
      return { info: { label: `${sameDay ? 'Today' : 'Yesterday'}, ${fmtClock(best)}`, iso: best.toISOString() }, raws };
    }
    base.setHours(hour, minute, 0, 0);
    return { info: { label: `${dl}, ${fmtClock(base)}`, iso: base.toISOString() }, raws };
  }
  if (part) return { info: { label: `${dl} ${PART_LABEL[part]}` }, raws };
  return { info: { label: dl }, raws };
}
