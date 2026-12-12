/**
 * Number-word parsing for English, Hindi, Telugu and Kannada
 * (native script and romanised), e.g.
 *   "twenty five thousand", "पच्चीस हज़ार", "ఇరవై ఐదు వేలు", "ಇಪ್ಪತ್ತೈದು ಸಾವಿರ",
 *   "25 saavira", "1.5 lakh", "ek lakh", "dedh lakh".
 */

export const UNIT_WORDS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // Hindi (romanised)
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chah: 6, saat: 7, aath: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, baarah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19,
  bees: 20, bis: 20, ikkis: 21, ikkees: 21, bais: 22, baees: 22, teis: 23, tees: 30, chaubis: 24, chaubees: 24,
  pachis: 25, pachees: 25, pachchis: 25, pachchees: 25, chhabbis: 26, sattais: 27, atthais: 28, untis: 29,
  chalis: 40, chaalis: 40, chalees: 40, pachas: 50, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90,
  dedh: 1.5, dhai: 2.5, dhaai: 2.5, adhai: 2.5,
  // Hindi (Devanagari)
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, पन्द्रह: 15, सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19,
  बीस: 20, इक्कीस: 21, बाईस: 22, तेईस: 23, चौबीस: 24, पच्चीस: 25, छब्बीस: 26, सत्ताईस: 27, अट्ठाईस: 28, उनतीस: 29,
  तीस: 30, पैंतीस: 35, चालीस: 40, पैंतालीस: 45, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
  डेढ़: 1.5, डेढ: 1.5, ढाई: 2.5,
  // Telugu
  okati: 1, oka: 1, rendu: 2, moodu: 3, mudu: 3, nalugu: 4, aidu: 5, aidhu: 5, aaru: 6, edu: 7, enimidi: 8, tommidi: 9,
  padi: 10, iravai: 20, iravay: 20, muppai: 30, nalabhai: 40, yabhai: 50, aravai: 60, debbai: 70, enabhai: 80, tombhai: 90,
  ఒకటి: 1, ఒక: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10,
  పదకొండు: 11, పన్నెండు: 12, పదిహేను: 15, ఇరవై: 20, ముప్పై: 30, ముప్ఫై: 30, నలభై: 40, యాభై: 50, అరవై: 60,
  డెబ్బై: 70, ఎనభై: 80, తొంభై: 90,
  // Kannada
  ondu: 1, eradu: 2, mooru: 3, naalku: 4, nalku: 4, elu: 7, entu: 8, ombattu: 9, hattu: 10,
  ippattu: 20, ippattaidu: 25, moovattu: 30, nalavattu: 40, aivattu: 50, aravattu: 60, eppattu: 70, embattu: 80, tombattu: 90,
  ಒಂದು: 1, ಎರಡು: 2, ಮೂರು: 3, ನಾಲ್ಕು: 4, ಐದು: 5, ಆರು: 6, ಏಳು: 7, ಎಂಟು: 8, ಒಂಬತ್ತು: 9, ಹತ್ತು: 10,
  ಇಪ್ಪತ್ತು: 20, ಮೂವತ್ತು: 30, ನಲವತ್ತು: 40, ಐವತ್ತು: 50, ಅರವತ್ತು: 60, ಎಪ್ಪತ್ತು: 70, ಎಂಬತ್ತು: 80, ತೊಂಬತ್ತು: 90,
  // Tamil (script + romanised)
  ஒன்று: 1, ஒரு: 1, இரண்டு: 2, ரெண்டு: 2, மூன்று: 3, நான்கு: 4, நாலு: 4, ஐந்து: 5, அஞ்சு: 5, ஆறு: 6, ஏழு: 7, எட்டு: 8, ஒன்பது: 9,
  பத்து: 10, பதினைந்து: 15, இருபது: 20, இருபத்தி: 20, இருபத்து: 20, இருபத்தைந்து: 25, முப்பது: 30, முப்பத்தி: 30, நாற்பது: 40,
  ஐம்பது: 50, அம்பது: 50, அறுபது: 60, எழுபது: 70, எண்பது: 80, தொண்ணூறு: 90,
  onnu: 1, irandu: 2, moonu: 3, naalu: 4, anju: 5, pathu: 10, irubathu: 20, irupathu: 20, aimbathu: 50, ambathu: 50,
  // Malayalam
  ഒന്ന്: 1, ഒരു: 1, രണ്ട്: 2, മൂന്ന്: 3, നാല്: 4, അഞ്ച്: 5, ആറ്: 6, ഏഴ്: 7, എട്ട്: 8, ഒമ്പത്: 9, പത്ത്: 10, പതിനഞ്ച്: 15,
  ഇരുപത്: 20, ഇരുപത്തിയഞ്ച്: 25, ഇരുപത്തഞ്ച്: 25, മുപ്പത്: 30, നാൽപത്: 40, നാല്പത്: 40, അമ്പത്: 50, അറുപത്: 60, എഴുപത്: 70,
  എൺപത്: 80, തൊണ്ണൂറ്: 90,
  // Marathi (words that differ from Hindi)
  दोन: 2, पाच: 5, सहा: 6, नऊ: 9, दहा: 10, बारा: 12, पंधरा: 15, वीस: 20, पंचवीस: 25, चाळीस: 40, पन्नास: 50, ऐंशी: 80, नव्वद: 90,
  दीड: 1.5, अडीच: 2.5,
  pach: 5, daha: 10, vees: 20, panchvis: 25, pannas: 50,
  // Bengali ("নয়" = 9 is left out: it also means "not")
  এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8, দশ: 10, বারো: 12, পনেরো: 15, কুড়ি: 20, বিশ: 20,
  পঁচিশ: 25, ত্রিশ: 30, চল্লিশ: 40, পঞ্চাশ: 50, ষাট: 60, সত্তর: 70, আশি: 80, নব্বই: 90, দেড়: 1.5, আড়াই: 2.5,
  dui: 2, dosh: 10, bish: 20, pochish: 25, ponchash: 50,
  // Gujarati
  એક: 1, બે: 2, ત્રણ: 3, ચાર: 4, પાંચ: 5, છ: 6, સાત: 7, આઠ: 8, નવ: 9, દસ: 10, બાર: 12, પંદર: 15, વીસ: 20, પચ્ચીસ: 25,
  ત્રીસ: 30, ચાલીસ: 40, પચાસ: 50, સાઠ: 60, સિત્તેર: 70, એંસી: 80, નેવું: 90, દોઢ: 1.5, અઢી: 2.5,
  // Punjabi
  ਇੱਕ: 1, ਇਕ: 1, ਦੋ: 2, ਤਿੰਨ: 3, ਚਾਰ: 4, ਪੰਜ: 5, ਛੇ: 6, ਸੱਤ: 7, ਅੱਠ: 8, ਨੌਂ: 9, ਦਸ: 10, ਬਾਰਾਂ: 12, ਪੰਦਰਾਂ: 15, ਵੀਹ: 20,
  ਪੱਚੀ: 25, ਤੀਹ: 30, ਚਾਲੀ: 40, ਪੰਜਾਹ: 50, ਸੱਠ: 60, ਸੱਤਰ: 70, ਅੱਸੀ: 80, ਨੱਬੇ: 90, ਡੇਢ: 1.5, ਢਾਈ: 2.5,
  // Odia
  ଏକ: 1, ଦୁଇ: 2, ତିନି: 3, ଚାରି: 4, ପାଞ୍ଚ: 5, ଛଅ: 6, ସାତ: 7, ଆଠ: 8, ନଅ: 9, ଦଶ: 10, ବାର: 12, ପନ୍ଦର: 15, କୋଡ଼ିଏ: 20,
  ପଚିଶ: 25, ତିରିଶ: 30, ଚାଳିଶ: 40, ପଚାଶ: 50, ଷାଠିଏ: 60, ସତୁରି: 70, ଅଶୀ: 80, ନବେ: 90, ଦେଢ଼: 1.5, ଅଢ଼େଇ: 2.5,
};

