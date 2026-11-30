import { describe, expect, it } from 'vitest';
import { PLAYBOOKS } from '../data/playbooks';
import { QUESTION_IDS, questionText } from '../data/playbooks/questions';
import { STEP_IDS, stepText } from '../data/playbooks/steps';
import { classify, initialAssist, recordAiTurn, respond, scriptLang, storyForComplaint, type AssistState } from '../lib/assist';
import { Bm25, editDistance, tokenize } from '../lib/assist/bm25';
import { CORE_LANGS, LANGS, type Lang } from '../lib/types';
import { MULTI, UNKNOWN, UTTERANCES } from './assist.fixtures';

const NOW = new Date('2026-11-29T10:00:00+05:30');
const last = (s: AssistState) => s.messages.at(-1)!;
const say = (texts: string[], lang: Lang = 'en'): AssistState => texts.reduce((s, t) => respond(s, t, lang, NOW), initialAssist());

describe('playbook data', () => {
  it('has 50+ playbooks with keywords in all four scripts', () => {
    expect(PLAYBOOKS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(PLAYBOOKS.map((p) => p.id)).size).toBe(PLAYBOOKS.length);
    const all = PLAYBOOKS.flatMap((p) => p.kw).join(' ');
    expect(all).toMatch(/[ऀ-ॿ]/); // Devanagari
    expect(all).toMatch(/[ఀ-౿]/); // Telugu
    expect(all).toMatch(/[ಀ-೿]/); // Kannada
    for (const p of PLAYBOOKS) {
      expect(p.steps.length, p.id).toBeGreaterThanOrEqual(3);
      expect(p.questions.length, p.id).toBeGreaterThanOrEqual(1);
      expect(p.channels.length, p.id).toBeGreaterThanOrEqual(1);
      expect(p.title.every((t) => t.length > 3), p.id).toBe(true);
    }
  });
  it('every step and question is written in all four languages', () => {
    for (const l of LANGS) {
      for (const id of STEP_IDS) expect(stepText(id, l).length, `${id}/${l}`).toBeGreaterThan(10);
      for (const id of QUESTION_IDS) expect(questionText(id, l).length, `${id}/${l}`).toBeGreaterThan(8);
    }
  });
  it('never asks for or invites an OTP / PIN / password', () => {
    for (const l of LANGS) for (const id of QUESTION_IDS) expect(questionText(id, l)).not.toMatch(/(?:tell|give|share|type|enter) (?:me )?(?:your|the) (?:otp|pin|cvv|password)/i);
  });
});

describe('bm25 helpers', () => {
  it('tokenizes all scripts and drops function words', () => {
    expect(tokenize('My phone was STOLEN!')).toEqual(['phone', 'stolen']);
    expect(tokenize('मेरा फ़ोन चोरी हो गया')).toEqual(['फोन', 'चोरी']);
    expect(tokenize('నా ఫోన్ పోయింది')).toEqual(['ఫోన్', 'పోయింది']);
  });
  it('edit distance counts transpositions as one', () => {
    expect(editDistance('phnoe', 'phone')).toBe(1);
    expect(editDistance('stollen', 'stolen')).toBe(1);
    expect(editDistance('abc', 'xyz', 1)).toBe(2);
  });
  it('snaps typos, not short words', () => {
    const b = new Bm25([{ id: 'x', kw: ['whatsapp hacked'] }, { id: 'y', kw: ['hana hoytu'] }]);
    expect(b.snap('whatsap')).toBe('whatsapp');
    expect(b.snap('haan')).toBeNull();
  });
});

