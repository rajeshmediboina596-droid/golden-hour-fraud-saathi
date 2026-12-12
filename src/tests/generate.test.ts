import { describe, expect, it } from 'vitest';
import { extract } from '../lib/extract';
import { formatINR } from '../lib/extract/amount';
import { maskSensitive, MASK } from '../lib/extract/mask';
import { generateBankLetter } from '../lib/generate/bankLetter';
import { generateComplaint } from '../lib/generate/complaint';
import { groupDigits } from '../lib/generate/format';
import { generateCallScript } from '../lib/generate/script';
import { LANGS, type Fields } from '../lib/types';
import { localizeTime, missingKeys, t } from '../lib/i18n';
import { NOW } from './fixtures';

const FULL: Fields = {
  amount: 24999,
  bank: 'SBI',
  time: { label: 'Just now (around 2:30 PM)', iso: NOW.toISOString() },
  fraudType: 'fake_bank_call',
  fraudTags: ['fake_bank_call', 'otp_shared'],
  fraudsterPhone: '9876543210',
  fraudsterUpi: 'fraud@ybl',
  utr: '633112345678',
  accountLast4: '4821',
  payeeName: 'RAKESH SHARMA',
};

describe('complaint generator', () => {
  it('contains every field and the official-channel note', () => {
    const c = generateComplaint(FULL, NOW);
    expect(c.text).toContain('₹24,999');
    expect(c.text).toContain('State Bank of India (A/c ending 4821)');
    expect(c.text).toContain('633112345678');
    expect(c.text).toContain('Suspect mobile number: +91 98765 43210');
    expect(c.text).toContain('Suspect UPI ID: fraud@ybl');
    expect(c.text).toContain('RAKESH SHARMA');
    expect(c.text).toContain('1930 / cybercrime.gov.in');
    expect(c.text).toContain('OTP was shared');
    expect(c.description).toContain('pretending to be an official of State Bank of India');
    expect(c.lines.every((l) => !l.missing)).toBe(true);
  });

  it('marks missing fields instead of inventing them', () => {
    const c = generateComplaint({ amount: 500, bank: 'HDFC', time: { label: 'Today, 10:30 AM' } }, NOW);
    const missing = c.lines.filter((l) => l.missing).map((l) => l.label);
    expect(missing).toEqual(['Type of fraud', 'Transaction ID (UTR / RRN)', 'Suspect mobile number / UPI ID']);
    expect(c.text).toContain('Not available');
    expect(c.description).toContain('I was cheated');
  });

  it('has a description for every fraud type', () => {
    for (const ft of ['otp_shared', 'upi_collect', 'fake_customer_care', 'qr_scam', 'investment_scam', 'remote_access', 'phishing_link', 'lottery_job', 'other'] as const) {
      const c = generateComplaint({ ...FULL, fraudType: ft, fraudTags: [ft] }, NOW);
      expect(c.description.length).toBeGreaterThan(80);
    }
  });
});

describe('1930 call script', () => {
  it('is generated in all four languages with grouped numbers', () => {
    for (const lang of LANGS) {
      const lines = generateCallScript(FULL, lang);
      expect(lines.length).toBe(8);
      const all = lines.join(' ');
      expect(all).toContain('6331 1234 5678');
      expect(all).toContain('₹24,999');
      expect(all).toContain('+91 98765 43210');
    }
    expect(generateCallScript(FULL, 'hi')[0]).toContain('नमस्ते');
    expect(generateCallScript(FULL, 'te')[0]).toContain('నమస్కారం');
    expect(generateCallScript(FULL, 'kn')[0]).toContain('ನಮಸ್ಕಾರ');
    expect(generateCallScript(FULL, 'hi').join(' ')).toContain('अभी-अभी');
  });
  it('skips lines for missing details', () => {
    expect(generateCallScript({ amount: 100 }, 'en')).toHaveLength(3);
  });
});

