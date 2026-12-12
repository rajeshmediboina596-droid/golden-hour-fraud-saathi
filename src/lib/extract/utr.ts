import type { Found } from './upi';

/**
 * UTR / UPI reference (RRN) numbers.
 * - UPI RRN: 12 digits
 * - NEFT/IMPS/RTGS UTR: 16-22 alphanumeric (e.g. SBIN526331123456, HDFCN52026112712345)
 * Labelled forms: "UTR", "RRN", "Ref No", "UPI Ref", "Txn ID", "Transaction ID", "UPI:", "UPI/P2A/<rrn>/".
 */

const LABEL =
  '(?:utr|rrn|upi\\s*ref(?:erence)?|imps\\s*ref|neft\\s*ref|ref(?:erence)?|txn|transaction|trans|यूटीआर|यू\\s*टी\\s*आर|रेफरेंस|ट्रांजैक्शन|యూటీఆర్|యుటిఆర్|రిఫరెన్స్|ట్రాన్సాక్షన్|ಯುಟಿಆರ್|ರೆಫರೆನ್ಸ್|ವಹಿವಾಟು)';

const LABELLED = new RegExp(
  `(?<![\\p{L}])${LABEL}\\.?\\s*(?:no|num|number|id|ref|नंबर|నంబర్|ಸಂಖ್ಯೆ)?\\.?\\s*(?:is|hai|ha|tha|:|-|#|=|है|था)?\\s*(?:no\\.?|number)?\\s*[:#=-]?\\s*([A-Z0-9]{8,22})(?![A-Z0-9])`,
  'giu',
);
const UPI_COLON = /upi\s*[:/]\s*(?:(?:p2a|p2m|dr|cr|collect|pay)\s*\/\s*)?(\d{12})(?!\d)/gi;
const PLAIN_RRN = /(?<![\w@+])(\d{12})(?![\w@])/g;
const PLAIN_ALNUM = /(?<![\w@.])((?=[A-Z0-9]*\d)(?=(?:[A-Z0-9]*[A-Z]){2})[A-Z0-9]{16,22})(?![\w@])/g;

const ACCOUNT_BEFORE = /(?:a\/c|acct|account|khata|khate|खाता|खाते|ac)\s*(?:no\.?|num(?:ber)?|nambar|नंबर)?\s*(?:is|hai|tha|:|-|#)?\s*$/i;

function hasEnoughDigits(s: string): boolean {
  return (s.match(/\d/g)?.length ?? 0) >= 6;
}

function phoneLike(s: string): boolean {
  return /^(?:91)?[6-9]\d{9}$/.test(s);
}

export function findUtr(text: string, loose = false): Found<string> | undefined {
  for (const m of text.matchAll(UPI_COLON)) return { value: m[1], raw: m[0] };
  for (const m of text.matchAll(LABELLED)) {
    const v = m[1].toUpperCase();
    if (hasEnoughDigits(v) && v.length >= 10) return { value: v, raw: m[0] };
  }
  for (const m of text.matchAll(PLAIN_RRN)) {
    // "fraudster account number 123456789012 IFSC SBIN0001234": a bank account, not a transaction reference
    const before = text.slice(Math.max(0, m.index! - 28), m.index!);
    const after = text.slice(m.index! + m[0].length, m.index! + m[0].length + 12);
    if (ACCOUNT_BEFORE.test(before) || /^\W*ifsc/i.test(after)) continue;
    if (!phoneLike(m[1])) return { value: m[1], raw: m[0] };
  }
  for (const m of text.matchAll(PLAIN_ALNUM)) return { value: m[1], raw: m[0] };
  if (loose) {
    // Answering "what is the UTR?": accept any long reference-looking token.
    const m = /(?<![\w@])([A-Za-z0-9]{10,22})(?![\w@])/.exec(text);
    if (m && hasEnoughDigits(m[1]) && !phoneLike(m[1])) return { value: m[1].toUpperCase(), raw: m[0] };
  }
  return undefined;
}

export function isPlausibleUtr(s: string): boolean {
  const v = s.trim().toUpperCase();
  return /^[A-Z0-9]{10,22}$/.test(v) && hasEnoughDigits(v);
}