describe(`classification of ${UTTERANCES.length} utterances`, () => {
  it('has 100+ fixtures in all four languages', () => {
    expect(UTTERANCES.length).toBeGreaterThanOrEqual(100);
    for (const l of CORE_LANGS) expect(UTTERANCES.filter((u) => u.lang === l).length, l).toBeGreaterThanOrEqual(10);
  });
  it.each(UTTERANCES.map((u) => [u.want, u.text] as const))('%s ← %s', (want, text) => {
    const ids = classify(text).playbooks.map((p) => p.id);
    expect(ids).toContain(want);
    expect(ids.length).toBeLessThanOrEqual(3);
  });
  it.each(MULTI.map((m) => [m.want.join(' + '), m.text, m.want] as const))('multi: %s ← %s', (_n, text, want) => {
    const ids = classify(text).playbooks.map((p) => p.id);
    for (const w of want) expect(ids).toContain(w);
  });
  // one problem in, one problem out: common verbs ("అయింది", "ಆಗಿದೆ", "हो गया") must not pull in a second playbook
  it.each([
    ['నా వాట్సాప్ హ్యాక్ అయింది', 'whatsapp_hacked'],
    ['ನನ್ನ ವಾಟ್ಸಾಪ್ ಹ್ಯಾಕ್ ಆಗಿದೆ', 'whatsapp_hacked'],
    ['मेरा व्हाट्सएप हैक हो गया', 'whatsapp_hacked'],
    ['నా ఫోన్ పోయింది', 'phone_lost'],
    ['ನನ್ನ ಫೋನ್ ಕಳ್ಳತನವಾಯಿತು', 'phone_lost'],
    ['my gmail is hacked, cannot login', 'email_hacked'],
    ['someone made a deepfake video of me', 'deepfake'],
  ])('single problem stays single: %s', (text, want) => {
    expect(classify(text).playbooks.map((p) => p.id)).toEqual([want]);
  });

  it.each(UNKNOWN)('unknown → triage: %s', (text) => {
    const ids = classify(text).playbooks.map((p) => p.id);
    expect(ids.filter((id) => id !== 'general_unknown')).toEqual([]);
  });
});

