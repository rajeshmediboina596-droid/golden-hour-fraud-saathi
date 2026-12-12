import { describe, expect, it } from 'vitest';
import { parseEdit } from '../components/ComplaintCard';
import { aiToFields } from '../lib/ai';
import { extract } from '../lib/extract';
import { initialState, isSkipIntent, reducer, type FlowEvent, type FlowState } from '../lib/flow';
import { generateBankLetter } from '../lib/generate/bankLetter';
import { generateComplaint } from '../lib/generate/complaint';
import { generateCallScript } from '../lib/generate/script';
import { SAMPLES } from '../lib/samples';
import type { AskField } from '../lib/types';
import { NOW } from './fixtures';

/** Cases found by the logic audit; each one was a real wrong output before the fix. */

const ex = (text: string, expect?: AskField) => extract(text, { now: NOW, expect });
const run = (events: FlowEvent[], from: FlowState = initialState) => events.reduce(reducer, from);
const say = (text: string): FlowEvent => ({ type: 'USER_INPUT', text, now: NOW });

describe('masking: OTP / PIN / card never become data', () => {
  it.each([
    ['Abhi SBI ke naam se call aaya, OTP diya, 482913, phir paise gaye'],
    ['OTP 482913.'],
    ['My OTP is 482913.'],
    ['cvv 123, phir 5000 gaye'],
    ['SBI se call aaya. OTP 482913. 5000 gaye'],
  ])('masks a secret followed by punctuation: %s', (text) => {
    const r = ex(text);
    expect(r.maskedCount).toBeGreaterThan(0);
    expect(r.safeText).not.toMatch(/482913|cvv 123/);
    expect(r.fields.amount).not.toBe(482913);
  });

  it('keeps the real amount next to a masked OTP', () => {
    expect(ex('otp 482913, 24999 kat gaye').fields.amount).toBe(24999);
    expect(ex('SBI se call aaya. OTP 482913. 5000 gaye').fields.amount).toBe(5000);
    expect(ex('PIN 1234.').fields.amount).toBeUndefined();
  });

  it('masks every digit of a spaced-out OTP', () => {
    const r = ex('OTP was 4 8 2 9 1 3.');
    expect(r.safeText).not.toMatch(/\d/);
  });

  it.each(['OTP four eight two nine one three bataya', 'otp ek do teen chaar paanch chhe bataya', 'PIN one two three four'])('masks an OTP spoken as words: %s', (text) => {
    const r = ex(text);
    expect(r.maskedCount).toBe(1);
    expect(r.safeText).not.toMatch(/four eight|ek do teen|one two three/i);
  });

  it.each([
    ['maine 150000 bheja', 150000],
    ['150000 transfer kiye', 150000],
    ['I lost 150000', 150000],
    ['100000 ka fraud hua', 100000],
    ['fraudster ne 125000 le liye', 125000],
    ['OTP bataya 150000 kat gaye', 150000],
    ['Rs 5000 PIN dalke bheja', 5000],
  ])('a six-digit amount is not mistaken for an OTP: %s', (text, amount) => {
    expect(ex(text).fields.amount).toBe(amount);
  });

  it('a labelled 13-digit transaction ID is kept, a real card number is not', () => {
    expect(ex('Txn ID 1234567890123').fields.utr).toBe('1234567890123');
    expect(ex('card 4111111111111111 se 5000 gaye').maskedCount).toBe(1);
  });
});

describe('amounts', () => {
  it('a number answering another question does not replace the amount', () => {
    let s = run([say(SAMPLES.hi.story)]);
    expect(s.fields.amount).toBe(24999);
    expect(s.asking).toBe('fraudsterId');
    s = reducer(s, say('98765'));
    expect(s.fields.amount).toBe(24999);
    for (const answer of ['4123 4567', 'UTR ka last 4 digit 5678 hai', 'UPI ref 123']) {
      expect(ex(answer, 'utr').fields.amount).toBeUndefined();
    }
    expect(ex('5000', 'bank').fields.amount).toBeUndefined();
    // but money words, debit verbs and corrections still count
    expect(ex('SBI, 5000 rupaye kate', 'bank').fields.amount).toBe(5000);
    expect(ex('no, it was 25,000', 'fraudsterId').fields.amount).toBe(25000);
  });

  it.each([
    ['10000 do', 10000],
    ['Rs 500 teen baar kata', 500],
    ['2000 char baar kate', 2000],
    ['paanch hazaar do baar kat gaye', 5000],
    ['twenty five thousand rupees gone', 25000],
  ])('a count word is not added to the number: %s', (text, amount) => {
    expect(ex(text).fields.amount).toBe(amount);
  });

  it('a denied amount is not used; an SMS takes the debited amount, not a received one', () => {
    expect(ex('10 hazaar nahi, abhi hua', 'time').fields.amount).toBeUndefined();
    expect(ex('10 hazaar nahi, 25 hazaar kat gaye').fields.amount).toBe(25000);
    expect(ex('Received Rs 5000 refund request, then Rs.24999 debited from a/c XX1234 UPI Ref 412345678901').fields.amount).toBe(24999);
  });

  it('card / account digits and names with numbers are not amounts', () => {
    expect(ex('card ka last 4 digit 1111').fields.amount).toBeUndefined();
    expect(ex('kotak811 account se paise gaye').fields.amount).toBeUndefined();
    expect(ex('kotak811 account se 5000 gaye').fields.amount).toBe(5000);
  });

  it('the balance or credit limit never wins over the debited amount', () => {
    expect(ex('5000 kat gaye, balance 45000 rupaye bacha').fields.amount).toBe(5000);
    expect(ex('Rs.5,000.00 spent on your HDFC Bank Credit Card ending 1234 at AMAZON. Avl Lmt: Rs 50,000').fields.amount).toBe(5000);
  });
});

