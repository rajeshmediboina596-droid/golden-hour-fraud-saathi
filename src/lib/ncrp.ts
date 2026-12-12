/**
 * The complaint laid out the way the National Cybercrime Reporting Portal (cybercrime.gov.in,
 * "Report Cyber Crime" > financial fraud) asks for it, field by field, in the portal's order and
 * with its English labels, so a helper can copy each value straight into the form.
 *
 * Saathi never submits anything: the portal needs the victim's own login (OTP to their phone).
 * Missing values are left empty, never guessed. OTP / PIN / card numbers never appear (they are
 * never stored in the fields in the first place).
 */
import { bankName, formatPhone } from './extract';
import type { Fields, FraudType } from './types';

export interface PortalField {
  /** the portal's own label */
  label: string;
  /** value to paste; '' when we do not have it */
  value: string;
  /** a suggestion the person should confirm (e.g. the sub-category) */
  suggested?: boolean;
}

/** Sub-categories the portal offers under "Online Financial Fraud". */
export const NCRP_SUBCATEGORY = {
  upi: 'UPI Related Frauds',
  vishing: 'Fraud Call/Vishing',
  netbanking: 'Internet Banking Related Fraud',
  card: 'Debit/Credit Card Fraud/Sim Swap Fraud',
  wallet: 'E-Wallet Related Fraud',
} as const;

/** Best-matching portal sub-category for the fraud, preferring how the money actually moved. */
export function subCategory(f: Fields): string {
  const tags = new Set<FraudType>([...(f.fraudTags ?? []), ...(f.fraudType ? [f.fraudType] : [])]);
  const viaUpi = Boolean(f.fraudsterUpi) || (f.utr !== undefined && /^\d{12}$/.test(f.utr)) || tags.has('upi_collect') || tags.has('qr_scam');
  if (tags.has('upi_collect') || tags.has('qr_scam')) return NCRP_SUBCATEGORY.upi;
  if (tags.has('remote_access') || tags.has('phishing_link')) return viaUpi ? NCRP_SUBCATEGORY.upi : NCRP_SUBCATEGORY.netbanking;
  if (tags.has('fake_bank_call') || tags.has('fake_customer_care') || tags.has('otp_shared')) return NCRP_SUBCATEGORY.vishing;
  if (viaUpi) return NCRP_SUBCATEGORY.upi;
  return NCRP_SUBCATEGORY.vishing;
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** "12/12/2026 06:17 PM" in India time, the way the portal's date and time pickers read. */
export function portalDateTime(iso: string | undefined): { date: string; time: string } {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  // shift to IST whatever the device's zone is
  const ist = new Date(d.getTime() + (330 + d.getTimezoneOffset()) * 60_000);
  const h = ist.getHours();
  return {
    date: `${pad(ist.getDate())}/${pad(ist.getMonth() + 1)}/${ist.getFullYear()}`,
    time: `${pad(h % 12 || 12)}:${pad(ist.getMinutes())} ${h < 12 ? 'AM' : 'PM'}`,
  };
}

/** The portal form, in its order. `description` is the prepared incident narrative. */
export function portalFields(f: Fields, description: string): PortalField[] {
  const when = portalDateTime(f.time?.iso);
  return [
    { label: 'Category of complaint', value: 'Online Financial Fraud' },
    { label: 'Sub-category of complaint', value: subCategory(f), suggested: true },
    { label: 'Approximate date of incident', value: when.date || (f.time?.label ?? '') },
    { label: 'Approximate time of incident', value: when.time },
    { label: 'Bank / Wallet / Merchant', value: f.bank ? bankName(f.bank) : '' },
    { label: 'Account No. / Wallet ID (your account)', value: f.accountLast4 ? `XXXX${f.accountLast4}` : '' },
    { label: 'Transaction ID / UTR Number', value: f.utr ?? '' },
    { label: 'Transaction date', value: when.date },
    { label: 'Fraud amount (₹)', value: f.amount ? String(f.amount) : '' },
    { label: 'Suspect mobile number', value: f.fraudsterPhone ? formatPhone(f.fraudsterPhone) : '' },
    { label: 'Suspect UPI ID', value: f.fraudsterUpi ?? '' },
    { label: 'Suspect account holder name', value: f.payeeName ?? '' },
    { label: 'Incident details (description)', value: description },
  ];
}

/** Everything in one block, for pasting into notes or sending to the family member who files. */
export function portalText(fields: PortalField[]): string {
  return fields.map((p) => `${p.label}: ${p.value || '(not available)'}`).join('\n');
}

/** A mailto: link that opens the person's own email app with the block request ready to send. */
export function bankEmailUrl(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