describe('offline replies', () => {
  it('different problems get different replies', () => {
    const replies = UTTERANCES.map((u) => last(respond(initialAssist(), u.text, u.lang, NOW)).text);
    expect(new Set(replies).size).toBe(replies.length);
    // and different advice, not just a different quote: compare the step lists per playbook
    const stepsByPb = new Map<string, string>();
    for (const u of UTTERANCES.filter((x) => x.lang === 'en')) {
      const r = last(respond(initialAssist(), u.text, 'en', NOW)).reply!;
      stepsByPb.set(r.playbooks[0], r.steps.join('|'));
    }
    expect(new Set(stepsByPb.values()).size).toBeGreaterThan(stepsByPb.size * 0.7);
  });

  it('quotes the person and their details, and replies in their language', () => {
    const s = say(['Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.'], 'hi');
    const r = last(s).reply!;
    expect(r.lang).toBe('hi');
    expect(r.text).toContain('24,999');
    expect(r.text).toContain('SBI');
    expect(r.text).toContain('आपने बताया');
    expect(r.text).toContain('1930');
    expect(r.offerComplaint).toBe(true);
    expect(r.steps.length).toBeGreaterThan(2);
    expect(r.steps.length).toBeLessThanOrEqual(5);
  });

  it('protects first, then reports', () => {
    const r = last(say(['my phone was stolen and someone did upi transactions from my account'])).reply!;
    expect(r.playbooks).toEqual(expect.arrayContaining(['phone_lost', 'upi_fraud']));
    expect(r.intro.join(' ')).toMatch(/2 problems/);
    const blockAt = r.steps.findIndex((s) => /block/i.test(s));
    const portalAt = r.steps.findIndex((s) => /cybercrime\.gov\.in/.test(s));
    expect(blockAt).toBeGreaterThanOrEqual(0);
    if (portalAt >= 0) expect(blockAt).toBeLessThan(portalAt);
  });

  it('never repeats a reply, even when the person repeats themselves', () => {
    const msgs = ['my whatsapp got hacked', 'my whatsapp got hacked', 'yes', 'yes', 'ok', 'my whatsapp got hacked', 'what now', 'what now', 'yes', 'thanks'];
    const s = say(msgs);
    const replies = s.messages.filter((m) => m.role === 'assistant').map((m) => m.text);
    expect(new Set(replies).size).toBe(replies.length);
  });

  it('never repeats a step or a question within a conversation', () => {
    const s = say(['my phone was stolen', 'yes it had phonepe', 'yesterday evening', 'what else', 'ok']);
    const steps = s.messages.flatMap((m) => m.reply?.steps ?? []);
    expect(new Set(steps).size).toBe(steps.length);
    expect(new Set(s.asked).size).toBe(s.asked.length);
  });

  it('does not ask for what was already said', () => {
    const r = last(say(['Rs 5000 debited from my HDFC account via upi just now'])).reply!;
    expect(r.question ?? '').not.toMatch(/how much/i);
    expect(r.question ?? '').not.toMatch(/which bank/i);
    expect(r.question ?? '').not.toMatch(/when did/i);
  });

  it('answers to a question continue the same problem with new steps', () => {
    const s = say(['my phone was stolen', 'yes, google pay was on it']);
    const [a, b] = s.messages.filter((m) => m.role === 'assistant').map((m) => m.reply!);
    expect(b.playbooks[0]).toBe('phone_lost');
    expect(b.steps.some((x) => a.steps.includes(x))).toBe(false);
  });

  it('triage for unknown input: reflects, asks targeted questions, gives safe steps, never twice the same', () => {
    const s = say(['hmm', 'hmm', 'hmm']);
    const rs = s.messages.filter((m) => m.role === 'assistant').map((m) => m.reply!);
    for (const r of rs) {
      expect(r.playbooks).toEqual([]);
      expect(r.text).toContain('“hmm”');
      expect(r.question).toBeTruthy();
    }
    expect(rs[0].steps.length).toBeGreaterThan(0);
    expect(new Set(rs.map((r) => r.question)).size).toBe(3);
    expect(new Set(rs.map((r) => r.text)).size).toBe(3);
  });

  it('escalates to 112 for threats and to Tele-MANAS for self-harm', () => {
    const t = last(say(['he is threatening to kill me'])).reply!;
    expect(t.danger).toBe(true);
    expect(t.intro[0]).toMatch(/112/);
    expect(t.steps[0]).toMatch(/112/);
    const h = last(say(['I lost everything, I want to die'])).reply!;
    expect(h.danger).toBe(true);
    expect(h.text).toMatch(/14416/);
  });

  it('masks OTPs and card numbers and never repeats them', () => {
    const s = say(['OTP 482913 bataya and card 4111 1111 1111 1111 se paise gaye'], 'hi');
    const all = s.messages.map((m) => m.text).join(' ');
    expect(all).not.toContain('482913');
    expect(all).not.toContain('4111 1111');
    expect(last(s).reply!.intro.join(' ')).toMatch(/OTP या कार्ड नंबर/);
  });

  it('always includes the verify-on-official-sites note and official channels', () => {
    for (const u of UTTERANCES.slice(0, 20)) {
      const r = last(respond(initialAssist(), u.text, u.lang, NOW)).reply!;
      expect(r.note.length).toBeGreaterThan(10);
      expect(r.channels).toMatch(/1930|gov\.in|112|stopncii|1098|181|14416|1915/);
    }
  });

  it('follows the script of the message over the UI language', () => {
    expect(scriptLang('నా ఫోన్ పోయింది')).toBe('te');
    expect(scriptLang('ನನ್ನ ಫೋನ್')).toBe('kn');
    expect(scriptLang('फ़ोन')).toBe('hi');
    expect(scriptLang('phone')).toBeUndefined();
    expect(last(respond(initialAssist(), 'నా ఫోన్ పోయింది', 'en', NOW)).reply!.lang).toBe('te');
  });

  it('offers the complaint once for money problems, never for non-money ones', () => {
    const money = say(['upi se 2000 kat gaye', 'kal raat']);
    const r = money.messages.filter((m) => m.role === 'assistant').map((m) => m.reply!.offerComplaint);
    expect(r).toEqual([true, false]);
    expect(money.financial).toBe(true);
    expect(last(say(['my gmail is hacked'])).reply!.offerComplaint).toBe(false);
  });

  it('AI turns keep the bookkeeping (offer, playbooks, masking)', () => {
    const s = recordAiTurn(initialAssist(), 'otp 123456 diya, 5000 gaye', 'Please call 1930 now. Your otp 123456 is safe with me.', 'hi');
    const r = last(s).reply!;
    expect(r.source).toBe('ai');
    expect(r.text).not.toContain('123456');
    expect(r.offerComplaint).toBe(true);
    expect(storyForComplaint(s)).not.toContain('123456');
  });
});
