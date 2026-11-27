import type { AskField, ExtractResult, Fields } from '../types';
import { findAmount } from './amount';
import { findBank } from './bank';
import { findFraudType, fraudTypeFromAnswer } from './fraudType';
import { maskSensitive, MASK } from './mask';
import { normalize } from './normalize';
import { findPhone } from './phone';
import { findAccountLast4, looksLikeSms, parseSms } from './sms';
import { findTime } from './time';
import { findUpi } from './upi';
import { findUtr } from './utr';

export interface ExtractOptions {
  now?: Date;
  /** The field the assistant just asked about. Makes that field's parser more lenient. */
  expect?: AskField;
}

function blank(text: string, raw: string | undefined): string {
  if (!raw) return text;
  return text.replace(raw, ' '.repeat(raw.length));
}

/**
 * The deterministic extraction pipeline:
 * normalise -> mask secrets -> (debit SMS?) -> UPI, UTR, phone, account, time, bank, fraud type -> amount.
 * Each found piece is blanked out of the working text so its digits can't be reused as another field.
 */
export function extract(input: string, opts: ExtractOptions = {}): ExtractResult {
  const now = opts.now ?? new Date();
  const expect = opts.expect;
  const normalized = normalize(input);
  const { text: safeText, count: maskedCount } = maskSensitive(normalized);
  const isSms = looksLikeSms(safeText);
  const fields: Fields = {};

  let work = safeText.split(MASK).join(' ');

  const upi = findUpi(work);
  if (upi) {
    fields.fraudsterUpi = upi.value;
    work = blank(work, upi.raw);
  }

  const utr = findUtr(work, expect === 'utr');
  if (utr) {
    fields.utr = utr.value;
    work = blank(work, utr.raw);
  }

  if (!isSms) {
    const phone = findPhone(work, expect === 'fraudsterId');
    if (phone) {
      fields.fraudsterPhone = phone.value;
      work = blank(work, phone.raw);
    }
  }
  // Toll-free / helpline numbers in the text should not become amounts either.
  work = work.replace(/(?<!\d)1[89]00[\s-]?\d{3}[\s-]?\d{3,4}(?!\d)/g, ' ');

  const acct = findAccountLast4(work);
  if (acct) {
    fields.accountLast4 = acct.value;
    work = blank(work, acct.raw);
  }

  const time = findTime(work, now, expect === 'time');
  if (time) {
    fields.time = time.info;
    for (const r of time.raws) work = blank(work, r);
  }

  const bank = findBank(work, expect === 'bank');
  if (bank) fields.bank = bank.id;

  const fraud = expect === 'fraudType' || isSms ? undefined : findFraudType(safeText, Boolean(bank));
  if (fraud) {
    fields.fraudType = fraud.primary;
    fields.fraudTags = fraud.tags;
  } else if (expect === 'fraudType' && !isSms) {
    const t = fraudTypeFromAnswer(safeText);
    if (t) {
      fields.fraudType = t;
      fields.fraudTags = [t];
    }
  }

  const amount = findAmount(work, { expected: expect === 'amount' });
  if (amount) fields.amount = amount;

  if (isSms) {
    const sms = parseSms(safeText, now);
    // SMS values are more reliable than the free-text guesses above
    Object.assign(fields, Object.fromEntries(Object.entries(sms).filter(([, v]) => v !== undefined)));
  }

  return { fields, safeText, maskedCount, isSms };
}

/** Merge newly heard fields over existing ones (later statements correct earlier ones). */
export function mergeFields(prev: Fields, next: Fields): Fields {
  const out: Fields = { ...prev };
  for (const [k, v] of Object.entries(next) as Array<[keyof Fields, Fields[keyof Fields]]>) {
    if (v === undefined) continue;
    if (k === 'time' && next.time?.source === 'sms' && !next.time.iso && prev.time?.iso) {
      continue; // keep "Just now (around 2:30 PM)" over a date-only SMS stamp
    }
    if (k === 'fraudTags') {
      out.fraudTags = Array.from(new Set([...(prev.fraudTags ?? []), ...(v as string[])])) as Fields['fraudTags'];
    } else {
      (out as Record<string, unknown>)[k] = v;
    }
  }
  return out;
}

export { maskSensitive, MASK } from './mask';
export { formatINR } from './amount';
export { bankName, bankShort, BANKS, CHIP_BANKS } from './bank';
export { formatPhone } from './phone';
export { looksLikeSms, parseSms } from './sms';
export { isPlausibleUtr } from './utr';
export { isValidUpi } from './upi';
