/**
 * Off-script robustness: mentors and real victims do not follow the demo story.
 * A seeded generator stitches together hundreds of messy messages (mixed scripts, half
 * sentences, emoji, huge pastes, stray digits, OTPs, card numbers) and drives every
 * engine with them. Nothing may throw, every turn must get a usable reply, and no OTP
 * or card number may ever reach a reply, the complaint, the call script or the bank letter.
 */
import { describe, expect, it } from 'vitest';
import { initialAssist, respond, type AssistState } from '../lib/assist';
import { extract } from '../lib/extract';
import { initialState, reducer, type FlowState } from '../lib/flow';
import { generateBankLetter } from '../lib/generate/bankLetter';
import { generateComplaint } from '../lib/generate/complaint';
import { generateCallScript } from '../lib/generate/script';
import { LANGS, type Lang } from '../lib/types';

/** small deterministic PRNG (mulberry32) so a failure always reproduces */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OTP = '482913';
const CARD = '4111 1111 1111 1111';
const CARD_DIGITS = '4111111111111111';

const FRAGMENTS = [
  'abhi SBI se call aaya',
  'khate se 24,999 kat gaye',
  'OTP ' + OTP + ' bataya',
  'card number ' + CARD,
  'मेरे पैसे कट गए',
  'पच्चीस हज़ार',
  'నా డబ్బులు పోయాయి',
  'ఇప్పుడే',
  'ಹಣ ಹೋಗಿದೆ',
  'ಈಗ ತಾನೇ',
  'என் பணம் போச்சு',
  'എന്റെ പണം പോയി',
  'माझे पैसे गेले',
  'আমার টাকা চলে গেছে',
  'મારા પૈસા ગયા',
  'ਮੇਰੇ ਪੈਸੇ ਚਲੇ ਗਏ',
  'ମୋ ଟଙ୍କା ଗଲା',
  'UTR 412345678901',
  'fraud@ybl',
  '9876543210',
  '+91 98765 43210',
  'whatsapp hacked',
  'phone chori ho gaya',
  'police wale bol rahe digital arrest',
  'loan app wale gaali de rahe',
  'kya karu',
  'no',
  'skip',
  "I don't have it",
  'no, it was 25,000',
  'Rs. 1.5 lakh',
  'kal raat 10:30',
  '😭😭😭',
  '???',
  '!!!',
  '   ',
  '₹',
  '0000000000000000000000',
  '<script>alert(1)</script>',
  'Dear Customer, Rs.24999.00 debited from A/c XX1234 on 12-12-26 to VPA fraud@ybl. UPI Ref 412345678901. Not you? Call 18001234',
  'asdfghjkl qwerty',
  'hello',
  'thank you',
];

function message(r: () => number): string {
  const n = 1 + Math.floor(r() * 4);
  const parts: string[] = [];
  for (let i = 0; i < n; i++) parts.push(FRAGMENTS[Math.floor(r() * FRAGMENTS.length)]);
  return parts.join(r() < 0.5 ? ' ' : ', ');
}

function assertClean(text: string, where: string) {
  expect(text, where).not.toContain(OTP);
  expect(text.replace(/\D/g, ''), where).not.toContain(CARD_DIGITS);
}

const NOW = new Date('2026-12-12T18:00:00+05:30');

describe('off-script robustness', () => {
  it('the assistant answers 300 random conversations without crashing, repeating, or leaking an OTP/card', () => {
    const r = rng(1930);
    for (let c = 0; c < 60; c++) {
      const lang = LANGS[Math.floor(r() * LANGS.length)] as Lang;
      let s: AssistState = initialAssist();
      const turns = 1 + Math.floor(r() * 5);
      for (let k = 0; k < turns; k++) {
        const text = message(r);
        s = respond(s, text, lang, NOW);
        const last = s.messages[s.messages.length - 1];
        expect(last.role).toBe('assistant');
        expect(last.reply?.text.trim().length, `reply to "${text}"`).toBeGreaterThan(0);
        for (const m of s.messages) assertClean(m.text + ' ' + (m.reply?.text ?? ''), `conversation ${c} turn ${k}`);
      }
      // "never the same reply twice" holds off-script too
      const replies = s.messages.filter((m) => m.role === 'assistant').map((m) => m.reply?.text);
      expect(new Set(replies).size).toBe(replies.length);
    }
  });

  it('the complaint flow survives random turns and always produces clean outputs', () => {
    const r = rng(112);
    for (let c = 0; c < 80; c++) {
      let s: FlowState = initialState;
      const turns = 1 + Math.floor(r() * 6);
      for (let k = 0; k < turns; k++) {
        const roll = r();
        if (roll < 0.1) s = reducer(s, { type: 'SKIP' });
        else if (roll < 0.15) s = reducer(s, { type: 'BACK' });
        else s = reducer(s, { type: 'USER_INPUT', text: message(r), now: NOW });
        expect(['idle', 'listening', 'extracting', 'asking', 'sms_optional', 'review', 'result']).toContain(s.phase);
      }
      for (const m of s.messages) assertClean(JSON.stringify(m), `flow ${c} chat`);
      const f = s.fields;
      if (f.amount !== undefined) {
        expect(Number.isFinite(f.amount)).toBe(true);
        expect(f.amount).toBeGreaterThan(0);
      }
      assertClean(generateComplaint(f, NOW).text, `flow ${c} complaint`);
      assertClean(generateBankLetter(f, { now: NOW }), `flow ${c} letter`);
      for (const lang of LANGS) assertClean(generateCallScript(f, lang).join('\n'), `flow ${c} script ${lang}`);
    }
  });

  it('extraction copes with empty, huge and hostile input', () => {
    const huge = Array.from({ length: 400 }, (_, i) => FRAGMENTS[i % FRAGMENTS.length]).join(' ');
    for (const text of ['', ' ', '\n\n', '0', '-1', '1e309', '₹₹₹', 'NaN', huge, '9'.repeat(5000), '@@@@', 'a@b']) {
      const started = performance.now();
      const res = extract(text, { now: NOW });
      expect(performance.now() - started, `extract("${text.slice(0, 20)}") is fast`).toBeLessThan(1500);
      if (res.fields.amount !== undefined) expect(Number.isFinite(res.fields.amount)).toBe(true);
      assertClean(JSON.stringify(res.fields), 'fields');
    }
  });
});
