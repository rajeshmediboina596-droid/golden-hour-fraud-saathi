import type { Fields } from '../types';
import { findBank } from './bank';
import { findUtr } from './utr';
import { findUpi } from './upi';
import { parseDateTime } from './time';

/**
 * Parser for Indian bank debit SMS (SBI, HDFC, ICICI, Axis, Kotak, PNB, BoB, Canara, Union, Paytm, IPPB...).
 * Pulls out amount, account last-4, UTR / reference, payee VPA and the date/time.
 */

const DEBIT_WORD = /(?:debited|(?<![\p{L}])dr\.?(?=\s|$)|sent|withdrawn|spent|transferred|deducted|txn of|(?:has a|a)\s+debit\b|debit\s+(?:by|of)\b|(?<![\p{L}])paid(?=\s+(?:rs|inr|₹)))/iu;
const MONEY = /(?:rs\.?|inr|₹)\s*[:.]?\s*[\d,]+/i;
const CONTEXT = /(?:a\/c|acct|\bac\b|(?<![a-z])ref|rrn|upi|vpa|imps|neft|[x*]{2,}\d{2,})/i;
/**
 * Something only a bank SMS has: a masked account ("XX4821", "*4821", "a/c"), a balance, a "Ref no",
 * "Not you?", a dd-mm-yy date. Spoken stories ("I sent Rs 5000 to fraud@ybl via UPI, he called from
 * 98765 43210") have none, so they keep their phone number and fraud type.
 */