describe('time', () => {
  it.each(['kal raat 10 hazaar kat gaye', 'aaj 5 hazaar kat gaye', 'subah 2 lakh gaye'])('"N hazaar/lakh" is money, not a clock time: %s', (text) => {
    const r = ex(text);
    expect(r.fields.amount).toBeGreaterThanOrEqual(5000);
    expect(r.fields.time?.label ?? '').not.toMatch(/\d:\d\d/);
  });

  it('reads "last night", "N din pehle" and past-only dates', () => {
    expect(ex('last night').fields.time?.label).toBe('Yesterday night');
    expect(ex('2 din pehle', 'time').fields.time?.label).toBe('25 Nov 2026');
    expect(ex('29/11').fields.time?.label).toBe('29 Nov 2025');
    expect(ex('28/11').fields.time?.label).toBe('28 Nov 2025'); // tomorrow (NOW is 27 Nov) is also in the past year
    expect(ex('31/12').fields.time?.label).toBe('31 Dec 2025');
    expect(ex('27/11').fields.time?.label).toBe('Today');
  });
});

describe('skip phrases', () => {
  it.each([
    'मुझे नहीं पता', 'naku teliyadu', 'nanage gottilla', 'pata nahi hai', "I don't have the UTR", "don't remember", 'yaad nahi',
    'నాకు తెలియదు', 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ', 'skip it', 'mere paas SMS nahi hai',
  ])('recognises "%s"', (text) => {
    expect(isSkipIntent(text)).toBe(true);
  });
  it.each(['no, it was 25,000', 'nahi, HDFC tha 5000', 'galat, 30,000 the'])('a correction is not a skip: %s', (text) => {
    expect(isSkipIntent(text)).toBe(false);
  });
});

describe('SMS', () => {
  it('a credit (money received) SMS fills nothing and the assistant says why', () => {
    const credit = 'Credit Alert! Rs.5000.00 credited to HDFC Bank A/c XX1234 on 27-11-26 from VPA fraud@ybl (UPI 412345678901)';
    const r = ex(credit, 'utr');
    expect(r.isCredit).toBe(true);
    expect(r.fields).toEqual({});
    let s = run([say(SAMPLES.hi.story), say('9876543210')]);
    expect(s.asking).toBe('utr');
    s = reducer(s, say(credit));
    expect(s.fields.utr).toBeUndefined();
    expect(s.fields.amount).toBe(24999);
    expect([...s.messages].reverse().find((m) => m.role === 'assistant')?.key).toBe('a.creditSms');
  });

  it('a Federal-style "UPI-<ref>-name@ybl" gives the bare UPI ID', () => {
    expect(ex('Rs 2000 debited from A/c XX1111. Info: UPI-412345678901-fraud@ybl').fields.fraudsterUpi).toBe('fraud@ybl');
  });
});

describe('bank', () => {
  it("prefers the victim's own bank over the one the fraudster pretended to be", () => {
    expect(ex('ICICI ke naam se call aaya, mera account SBI me hai').fields.bank).toBe('SBI');
    expect(ex(SAMPLES.hi.story).fields.bank).toBe('SBI');
  });
  it('a denied bank and the bank the money went to are not the victim bank', () => {
    expect(ex('SBI nahi, HDFC hai', 'bank').fields.bank).toBe('HDFC');
    expect(ex('SBI nahi', 'bank').fields.bank).toBeUndefined();
    expect(ex('SBI ke naam se call aaya, paise HDFC account me gaye').fields.bank).toBe('SBI');
    expect(ex('fraudster ka account ICICI me hai, mera SBI').fields.bank).toBe('SBI');
  });
});

