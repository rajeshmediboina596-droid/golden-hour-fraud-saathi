import { describe, expect, it } from 'vitest';
import { extract } from '../lib/extract';
import { findPhone, formatPhone, isLandline } from '../lib/extract/phone';
import { amountMeansLoss, hackedAccountAnswer, initialAssist, isVagueHack, respond } from '../lib/assist';
import { generateComplaint } from '../lib/generate/complaint';

const lastReply = (st: ReturnType<typeof respond>) => st.messages[st.messages.length - 1].reply!;
const say = (texts: string[], lang: 'en' | 'hi' | 'te' | 'kn' = 'en') => {
  let st = initialAssist();
  const replies = texts.map((t) => lastReply((st = respond(st, t, lang))));
  return { st, replies };
};

describe('landline numbers are not read as mobiles', () => {
  it.each([
    ['he called from 080 4567 8901', '08045678901'],
    ['landline 080-45678901 called me', '08045678901'],
    ['number 011 2345 6789 se call aaya', '01123456789'],
    ['call came from 079 2345 6789', '07923456789'],
    ['022-2345 6789 se phone aaya', '02223456789'],
    ['040 2345 6789 called me', '04023456789'],
  ])('%s -> %s', (text, want) => {
    expect(extract(text).fields.fraudsterPhone).toBe(want);
    expect(isLandline(want)).toBe(true);
  });

  it('formats a landline as STD + 4 + 4, never as +91', () => {
    expect(formatPhone('08045678901')).toBe('080 4567 8901');
    expect(formatPhone('08045678901')).not.toContain('+91');
  });

  it('mobiles are unchanged, with or without a 0 or +91 prefix', () => {
    expect(extract('called from 98765 43210').fields.fraudsterPhone).toBe('9876543210');
    expect(extract('09876543210 se call aaya').fields.fraudsterPhone).toBe('9876543210');
    expect(extract('+91 98765 43210 called').fields.fraudsterPhone).toBe('9876543210');
    expect(findPhone('call from 7012345678')?.value).toBe('7012345678');
  });

  it('a mobile in the same message wins over a landline', () => {
    expect(extract('office 080 4567 8901 but he called from 98765 43210').fields.fraudsterPhone).toBe('9876543210');
  });

  it('the complaint labels it a landline and keeps the digits', () => {
    const f = extract('Rs 5000 gaye SBI se, he called from 080 4567 8901', { now: new Date('2026-12-12T10:00:00+05:30') }).fields;
    const c = generateComplaint(f, new Date('2026-12-12T10:05:00+05:30'));
    const line = c.lines.find((l) => l.label.startsWith('Suspect phone number'));
    expect(line?.label).toBe('Suspect phone number (landline)');
    expect(line?.value).toBe('080 4567 8901');
    expect(c.text).not.toMatch(/\+91 80456/);
  });
});

describe('a sextortion demand is not a loss', () => {
  it.each([
    'he recorded my video call and says send 50000 or he will leak it',
    'sextortion: they want 20,000 rupees or the video goes viral',
    'वीडियो वायरल करने की धमकी, 50000 मांग रहा है',
  ])('no complaint offer for: %s', (text) => {
    const { replies } = say([text], text.includes('वीडियो') ? 'hi' : 'en');
    expect(replies[0].playbooks).toContain('sextortion');
    expect(replies[0].offerComplaint).toBe(false);
  });

  it('still protects first: do-not-pay and evidence steps are given', () => {
    const r = say(['sextortion: they want 20,000 rupees or the video goes viral']).replies[0];
    expect(r.text.toLowerCase()).toMatch(/do not pay|don't pay|never pay/);
  });

  it('offers the complaint when the person says they already paid', () => {
    const { replies } = say(['I paid 20000 to the blackmailer, he still threatens to leak my video']);
    expect(replies[0].offerComplaint).toBe(true);
  });

  it('a demand amount carried from an earlier turn does not turn into a loss', () => {
    const { replies } = say(['he is blackmailing me with a nude video and wants 50000', 'he keeps messaging me, what should I do']);
    expect(replies[1].offerComplaint).toBe(false);
  });

  it('real money loss still offers the complaint', () => {
    expect(say(['SBI se 24,999 kat gaye, OTP bataya']).replies[0].offerComplaint).toBe(true);
    expect(amountMeansLoss(['upi_fraud'], '24,999 kat gaye', true)).toBe(true);
    expect(amountMeansLoss(['sextortion'], 'wants 50000', true)).toBe(false);
    expect(amountMeansLoss([], 'wants 50000', false)).toBe(false);
  });
});

describe('"someone hacked my account" asks which account', () => {
  it.each([
    ['someone hacked my account', 'en'],
    ['my account got hacked', 'en'],
    ['kisi ne mera account hack kar liya', 'hi'],
    ['ఎవరో నా అకౌంట్ హ్యాక్ చేశారు', 'te'],
  ] as const)('%s: no playbook is assumed, the question is asked, safe steps are given', (text, lang) => {
    const r = say([text], lang).replies[0];
    expect(r.playbooks).toEqual([]);
    expect(r.question).toBeTruthy();
    expect(r.question).toMatch(/WhatsApp/);
    expect(r.steps.length).toBeGreaterThan(0);
    expect(r.text).not.toMatch(/Instagram \/ Facebook account hacked/);
  });

  it('the answer picks the right playbook', () => {
    const ask = 'someone hacked my account';
    expect(say([ask, 'my bank account']).replies[1].playbooks).toEqual(['netbanking_hacked']);
    expect(say([ask, 'upi app']).replies[1].playbooks).toEqual(['netbanking_hacked']);
    expect(say([ask, 'email']).replies[1].playbooks).toEqual(['email_hacked']);
    expect(say([ask, 'whatsapp']).replies[1].playbooks).toEqual(['whatsapp_hacked']);
    expect(say([ask, 'instagram']).replies[1].playbooks).toEqual(['social_hacked']);
  });

  it('a named app is never asked about again', () => {
    for (const text of ['my instagram got hacked', 'facebook account hacked', 'whatsapp hacked', 'mera gmail hack ho gaya']) {
      const r = say([text]).replies[0];
      expect(r.playbooks.length).toBeGreaterThan(0);
      expect(r.question ?? '').not.toMatch(/Which app was it/);
    }
  });

  it('helpers', () => {
    expect(hackedAccountAnswer('my sbi bank account')).toBe('netbanking_hacked');
    expect(hackedAccountAnswer('gmail')).toBe('email_hacked');
    expect(hackedAccountAnswer('the neighbour')).toBeUndefined();
    expect(isVagueHack({ playbooks: [] }, 'x', [])).toBe(false);
  });
});
