import { bankName, formatINR, formatPhone } from '../extract';
import { fmtClock } from '../extract/time';
import type { Fields, FraudType, TimeInfo } from '../types';

/** Read long numbers in small groups so they are easy to say on the phone: 6331 1234 5678 */
export function groupDigits(s: string, size = 4): string {
  const clean = s.replace(/\s+/g, '');
  const parts: string[] = [];
  for (let i = 0; i < clean.length; i += size) parts.push(clean.slice(i, i + size));
  return parts.join(' ');
}

/**
 * The time label as the start of an English sentence:
 *   "Just now (around 3:00 PM)" -> "A few minutes ago (around 3:00 PM)"
 *   "Yesterday night" -> "Last night", "Today, 2:00 PM" -> "Today at 2:00 PM", "27 Nov 2026" -> "On 27 Nov 2026"
 */
export function whenPhrase(label: string | undefined): string {
  const l = (label ?? '').trim();
  if (!l) return 'Recently';
  if (/^just now/i.test(l)) return l.replace(/^just now/i, 'A few minutes ago');
  if (/^(?:about|within|earlier|a few)\b/i.test(l)) return l[0].toUpperCase() + l.slice(1);
  const day = /^(today|yesterday)(?:,\s*|\s+)?(.*)$/i.exec(l);
  if (day) {
    const [, d, rest] = day;
    const today = /^today$/i.test(d);
    if (!rest) return today ? 'Today' : 'Yesterday';
    if (/^(?:morning|afternoon|evening)$/i.test(rest)) return today ? `This ${rest}` : `Yesterday ${rest}`;
    if (/^night$/i.test(rest)) return today ? 'Tonight' : 'Last night';
    return `${today ? 'Today' : 'Yesterday'} at ${rest}`;
  }
  return `On ${l}`;
}

/** Lower-case the first letter for mid-sentence use, keeping acronyms ("KYC", "OTP", "UPI") as they are. */
export function lowerFirst(s: string): string {
  return /^[A-Z](?:[a-z]|\s)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

export function amountText(f: Fields): string | undefined {
  return f.amount ? formatINR(f.amount) : undefined;
}

export function bankText(f: Fields): string | undefined {
  if (!f.bank) return undefined;
  const name = bankName(f.bank);
  return f.accountLast4 ? `${name} (A/c ending ${f.accountLast4})` : name;
}

export function fraudsterText(f: Fields): string | undefined {
  const parts: string[] = [];
  if (f.fraudsterPhone) parts.push(formatPhone(f.fraudsterPhone));
  if (f.fraudsterUpi) parts.push(f.fraudsterUpi);
  return parts.length ? parts.join(' / ') : undefined;
}

export const FRAUD_EN: Record<NonNullable<Fields['fraudType']>, string> = {
  fake_bank_call: 'Fake bank / KYC call (impersonation of bank official)',
  otp_shared: 'OTP shared with fraudster',
  upi_collect: 'UPI collect request / UPI PIN entered on fraudulent request',
  fake_customer_care: 'Fake customer care number',
  qr_scam: 'QR code scam',
  investment_scam: 'Investment / online task scam',
  remote_access: 'Remote access / screen-sharing app fraud',
  phishing_link: 'Phishing link',
  lottery_job: 'Lottery / prize / job offer fraud',
  other: 'Other online financial fraud',
};

export function fraudTypeText(f: Fields): string | undefined {
  if (!f.fraudType) return undefined;
  const extra = (f.fraudTags ?? []).filter((t) => t !== f.fraudType && t === 'otp_shared');
  return FRAUD_EN[f.fraudType] + (extra.length ? '; OTP was shared' : '');
}

/** 27-11-2026: the DD-MM-YYYY form the cybercrime portal and banks use. */
export function dmy(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export interface IncidentWhen {
  /** for the "date & time" field: "27-11-2026, around 2:30 PM", "26-11-2026, night" */
  field: string;
  /** DD-MM-YYYY when the day is known */
  date?: string;
  /** start of the narrative: "On 27-11-2026 at around 2:30 PM", "On the night of 26-11-2026" */
  sentence: string;
}

/**
 * Turn the extractor's English time label into absolute date and time, so a complaint copied or filed
 * later never says "just now". Anything it can't place (a typed free-text edit) is kept as given.
 */
export function incidentWhen(time: TimeInfo | undefined, now: Date = new Date()): IncidentWhen | undefined {
  const label = time?.label?.trim();
  if (!label) return undefined;
  const approx = /^(?:just now|about|within|earlier|a few)\b/i.test(label);
  if (time?.iso && !Number.isNaN(new Date(time.iso).getTime())) {
    const d = new Date(time.iso);
    const date = dmy(d);
    const clock = fmtClock(d);
    return {
      field: `${date}, ${approx ? 'around ' : ''}${clock}`,
      date,
      sentence: `On ${date} at ${approx ? 'around ' : ''}${clock}`,
    };
  }
  // "Just now (around 2:30 PM)" without a timestamp (restored or AI-filled): it was today
  const around = approx ? /\(around (\d{1,2}:\d{2} [AP]M)\)$/.exec(label) : null;
  if (around) {
    const date = dmy(now);
    return { field: `${date}, around ${around[1]}`, date, sentence: `On ${date} at around ${around[1]}` };
  }
  // the "Within the last hour" / "Earlier today" chips carry no clock time
  if (/^within the last hour$/i.test(label)) {
    const date = dmy(now);
    return { field: `${date}, within the hour before ${fmtClock(now)}`, date, sentence: `On ${date}, within the hour before ${fmtClock(now)}` };
  }
  if (/^earlier today$/i.test(label)) {
    const date = dmy(now);
    return { field: `${date}, earlier in the day (exact time not known)`, date, sentence: `Earlier on ${date}` };
  }
  let day: Date | undefined;
  let rest = '';
  const rel = /^(today|yesterday)\b[,\s]*(.*)$/i.exec(label);
  const abs = /^(\d{1,2}) ([a-z]{3})[a-z]* (\d{4})\b[,\s]*(.*)$/i.exec(label);
  if (rel) {
    day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (/^yesterday$/i.test(rel[1]) ? 1 : 0));
    rest = rel[2];
  } else if (abs && MONTHS.includes(abs[2].toLowerCase())) {
    day = new Date(Number(abs[3]), MONTHS.indexOf(abs[2].toLowerCase()), Number(abs[1]));
    rest = abs[4];
  }
  if (!day) return { field: label, sentence: whenPhrase(label) };
  const date = dmy(day);
  rest = rest.trim();
  if (!rest) return { field: `${date} (time not known)`, date, sentence: `On ${date}` };
  if (/^(?:morning|afternoon|evening|night)$/i.test(rest)) {
    const part = rest.toLowerCase();
    return { field: `${date}, ${part}`, date, sentence: `On the ${part} of ${date}` };
  }
  return { field: `${date}, ${rest}`, date, sentence: `On ${date} at ${rest}` };
}

/** Schemes where the person was tricked into paying themselves, rather than money taken without their consent. */
const DECEIVED_INTO_PAYING: FraudType[] = ['upi_collect', 'qr_scam', 'investment_scam', 'lottery_job', 'fake_customer_care'];

/** "I did not authorise this" is only true when the money was taken; a payment made under deception is said as such. */
export function consentSentence(f: Fields): string {
  return f.fraudType && DECEIVED_INTO_PAYING.includes(f.fraudType)
    ? 'I made this payment only because I was deceived; it was not a genuine transaction.'
    : 'I did not authorise this transaction.';
}
