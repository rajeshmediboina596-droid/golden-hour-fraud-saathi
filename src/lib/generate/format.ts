import { bankName, formatINR, formatPhone } from '../extract';
import type { Fields } from '../types';

/** Read long numbers in small groups so they are easy to say on the phone: 6331 1234 5678 */
export function groupDigits(s: string, size = 4): string {
  const clean = s.replace(/\s+/g, '');
  const parts: string[] = [];
  for (let i = 0; i < clean.length; i += size) parts.push(clean.slice(i, i + size));
  return parts.join(' ');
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