/**
 * Tamil and Malayalam glue "thousand" onto the number: ஐம்பதாயிரம் (50,000), അമ്പതിനായിരം (50,000).
 * Common forms are listed; others are split into stem + thousand in compoundThousand().
 */
const THOUSAND_COMPOUNDS: Record<string, number> = {
  ஆயிரம்: 1000, ஐயாயிரம்: 5000, மூவாயிரம்: 3000, நாலாயிரம்: 4000, ரெண்டாயிரம்: 2000,
  ആയിരം: 1000, അയ്യായിരം: 5000, മൂവായിരം: 3000, നാലായിരം: 4000, രണ്ടായിരം: 2000, പതിനായിരം: 10000,
  ഇരുപതിനായിരം: 20000, ഇരുപത്തയ്യായിരം: 25000, ഇരുപത്തിയയ്യായിരം: 25000, മുപ്പതിനായിരം: 30000,
  നാല്പതിനായിരം: 40000, നാൽപതിനായിരം: 40000, അമ്പതിനായിരം: 50000,
};

export const HUNDRED_WORDS = new Set([
  'hundred', 'sau', 'सौ', 'vanda', 'vandala', 'వంద', 'వందలు', 'వందల', 'nooru', 'ನೂರು', 'ನೂರ',
  'நூறு', 'നൂറ്', 'शंभर', 'শ', 'শো', 'সো', 'સો', 'ਸੌ', 'ଶହ', 'ଶହେ',
]);

