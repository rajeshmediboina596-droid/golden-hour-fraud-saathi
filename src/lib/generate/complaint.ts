import { bankName, formatINR, formatPhone } from '../extract';
import { scrubOutput } from '../extract/mask';
import { fmtDate } from '../extract/time';
import type { Fields } from '../types';
import { amountText, bankText, fraudTypeText, fraudsterText, whenPhrase } from './format';

export interface ComplaintLine {
  label: string;
  value: string;
  missing: boolean;
}

export interface Complaint {
  lines: ComplaintLine[];
  description: string;
  /** the victim's own account, machine-translated to English (only with Sarvam on) */
  ownWords?: string;
  text: string;
}

export interface ComplaintOptions {
  /** the victim's first spoken account, already translated to English */
  ownWords?: string;
  /** English name of the language it was translated from, e.g. "Hindi" */
  ownWordsFrom?: string;
}

const NOT_GIVEN = 'Not available (will share if found)';

function describe(f: Fields): string {
  const when = whenPhrase(f.time?.label);
  const bank = f.bank ? bankName(f.bank) : 'my bank';
  const account = f.bank ? `my ${bankName(f.bank)} account` : 'my bank account';
  const amt = f.amount ? formatINR(f.amount) : 'money';
  const to = f.fraudsterUpi ? ` to UPI ID ${f.fraudsterUpi}` : f.payeeName ? ` to ${f.payeeName}` : '';
  const ref = f.utr ? ` (UTR/Ref ${f.utr})` : '';
  const from = f.fraudsterPhone ? ` from the number ${formatPhone(f.fraudsterPhone)}` : '';
  const how: Record<NonNullable<Fields['fraudType']>, string> = {
    fake_bank_call: `I received a call${from} from a person pretending to be an official of ${bank}. Claiming that my account/KYC needed attention, the caller made me share details`,
    otp_shared: `A person${from} tricked me into sharing an OTP`,
    upi_collect: `A person${from} sent me a UPI request and told me to enter my UPI PIN to receive money`,
    fake_customer_care: `I contacted a fake customer care number${from}, and the person tricked me into making payments / sharing details`,
    qr_scam: `A person${from} asked me to scan a QR code, saying I would receive money`,
    investment_scam: `A person${from} lured me into an investment / online task scheme`,
    remote_access: `A person${from} made me install a screen-sharing app and gained access to my phone`,
    phishing_link: `I received a link${from} and on opening it my details were captured`,
    lottery_job: `A person${from} offered me a prize / job and asked for payments`,
    other: `I was cheated by a person${from}`,
  };
  const start = how[f.fraudType ?? 'other'];
  const otp = f.fraudType !== 'otp_shared' && f.fraudTags?.includes('otp_shared') ? ', including an OTP' : '';
  return `${when}, ${start}${otp}. After this, ${amt} was debited from ${account}${f.accountLast4 ? ` ending ${f.accountLast4}` : ''}${to}${ref} without my authorisation. I request that the amount be frozen / put on hold in the beneficiary account and returned to me, and that action be taken against the fraudster.`;
}

export function generateComplaint(f: Fields, now: Date = new Date(), opts: ComplaintOptions = {}): Complaint {
  const lines: ComplaintLine[] = [
    { label: 'Type of fraud', value: fraudTypeText(f) ?? '' },
    { label: 'Date & time of incident', value: f.time?.label ?? '' },
    { label: 'Amount lost', value: amountText(f) ?? '' },
    { label: "Victim's bank", value: bankText(f) ?? '' },
    { label: 'Transaction reference (UTR / RRN)', value: f.utr ?? '' },
    { label: "Fraudster's phone / UPI ID", value: fraudsterText(f) ?? '' },
    ...(f.payeeName ? [{ label: 'Beneficiary name (as per bank SMS)', value: f.payeeName }] : []),
  ].map((l) => ({ ...l, missing: !l.value, value: l.value ? scrubOutput(l.value) : NOT_GIVEN }));

  const description = describe(f);
  const ownWords = opts.ownWords?.replace(/\s+/g, ' ').trim().slice(0, 1500) || undefined;
  const ownBlock = ownWords
    ? ['', `In my own words${opts.ownWordsFrom ? ` (machine-translated from ${opts.ownWordsFrom})` : ''}:`, `"${ownWords}"`]
    : [];
  const text = scrubOutput(
    [
      'COMPLAINT: ONLINE FINANCIAL FRAUD (UPI / BANKING)',
      `Prepared on ${fmtDate(now)} with Saathi, to be reported on 1930 / cybercrime.gov.in`,
      '',
      ...lines.map((l) => `${l.label}: ${l.value}`),
      '',
      'Description:',
      description,
      ...ownBlock,
      '',
      'Complainant: [Your name] · Mobile: [Your mobile] · Account no.: [Your account number]',
    ].join('\n'),
  );
  return { lines, description, ownWords: ownWords && scrubOutput(ownWords), text };
}