describe('AI fields', () => {
  it('rejects placeholders and secrets, parses amount phrases, keeps paise', () => {
    expect(aiToFields({ timeLabel: 'Not mentioned', bank: 'unknown' })).toEqual({});
    expect(aiToFields({ timeLabel: 'null', bank: 'null' })).toEqual({});
    expect(aiToFields({ timeLabel: 'otp 482913 diya' })).toEqual({});
    expect(aiToFields({ amount: '1.5 lakh' }).amount).toBe(150000);
    expect(aiToFields({ amount: 'Rs. 25000' }).amount).toBe(25000);
    expect(aiToFields({ amount: 24999.6 }).amount).toBe(24999.6);
    expect(aiToFields({ utr: '4111111111111111' }).utr).toBeUndefined();
    expect(aiToFields({ utr: '633112345678' }).utr).toBe('633112345678');
    expect(aiToFields({ timeLabel: 'kal raat 9 baje' }).time?.label).toMatch(/^Yesterday, 9:00 PM$/);
  });
});

describe('generated text reads naturally', () => {
  const base = { amount: 5000, fraudType: 'fake_bank_call' as const };
  it('no "my my bank", no "On Just now", acronyms kept', () => {
    const c = generateComplaint({ ...base, time: { label: 'Just now (around 2:30 PM)' } }, NOW);
    expect(c.text).not.toMatch(/my my/);
    expect(c.text).toContain('debited from my bank account');
    const letter = generateBankLetter({ ...base, bank: 'SBI', time: { label: 'Just now (around 2:30 PM)' } }, { now: NOW });
    // a letter handed in later must not say "a few minutes ago": the date is written out
    expect(letter).toContain('On 27-11-2026 at around 2:30 PM, ₹5,000 was debited');
    expect(letter).not.toMatch(/On Just now|kyc/);
    expect(letter).toContain('KYC');
  });
  it('the English call script says when it happened in plain words', () => {
    const lines = generateCallScript({ ...base, time: { label: 'Yesterday night' } }, 'en');
    expect(lines).toContain('It happened last night.');
    expect(generateCallScript({ ...base, time: { label: 'Just now (around 3:00 PM)' } }, 'en')).toContain('It happened a few minutes ago (around 3:00 PM).');
    expect(generateCallScript({ ...base, time: { label: 'Today, 2:00 PM' } }, 'en')).toContain('It happened today at 2:00 PM.');
    expect(generateCallScript({ ...base, time: { label: '25 Nov 2026' } }, 'en')).toContain('It happened on 25 Nov 2026.');
  });
  it('complaint lines are scrubbed too', () => {
    const c = generateComplaint({ ...base, time: { label: 'otp 482913 diya' } }, NOW);
    expect(JSON.stringify(c.lines)).not.toContain('482913');
  });
});

describe('result-screen edits', () => {
  it('explains why a value was refused and never clears a required field', () => {
    expect(parseEdit('amount', '')).toEqual({ error: 'edit.required' });
    expect(parseEdit('bank', '  ')).toEqual({ error: 'edit.required' });
    expect(parseEdit('utr', '')).toEqual({ patch: { utr: null } });
    expect(parseEdit('amount', 'abc')).toEqual({ error: 'edit.invalid' });
    expect(parseEdit('utr', '482913')).toEqual({ error: 'edit.secret' });
    expect(parseEdit('fraudsterPhone', '12')).toEqual({ error: 'edit.invalid' });
    expect(parseEdit('time', 'OTP 482913')).toEqual({ error: 'edit.secret' });
    expect(parseEdit('amount', '30 thousand')).toEqual({ patch: { amount: 30000 } });
    expect(parseEdit('utr', '6331 1234 5678')).toEqual({ patch: { utr: '633112345678' } });
  });
});

describe('speed', () => {
  it('a huge paste is handled quickly', () => {
    const t0 = performance.now();
    extract('1 '.repeat(3000), { now: NOW });
    extract('nine '.repeat(2000), { now: NOW });
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});

describe('line breaks in typed or pasted text', () => {
  it('extract() does not throw on input that is (or contains) only line breaks', () => {
    expect(() => extract('\n\n')).not.toThrow();
    expect(() => extract('24999 kat gaye\n\n\nSBI')).not.toThrow();
    expect(extract('24999 kat gaye\n\n\nSBI').fields.amount).toBe(24999);
    expect(() => extract('a\u2028b')).not.toThrow();
  });
});

describe('dates in Indian-language text', () => {
  it('turn English month names into numbers', async () => {
    const { localizeTime, numericDates } = await import('../lib/i18n');
    expect(numericDates('27 Nov 2026, 2:05 PM')).toBe('27/11/2026, 2:05 PM');
    expect(numericDates('5 Dec')).toBe('05/12');
    expect(localizeTime('27 Nov 2026, 2:05 PM', 'hi')).not.toMatch(/Nov/);
    expect(localizeTime('27 Nov 2026, 2:05 PM', 'en')).toBe('27 Nov 2026, 2:05 PM');
  });
});
