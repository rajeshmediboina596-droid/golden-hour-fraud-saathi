export type Lang = 'en' | 'hi' | 'te' | 'kn';

export const LANGS: Lang[] = ['hi', 'te', 'kn', 'en'];

export const SPEECH_LOCALE: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
};

export type FraudType =
  | 'fake_bank_call'
  | 'otp_shared'
  | 'upi_collect'
  | 'fake_customer_care'
  | 'qr_scam'
  | 'investment_scam'
  | 'remote_access'
  | 'phishing_link'
  | 'lottery_job'
  | 'other';

export const FRAUD_TYPES: FraudType[] = [
  'fake_bank_call',
  'otp_shared',
  'upi_collect',
  'fake_customer_care',
  'qr_scam',
  'investment_scam',
  'remote_access',
  'phishing_link',
  'lottery_job',
  'other',
];

export interface TimeInfo {
  /** Human readable, English, e.g. "Today, 10:30 AM" or "Just now (about 2:05 PM)" */
  label: string;
  /** ISO timestamp when it can be computed */
  iso?: string;
  /** where it came from; a date-only SMS time must not replace a more precise spoken one */
  source?: 'sms';
}

/** Everything the complaint needs. All optional while collecting. */
export interface Fields {
  amount?: number;
  bank?: string;
  time?: TimeInfo;
  fraudType?: FraudType;
  fraudTags?: FraudType[];
  fraudsterPhone?: string;
  fraudsterUpi?: string;
  utr?: string;
  accountLast4?: string;
  /** Beneficiary name as shown in the debit SMS */
  payeeName?: string;
}

/** Fields the conversation asks about, in this order. */
export type AskField = 'amount' | 'bank' | 'time' | 'fraudType' | 'fraudsterId' | 'utr';

export const ASK_ORDER: AskField[] = ['amount', 'bank', 'time', 'fraudType', 'fraudsterId', 'utr'];
export const REQUIRED_FIELDS: AskField[] = ['amount', 'time', 'bank'];

export interface ExtractResult {
  fields: Fields;
  /** Input text with OTP / PIN / card numbers replaced by a mask */
  safeText: string;
  /** How many sensitive numbers were hidden */
  maskedCount: number;
  /** True when the input looked like a bank debit SMS */
  isSms: boolean;
  /** True when the input is a bank SMS about money RECEIVED (nothing is taken from it) */
  isCredit?: boolean;
}
