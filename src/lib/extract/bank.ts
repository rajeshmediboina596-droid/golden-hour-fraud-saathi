/** Bank detection across scripts, spellings, SMS sender IDs and common speech mis-hearings. */

export interface BankInfo {
  id: string;
  name: string;
  short: string;
  aliases: string[];
}

export const BANKS: BankInfo[] = [
  {
    id: 'SBI', name: 'State Bank of India', short: 'SBI',
    aliases: ['state bank of india', 'state bank', 'sbi', 's b i', 's.b.i', 's. b. i.', 'sbiinb', 'sbiupi', 'sbipsg',
      'एसबीआई', 'एस बी आई', 'स्टेट बैंक', 'ఎస్బీఐ', 'ఎస్‌బీఐ', 'ఎస్బిఐ', 'ఎస్ బి ఐ', 'స్టేట్ బ్యాంక్', 'ಎಸ್‌ಬಿಐ', 'ಎಸ್ಬಿಐ', 'ಎಸ್ ಬಿ ಐ', 'ಸ್ಟೇಟ್ ಬ್ಯಾಂಕ್'],
  },
  {
    id: 'HDFC', name: 'HDFC Bank', short: 'HDFC',
    aliases: ['hdfc', 'h d f c', 'hdfcbk', 'एचडीएफसी', 'एच डी एफ सी', 'హెచ్‌డీఎఫ్‌సీ', 'హెచ్డిఎఫ్సి', 'హెచ్డీఎఫ్సీ', 'ಎಚ್‌ಡಿಎಫ್‌ಸಿ', 'ಎಚ್ಡಿಎಫ್ಸಿ', 'ಹೆಚ್‌ಡಿಎಫ್‌ಸಿ'],
  },
  {
    id: 'ICICI', name: 'ICICI Bank', short: 'ICICI',
    aliases: ['icici', 'i c i c i', 'icicib', 'ici ci', 'आईसीआईसीआई', 'आई सी आई सी आई', 'ఐసీఐసీఐ', 'ఐసిఐసిఐ', 'ಐಸಿಐಸಿಐ'],
  },
  {
    id: 'AXIS', name: 'Axis Bank', short: 'Axis',
    aliases: ['axis bank', 'axis', 'axisbk', 'एक्सिस', 'ऐक्सिस', 'యాక్సిస్', 'ಆಕ್ಸಿಸ್', 'ಅಕ್ಸಿಸ್'],
  },
  {
    id: 'PNB', name: 'Punjab National Bank', short: 'PNB',
    aliases: ['punjab national bank', 'punjab national', 'pnb', 'p n b', 'pnbsms', 'पंजाब नेशनल', 'पीएनबी', 'పంజాబ్ నేషనల్', 'పీఎన్బీ', 'ಪಂಜಾಬ್ ನ್ಯಾಷನಲ್', 'ಪಿಎನ್‌ಬಿ'],
  },
  {
    id: 'BOB', name: 'Bank of Baroda', short: 'BoB',
    aliases: ['bank of baroda', 'baroda', 'bob', 'b o b', 'bobtxn', 'bobsms', 'बैंक ऑफ बड़ौदा', 'बैंक ऑफ़ बड़ौदा', 'बड़ौदा', 'बरोदा', 'బ్యాంక్ ఆఫ్ బరోడా', 'బరోడా', 'ಬ್ಯಾಂಕ್ ಆಫ್ ಬರೋಡಾ', 'ಬರೋಡಾ'],
  },
  {
    id: 'CANARA', name: 'Canara Bank', short: 'Canara',
    aliases: ['canara', 'kenra', 'canbnk', 'केनरा', 'कैनरा', 'కెనరా', 'ಕೆನರಾ'],
  },
  {
    id: 'UNION', name: 'Union Bank of India', short: 'Union Bank',
    aliases: ['union bank of india', 'union bank', 'unionb', 'ubi', 'यूनियन बैंक', 'యూనియన్ బ్యాంక్', 'ಯೂನಿಯನ್ ಬ್ಯಾಂಕ್'],
  },
  {
    id: 'KOTAK', name: 'Kotak Mahindra Bank', short: 'Kotak',
    aliases: ['kotak mahindra', 'kotak', 'kotakb', 'कोटक', 'కోటక్', 'ಕೋಟಕ್'],
  },
  {
    id: 'INDUSIND', name: 'IndusInd Bank', short: 'IndusInd',
    aliases: ['indusind', 'indus ind', 'indusland', 'इंडसइंड', 'इंडस इंड', 'ఇండస్ఇండ్', 'ఇండస్‌ఇండ్', 'ಇಂಡಸ್‌ಇಂಡ್', 'ಇಂಡಸ್ಇಂಡ್'],
  },
  {
    id: 'YES', name: 'Yes Bank', short: 'Yes Bank',
    aliases: ['yes bank', 'yesbnk', 'यस बैंक', 'येस बैंक', 'యస్ బ్యాంక్', 'యెస్ బ్యాంక్', 'ಯೆಸ್ ಬ್ಯಾಂಕ್', 'ಯಸ್ ಬ್ಯಾಂಕ್'],
  },
  {
    id: 'IDBI', name: 'IDBI Bank', short: 'IDBI',
    aliases: ['idbi', 'i d b i', 'idbibk', 'आईडीबीआई', 'ఐడీబీఐ', 'ఐడిబిఐ', 'ಐಡಿಬಿಐ'],
  },
  {
    id: 'PAYTM', name: 'Paytm Payments Bank', short: 'Paytm Payments Bank',
    aliases: ['paytm payments bank', 'paytm payment bank', 'paytm bank', 'paytmb', 'पेटीएम पेमेंट्स बैंक', 'पेटीएम बैंक', 'పేటీఎం బ్యాంక్', 'ಪೇಟಿಎಂ ಬ್ಯಾಂಕ್'],
  },
  {
    id: 'IPPB', name: 'India Post Payments Bank', short: 'IPPB',
    aliases: ['india post payments bank', 'india post payment bank', 'india post bank', 'ippb', 'post office bank', 'post office', 'इंडिया पोस्ट', 'पोस्ट ऑफिस', 'డాక్ ఘర్', 'ఇండియా పోస్ట్', 'పోస్ట్ ఆఫీస్', 'ಇಂಡಿಯಾ ಪೋಸ್ಟ್', 'ಪೋಸ್ಟ್ ಆಫೀಸ್'],
  },
  {
    id: 'BOI', name: 'Bank of India', short: 'BoI',
    aliases: ['bank of india', 'boi', 'b o i', 'बैंक ऑफ इंडिया', 'बैंक ऑफ़ इंडिया', 'బ్యాంక్ ఆఫ్ ఇండియా', 'ಬ್ಯಾಂಕ್ ಆಫ್ ಇಂಡಿಯಾ'],
  },
  {
    id: 'INDIAN', name: 'Indian Bank', short: 'Indian Bank',
    aliases: ['indian bank', 'indbnk', 'इंडियन बैंक', 'ఇండియన్ బ్యాంక్', 'ಇಂಡಿಯನ್ ಬ್ಯಾಂಕ್'],
  },
  { id: 'SIB', name: 'South Indian Bank', short: 'South Indian Bank', aliases: ['south indian bank', 'साउथ इंडियन बैंक', 'సౌత్ ఇండియన్ బ్యాంక్', 'ಸೌತ್ ಇಂಡಿಯನ್ ಬ್ಯಾಂಕ್'] },
  { id: 'FEDERAL', name: 'Federal Bank', short: 'Federal Bank', aliases: ['federal bank', 'फेडरल बैंक', 'ఫెడరల్ బ్యాంక్', 'ಫೆಡರಲ್ ಬ್ಯಾಂಕ್'] },
  { id: 'KARNATAKA', name: 'Karnataka Bank', short: 'Karnataka Bank', aliases: ['karnataka bank', 'ಕರ್ನಾಟಕ ಬ್ಯಾಂಕ್', 'కర్ణాటక బ్యాంక్'] },
  { id: 'KVB', name: 'Karur Vysya Bank', short: 'KVB', aliases: ['karur vysya', 'kvb', 'కరూర్ వైశ్యా', 'ಕರೂರ್ ವೈಶ್ಯ'] },
  { id: 'IDFC', name: 'IDFC FIRST Bank', short: 'IDFC FIRST', aliases: ['idfc first', 'idfc', 'आईडीएफसी', 'ఐడీఎఫ్‌సీ', 'ಐಡಿಎಫ್‌ಸಿ'] },
  { id: 'AU', name: 'AU Small Finance Bank', short: 'AU Bank', aliases: ['au small finance', 'au bank', 'एयू बैंक'] },
  { id: 'BANDHAN', name: 'Bandhan Bank', short: 'Bandhan', aliases: ['bandhan', 'बंधन बैंक'] },
  { id: 'RBL', name: 'RBL Bank', short: 'RBL', aliases: ['rbl', 'ratnakar bank'] },
  { id: 'UCO', name: 'UCO Bank', short: 'UCO', aliases: ['uco bank', 'यूको बैंक'] },
  { id: 'CBI', name: 'Central Bank of India', short: 'Central Bank', aliases: ['central bank of india', 'central bank', 'सेंट्रल बैंक', 'సెంట్రల్ బ్యాంక్', 'ಸೆಂಟ್ರಲ್ ಬ್ಯಾಂಕ್'] },
  { id: 'IOB', name: 'Indian Overseas Bank', short: 'IOB', aliases: ['indian overseas bank', 'indian overseas', 'iob', 'इंडियन ओवरसीज', 'ఇండియన్ ఓవర్సీస్', 'ಇಂಡಿಯನ್ ಓವರ್‌ಸೀಸ್'] },
  { id: 'BOM', name: 'Bank of Maharashtra', short: 'Bank of Maharashtra', aliases: ['bank of maharashtra', 'बैंक ऑफ महाराष्ट्र'] },
  { id: 'PSB', name: 'Punjab & Sind Bank', short: 'Punjab & Sind', aliases: ['punjab and sind', 'punjab & sind', 'punjab sind'] },
  { id: 'AIRTEL', name: 'Airtel Payments Bank', short: 'Airtel Payments Bank', aliases: ['airtel payments bank', 'airtel payment bank', 'airtel bank', 'एयरटेल पेमेंट्स बैंक'] },
  { id: 'JIO', name: 'Jio Payments Bank', short: 'Jio Payments Bank', aliases: ['jio payments bank', 'jio payment bank', 'jio bank'] },
];

