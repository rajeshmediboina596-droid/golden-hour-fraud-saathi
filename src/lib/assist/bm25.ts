/**
 * Tiny BM25 retriever over the playbooks, built for messy, multilingual, spoken input:
 *  - Unicode-aware tokens (Devanagari / Telugu / Kannada keep their vowel signs)
 *  - query words not in the vocabulary snap to the closest known word (typos: "phnoe", "stollen",
 *    "whatsap") or to a known word sharing a long prefix (Indic suffixes: "పోయింది" ~ "పోయిన")
 *  - a bonus when a whole multi-word keyword phrase appears ("collect request", "paise kat gaye")
 */
export interface Doc {
  id: string;
  /** keyword phrases */
  kw: string[];
}

export interface Hit {
  id: string;
  score: number;
  /** keyword phrases that matched exactly (for debugging / tests) */
  phrases: string[];
}

const K1 = 1.2;
const B = 0.6;

/** lower-case, unify look-alike characters, strip punctuation; keeps @ . for UPI-ish words out */
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200b-\u200d\ufeff]/g, '') // zero-width joiners typed by Indic keyboards
    .replace(/[’'`]/g, '')
    .replace(/फ़/g, 'फ')
    .replace(/ज़/g, 'ज')
    .replace(/ड़/g, 'ड')
    .replace(/क़/g, 'क')
    .replace(/[^\p{L}\p{M}\p{N}+]+/gu, ' ')
    .trim();
}

/** Function words in all four languages (and romanized): they carry no meaning for retrieval. */
export const STOPWORDS = new Set(
  (
    'a an the is am are was were be been being i me my mine we our you your he she it its they them their this that these those ' +
    'to of in on at by for from with and or but not no yes so then than there here what which who whom how why when where ' +
    'do does did done have has had will would can could should shall may might must just very also too now some any all ' +
    'please ok okay hi hello sir madam haan han ha ji got get getting gets also again still even someone somebody anyone ' +
    'ka ki ke ko se hai hain tha thi the hua hui ho hoga gaya gayi gaye kya mera meri mere mujhe maine aur ek ne par bhi to toh wo woh ye yeh ' +
    // romanized Hindi helper verbs and "not" ("video call kiya" is not "otp share kiya")
    'kiya kiye kar karke karne de diya diye di liya raha rahi rahe nahi nahin nhi ' +
    'में का की के को से है हैं था थी थे हुआ हुई हो और एक ने पर भी तो वो वह ये यह मेरा मेरी मेरे मुझे मैंने मैं क्या जी हाँ गया गई गए रहा रही रहे ' +
    'na naa nenu naaku idi adi ani oka emi ee aa ' +
    'నా నేను నాకు ఇది అది అని ఒక ఏమి ఈ ఆ మరియు కూడా అయింది అయ్యింది ఆయింది ఉంది ఉన్నాయి వచ్చింది చేశారు ' +
    'nanna naanu nanage idu adu mattu ondu enu ' +
    'ನನ್ನ ನಾನು ನನಗೆ ಇದು ಅದು ಮತ್ತು ಒಂದು ಏನು ಈ ಆ ಕೂಡ ಆಗಿದೆ ಆಯಿತು ಇದೆ ಬಂತು ಮಾಡಿದರು ' +
    'है हुआ हुई हो गया गई रहा रहे ' +
    // the seven extra languages: "my / I / me / is / a / this / from / went" carry no meaning, and
    // translated playbook titles are full of them ("મારા નામે..." made "મારા ખાતામાંથી" look like a fake profile)
    'என் என்னுடைய எனது நான் எனக்கு என்னை ஒரு இது அது ' +
    'എന്റെ ഞാൻ എനിക്ക് എന്നെ ഒരു ഇത് അത് ' +
    'माझा माझी माझे माझ्या मी मला आहे आहेत झाले झाला झाली ' +
    'আমার আমি আমাকে একটা এটা হয়েছে থেকে ' +
    'મારા મારો મારી મારું મેં હું મને છે એક આ થઈ ગયું ગયો ' +
    'ਮੇਰੇ ਮੇਰਾ ਮੇਰੀ ਮੈਂ ਮੈਨੂੰ ਹੈ ਹਨ ਇੱਕ ਗਿਆ ਗਏ ਗਈ ' +
    'ମୋ ମୋର ମୁଁ ମତେ ମୋତେ ଅଛି ଏକ ଏହା ' +
    // "did / doing" verbs: the task-scam titles ("లైక్ చేసి", "ಲೈಕ್ ಮಾಡಿ") made "కాల్ చేసి" look like a task scam
    'చేసి చేసిన చేయండి ಮಾಡಿ ಮಾಡಿದ ' +
    // "they asked": asking is not the problem ("asked a fee for a job")
    'అడిగారు ಕೇಳಿದರು'
  ).split(' '),
);

export function tokenize(text: string): string[] {
  const n = normalize(text);
  return n ? n.split(' ').filter((w) => (w.length > 1 || /\p{N}/u.test(w)) && !STOPWORDS.has(w)) : [];
}

/** Levenshtein distance with an early exit once it exceeds `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let pp: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      // adjacent transposition counts as one edit ("whtasapp")
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
      cur.push(v);
      if (v < best) best = v;
    }
    if (best > max) return max + 1;
    pp = prev;
    prev = cur;
  }
  return prev[b.length];
}

const isLatin = (w: string): boolean => /^[a-z0-9+]+$/.test(w);

/** "stolen" -> "stln", "phone" -> "phn" */
const skeleton = (w: string): string => w.replace(/[aeiou]/g, '');

function commonPrefix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

export class Bm25 {
  private docs: { id: string; tf: Map<string, number>; len: number; phrases: string[] }[] = [];
  private df = new Map<string, number>();
  private avgLen = 1;
  private vocab: string[] = [];
  private snapCache = new Map<string, string | null>();

  constructor(docs: Doc[]) {
    for (const d of docs) {
      const tf = new Map<string, number>();
      const phrases: string[] = [];
      let len = 0;
      for (const phrase of d.kw) {
        const toks = tokenize(phrase);
        if (toks.length > 1) phrases.push(toks.join(' '));
        for (const t of toks) {
          tf.set(t, (tf.get(t) ?? 0) + 1);
          len++;
        }
      }
      this.docs.push({ id: d.id, tf, len, phrases });
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    }
    this.avgLen = this.docs.reduce((s, d) => s + d.len, 0) / Math.max(1, this.docs.length);
    this.vocab = [...this.df.keys()];
  }

  /** in how many playbooks a word appears (1 = very distinctive) */
  docFreq(t: string): number {
    return this.df.get(t) ?? 0;
  }

  private idf(t: string): number {
    const n = this.df.get(t) ?? 0;
    return Math.log(1 + (this.docs.length - n + 0.5) / (n + 0.5));
  }

  /** Map an unknown query word to a vocabulary word (typo or inflection), or null. */
  snap(word: string): string | null {
    if (this.df.has(word)) return word;
    const cached = this.snapCache.get(word);
    if (cached !== undefined) return cached;
    let best: string | null = null;
    let bestScore = Infinity;
    if (word.length >= 5 && !/^\d+$/.test(word)) {
      const max = word.length >= 9 ? 2 : 1;
      for (const v of this.vocab) {
        if (v.length < 5) continue;
        const d = editDistance(word, v, max);
        if (d <= max && d < bestScore) {
          best = v;
          bestScore = d;
        }
      }
      // Indic words change their endings ("poyindi" / "poyayi", "చోరీ" / "చోరీకి"): share a long prefix
      if (!best) {
        for (const v of this.vocab) {
          const p = commonPrefix(word, v);
          const need = isLatin(word) ? 5 : 3;
          if (p >= need && p >= Math.min(word.length, v.length) - 2) {
            const score = 10 - p;
            if (score < bestScore) {
              best = v;
              bestScore = score;
            }
          }
        }
      }
    }
    // texting without vowels ("phne stln"): same consonant skeleton as a known word
    if (!best && isLatin(word) && !/\d/.test(word)) {
      const sk = skeleton(word);
      if (sk.length >= 3 && sk.length >= word.length - 1) {
        for (const v of this.vocab) {
          if (isLatin(v) && v.length > word.length && skeleton(v) === sk) {
            best = v;
            break;
          }
        }
      }
    }
    this.snapCache.set(word, best);
    return best;
  }

  search(text: string): Hit[] {
    const raw = tokenize(text);
    const q = raw.map((w) => this.snap(w)).filter((w): w is string => w !== null);
    /** exact words count fully; typo / inflection matches a bit less */
    const weight = new Map<string, number>();
    raw.forEach((w) => {
      const v = this.snap(w);
      if (v) weight.set(v, Math.max(weight.get(v) ?? 0, v === w ? 1 : 0.75));
    });
    const joined = ` ${raw.join(' ')} `;
    const snappedJoined = ` ${q.join(' ')} `;
    const uniq = [...new Set(q)];
    const hits: Hit[] = [];
    for (const d of this.docs) {
      let score = 0;
      for (const t of uniq) {
        const f = d.tf.get(t);
        if (!f) continue;
        score += (weight.get(t) ?? 1) * this.idf(t) * ((f * (K1 + 1)) / (f + K1 * (1 - B + (B * d.len) / this.avgLen)));
      }
      const phrases = d.phrases.filter((p) => joined.includes(` ${p} `) || snappedJoined.includes(` ${p} `));
      score += phrases.length * 2.5;
      if (score > 0) hits.push({ id: d.id, score, phrases });
    }
    return hits.sort((a, b) => b.score - a.score);
  }
}