export const BIG_MULTIPLIERS: Record<string, number> = {
  thousand: 1000, k: 1000, hazar: 1000, hazaar: 1000, hajar: 1000, hajaar: 1000, hazzar: 1000,
  हज़ार: 1000, हजार: 1000,
  veyyi: 1000, vela: 1000, velu: 1000, వెయ్యి: 1000, వేలు: 1000, వేల: 1000,
  saavira: 1000, savira: 1000, sāvira: 1000, ಸಾವಿರ: 1000, ಸಾವಿರದ: 1000,
  lakh: 100000, lakhs: 100000, lac: 100000, lacs: 100000, laakh: 100000, लाख: 100000,
  laksha: 100000, lakshalu: 100000, లక్ష: 100000, లక్షలు: 100000, లక్షల: 100000, ಲಕ್ಷ: 100000,
  crore: 10000000, crores: 10000000, karod: 10000000, करोड़: 10000000, करोड: 10000000,
  koti: 10000000, కోటి: 10000000, కోట్లు: 10000000, ಕೋಟಿ: 10000000,
  // Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia
  ஆயிரம்: 1000, லட்சம்: 100000, கோடி: 10000000,
  ആയിരം: 1000, ലക്ഷം: 100000, കോടി: 10000000,
  कोटी: 10000000,
  হাজার: 1000, লাখ: 100000, লক্ষ: 100000, কোটি: 10000000,
  હજાર: 1000, લાખ: 100000, કરોડ: 10000000,
  ਹਜ਼ਾਰ: 1000, ਹਜਾਰ: 1000, ਲੱਖ: 100000, ਕਰੋੜ: 10000000,
  ହଜାର: 1000, ଲକ୍ଷ: 100000, କୋଟି: 10000000,
  haajar: 1000, aayiram: 1000, ayiram: 1000, laksham: 100000, lakham: 100000,
};

const TE_TENS: Record<string, number> = { ఇరవై: 20, ముప్పై: 30, ముప్ఫై: 30, నలభై: 40, యాభై: 50, అరవై: 60, డెబ్బై: 70, ఎనభై: 80, తొంభై: 90 };
const TE_UNITS: Record<string, number> = { ఒకటి: 1, ఒక: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9 };

// Kannada tens stems (without final vowel sign) + sandhi unit suffixes, e.g. ಇಪ್ಪತ್ತ + ೈದು = ಇಪ್ಪತ್ತೈದು (25)
const KN_TEN_STEMS: Record<string, number> = {
  ಇಪ್ಪತ್ತ: 20, ಮೂವತ್ತ: 30, ನಲವತ್ತ: 40, ಐವತ್ತ: 50, ಅರವತ್ತ: 60, ಎಪ್ಪತ್ತ: 70, ಎಂಬತ್ತ: 80, ತೊಂಬತ್ತ: 90,
};
const KN_UNIT_SUFFIX: Record<string, number> = {
  'ೊಂದು': 1, 'ೆರಡು': 2, 'ಮೂರು': 3, 'ನಾಲ್ಕು': 4, 'ೈದು': 5, 'ಾರು': 6, 'ೇಳು': 7, 'ೆಂಟು': 8, 'ೊಂಬತ್ತು': 9,
};