const BY_ID = new Map(BANKS.map((b) => [b.id, b]));

/** Banks shown as quick-pick chips. */
export const CHIP_BANKS = ['SBI', 'HDFC', 'ICICI', 'AXIS', 'PNB', 'BOB', 'CANARA', 'UNION', 'KOTAK'];

export function bankName(idOrName: string | undefined): string {
  if (!idOrName) return '';
  return BY_ID.get(idOrName)?.name ?? idOrName;
}

export function bankShort(idOrName: string | undefined): string {
  if (!idOrName) return '';
  return BY_ID.get(idOrName)?.short ?? idOrName;
}

const isLatin = (s: string): boolean => /^[\x20-\x7e]+$/.test(s);

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALL_ALIASES = BANKS.flatMap((b) => b.aliases.map((a) => ({ id: b.id, alias: a.toLowerCase() }))).sort(
  (x, y) => y.alias.length - x.alias.length,
);

const MATCHERS = ALL_ALIASES.map(({ id, alias }) => ({
  id,
  alias,
  re: isLatin(alias)
    ? new RegExp(`(?<![a-z0-9@.])${escapeRe(alias).replace(/ /g, '\\s*')}(?![a-z0-9])`, 'i')
    : new RegExp(escapeRe(alias).replace(/ /g, '\\s*'), 'u'),
}));

