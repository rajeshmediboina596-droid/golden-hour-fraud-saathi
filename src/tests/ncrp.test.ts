import { describe, expect, it } from 'vitest';
import { extract } from '../lib/extract';
import { bankEmailUrl, NCRP_SUBCATEGORY, portalDateTime, portalFields, portalText, subCategory } from '../lib/ncrp';

describe('portal fields (cybercrime.gov.in order and labels)', () => {
  const now = new Date('2026-12-12T18:20:00+05:30');
  const f = extract('Abhi SBI ke naam se call aaya, OTP 482913 bataya, khate se 24,999 kat gaye. UPI Ref 412345678901 to fraud@ybl', { now }).fields;
  const fields = portalFields(f, 'I received a call...');

  it('lists the portal fields in its order, with the values we have', () => {
    const labels = fields.map((x) => x.label);
    expect(labels[0]).toBe('Category of complaint');
    expect(labels.indexOf('Transaction ID / UTR Number')).toBeLessThan(labels.indexOf('Fraud amount (₹)'));
    expect(labels[labels.length - 1]).toBe('Incident details (description)');
    const get = (l: string) => fields.find((x) => x.label === l)!.value;
    expect(get('Category of complaint')).toBe('Online Financial Fraud');
    expect(get('Transaction ID / UTR Number')).toBe('412345678901');
    expect(get('Fraud amount (₹)')).toBe('24999');
    expect(get('Suspect UPI ID')).toBe('fraud@ybl');
    expect(get('Bank / Wallet / Merchant')).toBe('State Bank of India');
  });

  it('never carries the OTP', () => {
    expect(portalText(fields)).not.toContain('482913');
  });

  it('missing values stay empty and are marked in the text', () => {
    const p = portalFields({ amount: 500 }, 'x');
    expect(p.find((x) => x.label === 'Transaction ID / UTR Number')!.value).toBe('');
    expect(portalText(p)).toContain('Transaction ID / UTR Number: (not available)');
  });

  it('picks a portal sub-category from how the money moved', () => {
    expect(subCategory({ fraudType: 'upi_collect' })).toBe(NCRP_SUBCATEGORY.upi);
    expect(subCategory({ fraudType: 'fake_bank_call' })).toBe(NCRP_SUBCATEGORY.vishing);
    expect(subCategory({ fraudType: 'remote_access' })).toBe(NCRP_SUBCATEGORY.netbanking);
    expect(subCategory({ fraudType: 'remote_access', fraudsterUpi: 'a@ybl' })).toBe(NCRP_SUBCATEGORY.upi);
    expect(subCategory({ utr: '412345678901' })).toBe(NCRP_SUBCATEGORY.upi);
  });

  it('formats date and time in IST like the portal pickers', () => {
    expect(portalDateTime('2026-12-12T12:47:00Z')).toEqual({ date: '12/12/2026', time: '06:17 PM' });
    expect(portalDateTime('2026-12-12T18:45:00Z')).toEqual({ date: '13/12/2026', time: '12:15 AM' });
    expect(portalDateTime(undefined)).toEqual({ date: '', time: '' });
    expect(portalDateTime('garbage')).toEqual({ date: '', time: '' });
  });

  it('builds a mailto link with the letter, no recipient guessed', () => {
    const u = bankEmailUrl('Block request', 'Dear Sir,\nplease block');
    expect(u.startsWith('mailto:?subject=Block%20request&body=')).toBe(true);
    expect(decodeURIComponent(u.split('body=')[1])).toBe('Dear Sir,\nplease block');
  });
});
