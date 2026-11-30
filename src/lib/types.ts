/**
 * The 10 Indian languages that both Chrome speech and Sarvam support, plus English.
 * The four "core" languages have hand-written text inline; the other seven are loaded on
 * demand from src/locales/<code>.ts (machine-drafted with Sarvam, then checked) and fall
 * back to English for anything missing.
 */
export type CoreLang = 'en' | 'hi' | 'te' | 'kn';
export type ExtraLang = 'ta' | 'ml' | 'mr' | 'bn' | 'gu' | 'pa' | 'or';
export type Lang = CoreLang | ExtraLang;

export const CORE_LANGS: CoreLang[] = ['en', 'hi', 'te', 'kn'];
export const EXTRA_LANGS: ExtraLang[] = ['ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'or'];
export const isCoreLang = (l: Lang): l is CoreLang => (CORE_LANGS as Lang[]).includes(l);

/** Display order: Hindi first (most speakers), then the south and the east and west, English last. */
export const LANGS: Lang[] = ['hi', 'te', 'kn', 'ta', 'ml', 'mr', 'bn', 'gu', 'pa', 'or', 'en'];

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as string[]).includes(v);

export const SPEECH_LOCALE: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  ml: 'ml-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
  or: 'or-IN',
};

/** English names, used in the complaint ("translated from Tamil") and the AI prompt. */
export const LANG_EN: Record<Lang, string> = {
  en: 'English',
  hi: 'Hindi',
  te: 'Telugu',
  kn: 'Kannada',
  ta: 'Tamil',
  ml: 'Malayalam',
  mr: 'Marathi',
  bn: 'Bengali',
  gu: 'Gujarati',
  pa: 'Punjabi',
  or: 'Odia',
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