export interface BankMatch {
  id: string;
  raw: string;
  index: number;
}

/** "mera account SBI me hai", "my HDFC", "SBI account se kate": the victim's own bank */
const OWN_BEFORE = /(?:mera|meri|mere|my|मेरा|मेरी|मेरे|నా|ನನ್ನ)\s+(?:(?:bank|account|khata|a\/c)\s+)?$/iu;
const OWN_AFTER = /^\s*(?:bank\s*)?(?:account|a\/c|acct|khat[ae]|खाते|खाता|ఖాతా|ಖಾತೆ)/iu;
/** "ICICI ke naam se call aaya", "pretending to be from Axis": the bank the fraudster pretended to be (often the victim's own) */
const POSING_AFTER = /^\s*(?:bank\s*)?(?:ke naam se|ka naam|ke naam|wala|waale|wale|se bol|official|executive|customer care|से बोल|के नाम से|పేరుతో|ಹೆಸರಿನಲ್ಲಿ)/iu;
const POSING_BEFORE = /(?:pretend\w*|posing as|claimed to be|calling from|from)\s+(?:the\s+)?$/i;
/** where the money went: "paise HDFC account me gaye", "fraudster ka account ICICI me hai" */
const DEST_AFTER = /^\s*(?:bank\s*)?(?:account|a\/c|khate|khata)?\s*(?:me|mein|में|ko|को)\s*(?:gaye|gaya|gayi|transfer|bheje|bheja|chale|credit)/iu;
const DEST_BEFORE = /(?:fraudster|thag|thug|scammer|uska|uske|unka|his|their|beneficiary)\s*(?:ka|ke|ki|'s)?\s*(?:bank|account|a\/c|khata)?\s*$/iu;
/** "SBI nahi, HDFC hai": a bank that is denied */
const NEGATED_AFTER = /^\s*(?:bank\s*)?(?:nahi|nahin|not|no|illa|alla|kaadu|kadu|ledu|नहीं|కాదు|లేదు|ಅಲ್ಲ|ಇಲ್ಲ)(?![\p{L}])/iu;

/**
 * The victim's bank. With one bank named, the earliest, longest mention. With several, prefer the one tied
 * to "my account" over one the fraudster only pretended to be ("ICICI ke naam se call aaya, account SBI me hai").
 */
export function findBank(text: string, loose = false): BankMatch | undefined {
  const found = new Map<string, BankMatch>();
  for (const { id, re } of MATCHERS) {
    const m = re.exec(text);
    if (!m) continue;
    const prev = found.get(id);
    if (!prev || m.index < prev.index || (m.index === prev.index && m[0].length > prev.raw.length)) found.set(id, { id, raw: m[0], index: m.index });
  }
  // drop matches nested inside a longer one ("india" inside "bank of india")
  const all = [...found.values()].filter((a) => ![...found.values()].some((b) => b !== a && b.index <= a.index && b.index + b.raw.length >= a.index + a.raw.length && b.raw.length > a.raw.length));
  if (all.length > 0) {
    const score = (b: BankMatch): number => {
      const before = text.slice(Math.max(0, b.index - 24), b.index);
      const after = text.slice(b.index + b.raw.length, b.index + b.raw.length + 24);
      let s = 0;
      if (OWN_BEFORE.test(before) || OWN_AFTER.test(after)) s += 2;
      if (POSING_AFTER.test(after) || POSING_BEFORE.test(before)) s -= 1;
      if (DEST_AFTER.test(after) || DEST_BEFORE.test(before)) s -= 3;
      if (NEGATED_AFTER.test(after)) s -= 4;
      return s;
    };
    all.sort((a, b) => (all.length > 1 ? score(b) - score(a) : 0) || a.index - b.index || b.raw.length - a.raw.length);
    const top = all[0];
    // "SBI nahi" on its own says which bank it is NOT
    if (NEGATED_AFTER.test(text.slice(top.index + top.raw.length, top.index + top.raw.length + 16))) return undefined;
    return top;
  }
  if (loose) {
    // "Federal Bank", "south indian bank" — keep whatever bank name the user said.
    // "Saraswat Bank", "my bank is Cosmos Co-operative Bank": keep whatever bank name the user said.
    const STOP = /^(?:my|the|a|an|from|mera|meri|mere|it|was|is|tha|hai|of|in|se|ka|ki|bank|and|account)$/i;
    for (const m of text.matchAll(/\bbank\b/gi)) {
      const words = text.slice(0, m.index).trim().split(/\s+/).slice(-3);
      while (words.length && STOP.test(words[0])) words.shift();
      if (words.some((w) => STOP.test(w)) || words.length === 0) {
        const last: string[] = [];
        for (let k = words.length - 1; k >= 0 && !STOP.test(words[k]); k--) last.unshift(words[k]);
        words.splice(0, words.length, ...last);
      }
      if (words.length && words.every((w) => /^[A-Za-z][A-Za-z.&-]+$/.test(w))) {
        const name = words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ');
        return { id: `${name} Bank`, raw: `${words.join(' ')} ${m[0]}`, index: m.index! };
      }
    }
  }
  return undefined;
}
