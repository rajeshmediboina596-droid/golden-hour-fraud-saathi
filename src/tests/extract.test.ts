import { describe, expect, it } from 'vitest';
import { extract, mergeFields } from '../lib/extract';
import type { ExtractResult } from '../lib/types';
import { NOW, SMS, UTTERANCES, type Expect } from './fixtures';

function project(r: ExtractResult, withSms: boolean): Expect {
  const f = r.fields;
  const out: Expect = {
    amount: f.amount,
    bank: f.bank,
    fraudsterPhone: f.fraudsterPhone,
    fraudsterUpi: f.fraudsterUpi,
    utr: f.utr,
    time: f.time?.label,
  };
  if (withSms) {
    out.accountLast4 = f.accountLast4;
    out.payeeName = f.payeeName;
  } else {
    out.fraudType = f.fraudType;
  }
  return out;
}

function expected(e: Expect, withSms: boolean): Expect {
  const out: Expect = {
    amount: e.amount,
    bank: e.bank,
    fraudsterPhone: e.fraudsterPhone,
    fraudsterUpi: e.fraudsterUpi,
    utr: e.utr,
    time: e.time,
  };
  if (withSms) {
    out.accountLast4 = e.accountLast4;
    out.payeeName = e.payeeName;
  } else {
    out.fraudType = e.fraudType;
  }
  return out;
}

describe('fixtures are big enough', () => {
  it('has 40+ utterances and 10+ SMS formats', () => {
    expect(UTTERANCES.length).toBeGreaterThanOrEqual(40);
    expect(SMS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('utterance extraction (exact fields)', () => {
  for (const u of UTTERANCES) {
    it(`[${u.lang}] ${u.text}`, () => {
      const r = extract(u.text, { now: NOW });
      expect(project(r, false)).toEqual(expected(u.expect, false));
      if (u.expect.masked !== undefined) expect(r.maskedCount).toBe(u.expect.masked);
      expect(r.isSms).toBe(false);
    });
  }
});

describe('debit SMS extraction (exact fields)', () => {
  for (const s of SMS) {
    it(`[${s.bank}] SMS`, () => {
      const r = extract(s.text, { now: NOW });
      expect(r.isSms).toBe(true);
      expect(project(r, true)).toEqual(expected(s.expect, true));
      expect(r.fields.fraudsterPhone).toBeUndefined();
    });
  }
});

describe('expected-field answers', () => {
  it('accepts a small bare amount when asked how much', () => {
    expect(extract('500', { now: NOW, expect: 'amount' }).fields.amount).toBe(500);
    expect(extract('500', { now: NOW }).fields.amount).toBe(500);
    expect(extract('50', { now: NOW }).fields.amount).toBeUndefined();
    expect(extract('50', { now: NOW, expect: 'amount' }).fields.amount).toBe(50);
  });
  it('accepts a bare hour when asked when', () => {
    expect(extract('2 baje', { now: NOW, expect: 'time' }).fields.time?.label).toBe('Today, 2:00 PM');
    expect(extract('10:30', { now: NOW, expect: 'time' }).fields.time?.label).toBe('Today, 10:30 AM');
    expect(extract('11 pm', { now: NOW, expect: 'time' }).fields.time?.label).toBe('Yesterday, 11:00 PM');
  });
  it('accepts an unlisted bank name when asked which bank', () => {
    expect(extract('Federal Bank', { now: NOW, expect: 'bank' }).fields.bank).toBe('FEDERAL');
    expect(extract('Central Bank of India', { now: NOW }).fields.bank).toBe('CBI');
    expect(extract('my bank is Saraswat Bank', { now: NOW, expect: 'bank' }).fields.bank).toBe('Saraswat Bank');
    expect(extract('South Indian Bank', { now: NOW, expect: 'bank' }).fields.bank).toBe('SIB');
    expect(extract('mera bank', { now: NOW, expect: 'bank' }).fields.bank).toBeUndefined();
  });
  it('accepts loose UTR and phone answers', () => {
    expect(extract('ABCD12345678', { now: NOW, expect: 'utr' }).fields.utr).toBe('ABCD12345678');
    const phoneAnswer = extract('wo number 98765 43210 tha', { now: NOW, expect: 'utr' }).fields;
    expect(phoneAnswer.utr).toBeUndefined();
    expect(phoneAnswer.fraudsterPhone).toBe('9876543210');
    expect(extract('044 2345 6789', { now: NOW, expect: 'fraudsterId' }).fields.fraudsterPhone).toBe('04423456789');
  });
  it('maps chip answers for fraud type', () => {
    expect(extract('OTP shared', { now: NOW, expect: 'fraudType' }).fields.fraudType).toBe('otp_shared');
    expect(extract('something else', { now: NOW, expect: 'fraudType' }).fields.fraudType).toBe('other');
  });
});

describe('never confuses numbers', () => {
  it('does not take a phone or UTR as the amount', () => {
    const r = extract('9876543210 se call aaya, UTR 633112345678, 5000 rupaye gaye', { now: NOW });
    expect(r.fields.amount).toBe(5000);
    expect(r.fields.fraudsterPhone).toBe('9876543210');
    expect(r.fields.utr).toBe('633112345678');
  });
  it('does not take an OTP as amount or UTR', () => {
    const r = extract('OTP 556677 bata diya', { now: NOW });
    expect(r.fields.amount).toBeUndefined();
    expect(r.fields.utr).toBeUndefined();
    expect(r.safeText).not.toContain('556677');
  });
  it('treats "ek call" as not an amount', () => {
    expect(extract('ek call aaya tha', { now: NOW }).fields.amount).toBeUndefined();
  });
  it('does not read an email as UPI', () => {
    expect(extract('mail kiya ramesh@gmail.com pe', { now: NOW }).fields.fraudsterUpi).toBeUndefined();
  });
  it('does not take a toll-free number as an amount', () => {
    expect(extract('1800 111 109 pe call karo', { now: NOW }).fields.amount).toBeUndefined();
  });
});

describe('mergeFields', () => {
  it('lets later statements correct earlier ones and unions tags', () => {
    const a = extract('SBI se call aaya, 24,999 kat gaye', { now: NOW }).fields;
    const b = extract('no, it was 25,000', { now: NOW }).fields;
    const m = mergeFields(a, b);
    expect(m.amount).toBe(25000);
    expect(m.bank).toBe('SBI');
    const precise = { time: { label: 'Just now (around 2:30 PM)', iso: NOW.toISOString() } };
    expect(mergeFields(precise, { time: { label: '27 Nov 2026', source: 'sms' } }).time?.label).toBe('Just now (around 2:30 PM)');
    expect(mergeFields(precise, { time: { label: 'Yesterday night' } }).time?.label).toBe('Yesterday night');
    expect(mergeFields({}, { time: { label: '27 Nov 2026', source: 'sms' } }).time?.label).toBe('27 Nov 2026');
    const c = mergeFields({ fraudTags: ['otp_shared'] }, { fraudTags: ['fake_bank_call'] });
    expect(c.fraudTags).toEqual(['otp_shared', 'fake_bank_call']);
  });
});