const EN_TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/**
 * Speech results come back NFC-normalised, and NFC splits some Indic letters with a nukta
 * (ज़, ড়, য়, ਜ਼) into two code points. Normalise our own dictionary keys the same way so they match.
 */
function nfcKeys<T>(o: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k.normalize('NFC'), v]));
}
const UNITS = nfcKeys(UNIT_WORDS);
const BIG = nfcKeys(BIG_MULTIPLIERS);
const HUNDREDS = new Set([...HUNDRED_WORDS].map((w) => w.normalize('NFC')));
const COMPOUNDS = nfcKeys(THOUSAND_COMPOUNDS);

/** "இருபத்தைந்தாயிரம்" = இருபத்தைந்து + ஆயிரம், "അമ്പതിനായിരം" = അമ്പത് + ആയിരം: value and multiplier, or null. */
function compoundThousand(w: string): number | null {
  if (w in COMPOUNDS) return COMPOUNDS[w];
  const ta = /^(.+)ாயிர(?:ம்|த்து)$/u.exec(w);
  if (ta) {
    const u = UNITS[`${ta[1]}ு`];
    if (u !== undefined && u >= 2) return u * 1000;
  }
  const ml = /^(.+?)(?:ി?നായിരം|ായിരം)$/u.exec(w);
  if (ml) {
    const u = UNITS[`${ml[1]}്`];
    if (u !== undefined && u >= 2) return u * 1000;
  }
  return null;
}

// Telugu/Kannada case endings that can stick to a multiplier: వేల + కు, ಸಾವಿರ + ರೂ
const SUFFIXES = ['ల', 'లు', 'కు', 'ಗೆ', 'ರು', 'ದ'];

/** Value of a single number word, or null. */
export function wordValue(raw: string): number | null {
  const w = raw.toLowerCase().normalize('NFC');
  if (w in UNITS) return UNITS[w];
  // English hyphenated: twenty-five
  const hy = /^([a-z]+)-([a-z]+)$/.exec(w);
  if (hy && EN_TENS.includes(hy[1]) && UNIT_WORDS[hy[2]] !== undefined && UNIT_WORDS[hy[2]] < 10) {
    return UNIT_WORDS[hy[1]] + UNIT_WORDS[hy[2]];
  }
  // Telugu compound written as one word: ఇరవైఐదు
  for (const [ten, tv] of Object.entries(TE_TENS)) {
    if (w.startsWith(ten) && w.length > ten.length) {
      const rest = w.slice(ten.length);
      if (TE_UNITS[rest] !== undefined) return tv + TE_UNITS[rest];
    }
  }
  // Kannada sandhi compounds
  for (const [stem, tv] of Object.entries(KN_TEN_STEMS)) {
    if (w.startsWith(stem) && w.length > stem.length) {
      const rest = w.slice(stem.length);
      if (KN_UNIT_SUFFIX[rest] !== undefined) return tv + KN_UNIT_SUFFIX[rest];
    }
  }
  return null;
}

export function multiplierValue(raw: string): number | null {
  const w = raw.toLowerCase().normalize('NFC');
  if (HUNDREDS.has(w)) return 100;
  if (w in BIG) return BIG[w];
  for (const suf of SUFFIXES) {
    if (w.endsWith(suf)) {
      const base = w.slice(0, -suf.length);
      if (HUNDREDS.has(base)) return 100;
      if (base in BIG) return BIG[base];
    }
  }
  return null;
}

/** Parse a numeric token like "24,999", "1,50,000", "1.5", "25k". */
export function digitTokenValue(tok: string): number | null {
  const m = /^(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d+))?$/.exec(tok);
  if (!m) return null;
  const v = Number(m[1].replace(/,/g, '') + (m[2] ? `.${m[2]}` : ''));
  return Number.isFinite(v) ? v : null;
}

export interface NumberSpan {
  value: number;
  start: number;
  end: number;
  /** true if a multiplier word (thousand / lakh / sau ...) was used */
  hasMultiplier: boolean;
  /** true if the number was given as digits */
  hasDigits: boolean;
  text: string;
}

/** "do baar", "teen times": a count of repetitions, not part of an amount */
const COUNT_AFTER = /^\s*(?:baar|bar|times|dafa|dafaa|baari|saarlu|sarlu|बार|दफ़ा|దఫా|సార్లు|ಸಲ|ಬಾರಿ)(?![\p{L}])/iu;

