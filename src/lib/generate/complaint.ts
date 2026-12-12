import { bankName, formatINR, formatPhone } from '../extract';
import { isLandline } from '../extract/phone';
import { scrubOutput } from '../extract/mask';
import { subCategory } from '../ncrp';
import type { Fields, FraudType } from '../types';
import { amountText, bankText, consentSentence, dmy, fraudTypeText, incidentWhen } from './format';

/**
 * The complaint, laid out in the order the National Cybercrime Reporting Portal (cybercrime.gov.in,
 * "Report Financial Fraud") and the 1930 operator ask for it: incident (category, sub-category, date and
 * time), transaction (bank, account, UTR, date, amount), suspect (mobile, UPI ID), a first-person
 * description, then the complainant. Anything not known is marked, never invented. Saathi only prepares
 * it: the person files it on 1930 / cybercrime.gov.in.
 */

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

function describe(f: Fields, now: Date): string {
  const when = incidentWhen(f.time, now)?.sentence ?? 'Recently';
  const bank = f.bank ? bankName(f.bank) : 'my bank';
  const account = `my ${f.bank ? bankName(f.bank) : 'bank'} account${f.accountLast4 ? ` ending ${f.accountLast4}` : ''}`;
  const amt = f.amount ? formatINR(f.amount) : 'money';
  const payee = f.payeeName ? ` (beneficiary name as per the bank SMS: ${f.payeeName})` : '';
  const to = f.fraudsterUpi ? ` to UPI ID ${f.fraudsterUpi}${payee}` : f.payeeName ? ` to ${f.payeeName}` : '';
  const ref = f.utr ? ` (UTR / transaction reference ${f.utr})` : '';
  const from = f.fraudsterPhone ? ` from the number ${formatPhone(f.fraudsterPhone)}` : '';
  const how: Record<FraudType, string> = {
    fake_bank_call: `I received a call${from} from a person pretending to be an official of ${bank}. Saying that my account / KYC needed attention, the caller made me share details`,
    otp_shared: `a person${from} tricked me into sharing an OTP`,
    upi_collect: `a person${from} sent me a UPI request and told me to enter my UPI PIN to receive money`,
    fake_customer_care: `I contacted a fake customer care number${from}, and the person tricked me into making payments / sharing details`,
    qr_scam: `a person${from} asked me to scan a QR code, saying I would receive money`,
    investment_scam: `a person${from} lured me into an investment / online task scheme`,
    remote_access: `a person${from} made me install a screen-sharing app and gained access to my phone`,
    phishing_link: `I received a link${from} and on opening it my details were captured`,
    lottery_job: `a person${from} offered me a prize / job and asked for payments`,
    other: `I was cheated by a person${from}`,
  };
  const start = how[f.fraudType ?? 'other'];
  const otp = f.fraudType !== 'otp_shared' && f.fraudTags?.includes('otp_shared') ? ', including an OTP' : '';
  const consent = consentSentence(f);
  return [
    `${when}, ${start}${otp}.`,
    `As a result, ${amt} was debited from ${account}${to}${ref}.`,
    consent,
    'I request that the amount be frozen / put on hold in the beneficiary account and returned to me, and that action be taken against the fraudster.',
  ].join(' ');
}

function line(label: string, value: string | undefined): ComplaintLine {
  return { label, value: value ? scrubOutput(value) : NOT_GIVEN, missing: !value };
}

export function generateComplaint(f: Fields, now: Date = new Date(), opts: ComplaintOptions = {}): Complaint {
  const when = incidentWhen(f.time, now);
  const incident: ComplaintLine[] = [
    { label: 'Category', value: 'Online Financial Fraud', missing: false },
    // the same suggestion the send kit's portal fields show (src/lib/ncrp.ts)
    { label: 'Sub-category (suggested)', value: subCategory(f), missing: false },
    line('Type of fraud', fraudTypeText(f)),
    line('Approximate date & time of incident', when?.field),
  ];
  const transaction: ComplaintLine[] = [
    line('Bank / Wallet / Merchant', bankText(f)),
    line('Transaction ID (UTR / RRN)', f.utr),
    ...(when?.date ? [line('Transaction date', when.date)] : []),
    line('Fraud amount', amountText(f)),
  ];
  const suspect: ComplaintLine[] = [
    ...(f.fraudsterPhone ? [line(isLandline(f.fraudsterPhone) ? 'Suspect phone number (landline)' : 'Suspect mobile number', formatPhone(f.fraudsterPhone))] : []),
    ...(f.fraudsterUpi ? [line('Suspect UPI ID', f.fraudsterUpi)] : []),
    ...(!f.fraudsterPhone && !f.fraudsterUpi ? [line('Suspect mobile number / UPI ID', undefined)] : []),
    ...(f.payeeName ? [line('Beneficiary name (as per bank SMS)', f.payeeName)] : []),
  ];
  const lines = [...incident, ...transaction, ...suspect];

  const description = scrubOutput(describe(f, now));
  const ownWords = opts.ownWords?.replace(/\s+/g, ' ').trim().slice(0, 1500) || undefined;
  const ownBlock = ownWords
    ? ['', `In my own words${opts.ownWordsFrom ? ` (machine-translated from ${opts.ownWordsFrom})` : ''}:`, `"${ownWords}"`]
    : [];
  const section = (title: string, rows: ComplaintLine[]) => ['', title, ...rows.map((l) => `${l.label}: ${l.value}`)];
  const text = scrubOutput(
    [
      'COMPLAINT: ONLINE FINANCIAL FRAUD (UPI / BANKING)',
      `Prepared on ${dmy(now)} with Saathi, to be reported on 1930 / cybercrime.gov.in. Not filed yet: final reporting must be done there.`,
      ...section('1. INCIDENT DETAILS', incident),
      ...section('2. TRANSACTION DETAILS', transaction),
      ...section('3. SUSPECT DETAILS', suspect),
      '',
      '4. DESCRIPTION OF THE INCIDENT',
      description,
      ...ownBlock,
      '',
      '5. COMPLAINANT DETAILS',
      'Name: [Your name]',
      'Mobile number: [Your mobile]',
      'Full account number: [Your account number]',
      'Address: [Your address]',
    ].join('\n'),
  );
  return { lines, description, ownWords: ownWords && scrubOutput(ownWords), text };
}