const SMS_MARK =
  /(?:[x*.]{2,}\d{2,6}|(?<![\w])[x*]\d{3,6}(?!\d)|a\/c|\bacct\b|avl\.?\s*bal|avlbl|avail\.?\s*bal|\bbal(?:ance)?\s*[:.]|not\s+(?:you|u)\b|ref\s*no|refno|(?<![a-z])ref\s*[:#]|upi\s*ref|upi\s*[:/]\s*(?:p2[am]\/)?\d|\b\d{1,2}[-/](?:\d{1,2}|[a-z]{3})[-/]\d{2,4}\b|\b\d{1,2}[a-z]{3}\d{2}\b|\bvpa\b|-\s?(?:sbi|hdfc|icici|axis|kotak|pnb|bob|canara|union)\b)/i;

export function looksLikeSms(text: string): boolean {
  return (
    DEBIT_WORD.test(text) &&
    (MONEY.test(text) || /debited\s+(?:by|for|with)\s+[\d,]+/i.test(text)) &&
    CONTEXT.test(text) &&
    SMS_MARK.test(text)
  );
}

const SENDER_BANKS: Array<[RegExp, string]> = [
  [/\b(?:[A-Z]{2}-)?SBI(?:INB|UPI|PSG|SMS)?\b|-SBI\b/, 'SBI'],
  [/\b(?:[A-Z]{2}-)?HDFCBK\b/, 'HDFC'],
  [/\b(?:[A-Z]{2}-)?ICICIB\b/, 'ICICI'],
  [/\b(?:[A-Z]{2}-)?AXISBK\b/, 'AXIS'],
  [/\b(?:[A-Z]{2}-)?KOTAKB\b/, 'KOTAK'],
  [/\b(?:[A-Z]{2}-)?PNBSMS\b/, 'PNB'],
  [/\b(?:[A-Z]{2}-)?BOB(?:TXN|SMS)\b/, 'BOB'],
  [/\b(?:[A-Z]{2}-)?CANBNK\b/, 'CANARA'],
  [/\b(?:[A-Z]{2}-)?UNIONB\b/, 'UNION'],
  [/\b(?:[A-Z]{2}-)?PAYTMB\b/, 'PAYTM'],
  [/\b(?:[A-Z]{2}-)?IPBMSG\b|\bIPPB\b/, 'IPPB'],
];

const ACCOUNT_RE =
  /(?:a\/c|a\/c\s*no\.?|acct|account|\bac\b|card)\s*(?:no\.?|number)?\s*(?:ending(?:\s*with)?|ending in)?\s*[:.]?\s*[x*.]*\s*(\d{3,6})(?!\d)/i;
const MASKED_ACCOUNT_RE = /(?<![\w])[x*]{1,12}(\d{3,6})(?!\d)/i;

export function findAccountLast4(text: string): { value: string; raw: string } | undefined {
  const m = ACCOUNT_RE.exec(text) ?? MASKED_ACCOUNT_RE.exec(text);
  if (!m) return undefined;
  return { value: m[1].slice(-4), raw: m[0] };
}

function smsAmount(text: string): number | undefined {
  const debitBy = /(?:debited|debit|deducted|sent|paid|transferred|withdrawn|spent)\s*(?:by|for|with|of)?\s*(?:transfer\s+of\s*)?(?:(?:rs\.?|inr|₹)\s*[:.]?)?\s*([\d,]+(?:\.\d{1,2})?)/i.exec(text);
  if (debitBy) {
    const v = Number(debitBy[1].replace(/,/g, ''));
    if (v > 0) return v;
  }
  // otherwise the rupee amount closest to the debit word (not a balance, limit, refund or money received)
  const debitAt = DEBIT_WORD.exec(text)?.index ?? 0;
  let best: { v: number; d: number } | undefined;
  for (const m of text.matchAll(/(?:rs\.?|inr|₹)\s*[:.]?\s*([\d,]+(?:\.\d{1,2})?)/gi)) {
    const before = text.slice(Math.max(0, m.index! - 20), m.index!);
    if (/(?:bal|balance|avl|available|limit|lmt)[\s.:]*$/i.test(before)) continue;
    if (/(?:received|credited|refund|cashback)[^\d]{0,12}$/i.test(before)) continue;
    const v = Number(m[1].replace(/,/g, ''));
    const d = Math.abs(m.index! - debitAt);
    if (v > 0 && (!best || d < best.d)) best = { v, d };
  }
  return best?.v;
}

function payeeName(text: string): string | undefined {
  const pats = [
    /trf to\s+([A-Za-z][A-Za-z .]{1,40}?)\s+(?:Ref|on\b|UPI|via\b)/i,
    /paid\s+(?:rs\.?|inr|₹)\s*[\d,.]+\s+to\s+([A-Z][A-Z .]{2,40}?)\s+(?:from|on|via|ref)\b/i,
    /UPI\/(?:P2A|P2M)\/\d{12}\/([A-Za-z][A-Za-z .]{1,30}?)(?:\/|\s|$)/i,
    /(?:credited to|paid to|sent to|to)\s+([A-Z][A-Z .]{2,40}?)\s+(?:on|Ref|UPI|via|\()/,
  ];
  for (const re of pats) {
    const m = re.exec(text);
    if (m && !/@/.test(m[1]) && !/^(?:a\/c|vpa|your|ac)\b/i.test(m[1])) return m[1].trim().replace(/\s+/g, ' ');
  }
  return undefined;
}

export interface SmsFields extends Fields {
  payeeName?: string;
}

export function parseSms(text: string, now: Date = new Date()): SmsFields {
  const out: SmsFields = {};
  const amount = smsAmount(text);
  if (amount) out.amount = amount;

  let bankId: string | undefined;
  for (const [re, id] of SENDER_BANKS) {
    if (re.test(text)) {
      bankId = id;
      break;
    }
  }
  bankId ??= findBank(text)?.id;
  if (bankId) out.bank = bankId;

  const acct = findAccountLast4(text);
  if (acct) out.accountLast4 = acct.value;

  const utr = findUtr(text);
  if (utr) out.utr = utr.value;

  const upi = findUpi(text);
  if (upi) out.fraudsterUpi = upi.value;

  const when = parseDateTime(text, now);
  if (when) out.time = { ...when, source: 'sms' };

  const payee = payeeName(text);
  if (payee) out.payeeName = payee;
  return out;
}