const TOKEN_RE = /\d+(?:,\d+)*(?:\.\d+)?(?:k(?![\p{L}]))?|[\p{L}\p{M}‌‍]+(?:-[\p{L}]+)?/gu;

/**
 * Find every number phrase in the text, combining digits, number words and multipliers:
 *   "25 thousand" -> 25000, "ek lakh pachaas hazaar" -> 150000, "ఇరవై ఐదు వేలు" -> 25000
 */
export function findNumbers(text: string): NumberSpan[] {
  const spans: NumberSpan[] = [];
  const tokens: Array<{ t: string; s: number; e: number }> = [];
  for (const m of text.matchAll(TOKEN_RE)) tokens.push({ t: m[0], s: m.index!, e: m.index! + m[0].length });

  let i = 0;
  while (i < tokens.length) {
    let total = 0;
    let current = 0;
    let started = false;
    let hasMultiplier = false;
    let hasDigits = false;
    let lastWasNumber = false;
    let lastWasDigits = false;
    let start = -1;
    let end = -1;
    let j = i;
    for (; j < tokens.length; j++) {
      const { t, s, e } = tokens[j];
      // only combine tokens separated by whitespace / "and" / "aur"
      if (started && !/^[\s]*$/.test(text.slice(end, s)) && !/^\s*(?:and|aur|और|-)\s*$/i.test(text.slice(end, s))) break;
      let kSuffix = false;
      let tok = t;
      if (/^\d[\d,.]*k$/i.test(tok)) {
        kSuffix = true;
        tok = tok.slice(0, -1);
      }
      const dv = digitTokenValue(tok);
      const wv = dv === null ? wordValue(t) : null;
      const mv = dv === null && wv === null ? multiplierValue(t) : null;
      const cv = dv === null && wv === null && mv === null ? compoundThousand(t.toLowerCase().normalize('NFC')) : null;
      if (cv !== null) {
        // ஐம்பதாயிரம் / അമ്പതിനായിരം: a whole "N thousand" in one word
        if (lastWasNumber) break;
        total += cv;
        hasMultiplier = true;
        lastWasNumber = false;
        lastWasDigits = false;
        if (!started) start = s;
        started = true;
        end = e;
        continue;
      }
      if (dv !== null || wv !== null) {
        const v = (dv ?? wv)!;
        if (lastWasNumber && dv !== null) break; // "500 2" are two numbers
        // "10000 do", "500 teen baar", "paanch hazaar do baar": a count word after a number is not part of it
        if (started && wv !== null && (lastWasDigits || COUNT_AFTER.test(text.slice(e, e + 12)))) break;
        if (lastWasNumber && wv !== null && current % 10 === 0 && v < 10 && current > 0) {
          current += v; // twenty five
        } else if (lastWasNumber) {
          break;
        } else {
          current += v;
        }
        if (dv !== null) hasDigits = true;
        lastWasDigits = dv !== null && !kSuffix;
        if (kSuffix) {
          total += current * 1000;
          current = 0;
          hasMultiplier = true;
          lastWasNumber = false;
        } else {
          lastWasNumber = true;
        }
        if (!started) start = s;
        started = true;
        end = e;
        continue;
      }
      if (mv !== null && started) {
        if (mv === 100) current = (current || 1) * 100;
        else {
          total += (current || 1) * mv;
          current = 0;
        }
        hasMultiplier = true;
        lastWasNumber = false;
        lastWasDigits = false;
        end = e;
        continue;
      }
      if (mv !== null && !started && mv >= 1000 && /^(?:lakh|laakh|लाख|laksha|లక్ష|ಲಕ್ಷ|crore|करोड़|koti|కోటి|ಕೋಟಿ)$/iu.test(t)) {
        // "lakh rupaye" with no number before means one lakh
        total = mv;
        hasMultiplier = true;
        started = true;
        start = s;
        end = e;
        continue;
      }
      break;
    }
    if (started) {
      const value = Math.round((total + current) * 100) / 100;
      spans.push({ value, start, end, hasMultiplier, hasDigits, text: text.slice(start, end) });
      i = Math.max(j, i + 1);
    } else {
      i++;
    }
  }
  return spans;
}