describe('bank letter', () => {
  it('includes block requests, the ack number and no secrets', () => {
    const l = generateBankLetter(FULL, { ack: '31211230012345', now: NOW });
    expect(l).toContain('State Bank of India');
    expect(l).toContain('block my debit card, UPI and net banking');
    expect(l).toContain('31211230012345');
    expect(l).toContain('ending 4821');
    const blank = generateBankLetter({}, { now: NOW });
    expect(blank).toContain('[to be added after the 1930 call]');
    expect(blank).toContain('[Bank name]');
  });
});

describe('sensitive numbers never reach any output', () => {
  const inputs = [
    'OTP 482913 bataya, SBI se 24,999 kat gaye abhi',
    'mera otp hai 1 2 3 4 5 6, HDFC se 5000 rupaye',
    'card number 4111 1111 1111 1111 aur cvv 123 bataya, ICICI se Rs 10000 gaye kal raat',
    'PIN 4321 dala aur 3000 rupaye chale gaye Axis se aaj subah 9 baje',
    '4111111111111111 card tha, password Abc 998877 bola, Rs 2000 SBI se abhi gaye',
    '556677 is my OTP, PNB, 7000 rupaye, 10 minute pehle',
  ];
  const secrets = ['482913', '123456', '4111', '1 2 3 4 5 6', 'cvv 123', '4321', '998877', '556677'];
  it('masks and excludes them from complaint, script and letter', () => {
    for (const text of inputs) {
      const r = extract(text, { now: NOW });
      expect(r.maskedCount, text).toBeGreaterThan(0);
      const outputs = [
        r.safeText,
        generateComplaint(r.fields, NOW).text,
        ...LANGS.flatMap((l) => generateCallScript(r.fields, l)),
        generateBankLetter(r.fields, { now: NOW }),
        JSON.stringify(r.fields),
      ].join('\n');
      for (const s of secrets) expect(outputs, `${text} -> ${s}`).not.toContain(s);
    }
  });
  it('keeps the useful numbers (amount, UTR, phone)', () => {
    const r = maskSensitive('UTR 633112345678, phone 9876543210, Rs 150000, OTP 112233');
    expect(r.text).toContain('633112345678');
    expect(r.text).toContain('9876543210');
    expect(r.text).toContain('150000');
    expect(r.text).toContain(MASK);
    expect(r.count).toBe(1);
  });
  it('treats a bare 6-digit number as OTP-like unless it is clearly money', () => {
    expect(maskSensitive('code 845120').count).toBe(1);
    expect(maskSensitive('845120').count).toBe(1);
    expect(maskSensitive('150000 kat gaye').count).toBe(0);
    expect(maskSensitive('₹150000').count).toBe(0);
  });
});

describe('format helpers and i18n', () => {
  it('formats INR in Indian grouping', () => {
    expect(formatINR(24999)).toBe('₹24,999');
    expect(formatINR(150000)).toBe('₹1,50,000');
    expect(formatINR(12345678.5)).toBe('₹1,23,45,678.50');
    expect(formatINR(500)).toBe('₹500');
  });
  it('groups digits', () => {
    expect(groupDigits('633112345678')).toBe('6331 1234 5678');
  });
  it('has every UI string translated in hi, te and kn', () => {
    expect(missingKeys('hi')).toEqual([]);
    expect(missingKeys('te')).toEqual([]);
    expect(missingKeys('kn')).toEqual([]);
    expect(missingKeys('en')).toEqual([]);
    expect(t('hi', 'a.gotUtr', { utr: '123' })).toContain('123');
  });
  it('localises time labels', () => {
    expect(localizeTime('Just now (around 2:30 PM)', 'hi')).toBe('अभी-अभी (लगभग 2:30 PM)');
    expect(localizeTime('Yesterday night', 'te')).toBe('నిన్న రాత్రి');
    expect(localizeTime('About 10 minutes ago (around 2:20 PM)', 'kn')).toBe('ಸುಮಾರು 10 ನಿಮಿಷಗಳ ಹಿಂದೆ (ಸುಮಾರು 2:20 PM)');
    expect(localizeTime('Today, 10:30 AM', 'en')).toBe('Today, 10:30 AM');
  });
});
