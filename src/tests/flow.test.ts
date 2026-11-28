import { describe, expect, it } from 'vitest';
import { initialState, isCollected, isSkipIntent, nextField, reducer, requiredDone, type FlowEvent, type FlowState } from '../lib/flow';
import { SAMPLES } from '../lib/samples';
import { NOW } from './fixtures';

function run(events: FlowEvent[], from: FlowState = initialState): FlowState {
  return events.reduce(reducer, from);
}
const say = (text: string): FlowEvent => ({ type: 'USER_INPUT', text, now: NOW });
const lastAssistant = (s: FlowState) => [...s.messages].reverse().find((m) => m.role === 'assistant');

describe('flow state machine', () => {
  it('starts idle and moves through listening/extracting back to where it was', () => {
    let s = reducer(initialState, { type: 'START_LISTENING' });
    expect(s.phase).toBe('listening');
    s = reducer(s, { type: 'STOP_LISTENING' });
    expect(s.phase).toBe('idle');
    s = reducer(s, { type: 'START_LISTENING' });
    s = reducer(s, { type: 'BEGIN_PROCESSING' });
    expect(s.phase).toBe('extracting');
    expect(s.resume).toBe('idle');
    s = reducer(s, { type: 'STOP_LISTENING' }); // ignored while extracting
    expect(s.phase).toBe('extracting');
  });

  it('extracts the Hindi sample and asks only for what is missing, one question at a time', () => {
    const s = run([{ type: 'START_LISTENING' }, { type: 'BEGIN_PROCESSING' }, say(SAMPLES.hi.story)]);
    expect(s.fields.amount).toBe(24999);
    expect(s.fields.bank).toBe('SBI');
    expect(s.fields.fraudType).toBe('fake_bank_call');
    expect(s.fields.time?.label).toMatch(/^Just now/);
    expect(s.phase).toBe('asking');
    expect(s.asking).toBe('fraudsterId');
    expect(lastAssistant(s)?.key).toBe('q.fraudsterId');
    const questions = s.messages.filter((m) => m.key?.startsWith('q.'));
    expect(questions).toHaveLength(1);
    expect(s.lastFilled).toEqual(['amount', 'bank', 'time', 'fraudType']);
  });

  it('goes to the optional SMS step for UTR and extracts it from a pasted SMS', () => {
    let s = run([say(SAMPLES.hi.story), say(SAMPLES.hi.answers.fraudsterId!)]);
    expect(s.fields.fraudsterPhone).toBe('9876543210');
    expect(s.phase).toBe('sms_optional');
    expect(s.asking).toBe('utr');
    s = reducer(s, say(SAMPLES.hi.sms));
    expect(s.fields.utr).toBe('633112345678');
    expect(s.fields.accountLast4).toBe('4821');
    expect(s.messages.some((m) => m.key === 'a.gotUtr')).toBe(true);
    expect(s.phase).toBe('review');
    expect(lastAssistant(s)?.key).toBe('a.done');
    s = reducer(s, { type: 'CONFIRM' });
    expect(s.phase).toBe('result');
  });

  it('asks in order amount -> bank -> time -> fraudType -> fraudsterId -> utr for an empty start', () => {
    let s = run([say('mere saath fraud ho gaya')]);
    expect(s.asking).toBe('amount');
    s = reducer(s, say('5000'));
    expect(s.fields.amount).toBe(5000);
    expect(s.asking).toBe('bank');
    s = reducer(s, { type: 'SET_FIELD', field: 'bank', value: { bank: 'HDFC' }, label: 'HDFC' });
    expect(s.asking).toBe('time');
    s = reducer(s, say('2 baje'));
    expect(s.fields.time?.label).toBe('Today, 2:00 PM');
    expect(s.asking).toBe('fraudType');
    s = reducer(s, { type: 'SET_FIELD', field: 'fraudType', value: { fraudType: 'qr_scam' }, label: 'QR' });
    expect(s.asking).toBe('fraudsterId');
  });

  it('allows skipping optional fields but not required ones', () => {
    let s = run([say('mere saath fraud ho gaya')]);
    expect(s.asking).toBe('amount');
    s = reducer(s, { type: 'SKIP', label: "I don't have it" });
    expect(s.asking).toBe('amount');
    expect(lastAssistant(s)?.key).toBe('a.required');
    s = run([say('SBI se call aaya abhi, 10,000 kat gaye, OTP bataya')]);
    expect(s.asking).toBe('fraudsterId');
    s = reducer(s, { type: 'SKIP', label: "I don't have it" });
    expect(s.skipped).toEqual(['fraudsterId']);
    expect(s.phase).toBe('sms_optional');
    s = reducer(s, say('pata nahi'));
    expect(s.skipped).toEqual(['fraudsterId', 'utr']);
    expect(s.phase).toBe('review');
    expect(requiredDone(s.fields)).toBe(true);
  });

  it('accepts corrections ("no, it was 25,000") at any point', () => {
    let s = run([say(SAMPLES.hi.story)]);
    s = reducer(s, say('no, it was 25,000'));
    expect(s.fields.amount).toBe(25000);
    expect(s.asking).toBe('fraudsterId');
    // in review
    s = run([say('nahi hai'), say('nahi')], s);
    expect(s.phase).toBe('review');
    s = reducer(s, say('galat, 30,000 the'));
    expect(s.fields.amount).toBe(30000);
    // the correction is echoed back with the new value
    expect(lastAssistant(s)?.key).toBe('a.changed');
    expect(lastAssistant(s)?.params).toEqual({ field: 'fields.amount', value: '₹30,000' });
    s = reducer(s, say('hmm'));
    expect(lastAssistant(s)?.key).toBe('a.notFoundReview');
  });

  it('says it did not understand and repeats nothing when nothing was found', () => {
    let s = run([say('mere saath fraud ho gaya')]);
    s = reducer(s, say('kya bolun'));
    expect(lastAssistant(s)?.key).toBe('a.notFound');
    expect(s.misses).toBe(1);
  });

  it('re-asks the open question after an unrelated answer', () => {
    let s = run([say('mere saath fraud ho gaya')]);
    s = reducer(s, say('SBI'));
    expect(s.fields.bank).toBe('SBI');
    expect(s.asking).toBe('amount');
    expect(lastAssistant(s)?.key).toBe('q.amount');
  });

  it('masks OTPs in the user bubble and warns', () => {
    const s = run([say('OTP 482913 bataya aur 24999 kat gaye')]);
    const user = s.messages.find((m) => m.role === 'user')!;
    expect(user.text).not.toContain('482913');
    expect(s.maskedTotal).toBe(1);
    expect(s.messages.some((m) => m.key === 'a.masked')).toBe(true);
  });

  it('SMS step: no UTR found gives a helpful message', () => {
    let s = run([say(SAMPLES.hi.story), say(SAMPLES.hi.answers.fraudsterId!)]);
    s = reducer(s, say('kuch nahi aaya'));
    expect(lastAssistant(s)?.key).toBe('a.noUtr');
    expect(s.phase).toBe('sms_optional');
  });

  it('cannot confirm before the required fields are known', () => {
    let s = run([say('OTP bataya')]);
    s = reducer(s, { type: 'CONFIRM' });
    expect(s.phase).not.toBe('result');
    expect(s.asking).toBe('amount');
  });

  it('edits fields on the result screen and can clear them', () => {
    let s = run([say(SAMPLES.hi.story), say('nahi'), say('nahi'), { type: 'CONFIRM' }]);
    expect(s.phase).toBe('result');
    s = reducer(s, { type: 'EDIT', patch: { amount: 30000, utr: 'ABC1234567890' } });
    expect(s.fields.amount).toBe(30000);
    s = reducer(s, { type: 'EDIT', patch: { utr: null } });
    expect(s.fields.utr).toBeUndefined();
    // input while on result updates fields but stays on result
    s = reducer(s, say('UTR 633112345678'));
    expect(s.phase).toBe('result');
    expect(s.fields.utr).toBe('633112345678');
    // start listening is ignored on result
    expect(reducer(s, { type: 'START_LISTENING' }).phase).toBe('result');
  });

  it('BACK from result returns to review, or to the next open question', () => {
    let s = run([say(SAMPLES.hi.story), say('nahi'), say('nahi'), { type: 'CONFIRM' }]);
    s = reducer(s, { type: 'BACK' });
    expect(s.phase).toBe('review');
    let t = run([say(SAMPLES.hi.story), say('nahi'), say('nahi'), { type: 'CONFIRM' }]);
    t = { ...t, skipped: [] };
    t = reducer(t, { type: 'BACK' });
    expect(t.phase).toBe('asking');
    expect(t.asking).toBe('fraudsterId');
    expect(reducer(initialState, { type: 'BACK' })).toBe(initialState);
  });

  it('RESET and RESTORE', () => {
    const s = run([say(SAMPLES.hi.story)]);
    expect(reducer(s, { type: 'RESET' })).toEqual(initialState);
    const r = reducer(initialState, { type: 'RESTORE', state: { ...s, phase: 'listening', resume: 'asking' } });
    expect(r.phase).toBe('asking');
  });

  it('ENRICH fills only missing fields and moves on', () => {
    let s = run([say('SBI se call aaya, 24,999 kat gaye, abhi')]);
    expect(s.asking).toBe('fraudsterId');
    s = reducer(s, { type: 'ENRICH', fields: { amount: 1, fraudsterUpi: 'x@ybl' } });
    expect(s.fields.amount).toBe(24999);
    expect(s.fields.fraudsterUpi).toBe('x@ybl');
    expect(s.phase).toBe('sms_optional');
    expect(reducer(s, { type: 'ENRICH', fields: { amount: 5 } })).toBe(s);
    const r = reducer({ ...s, phase: 'review' }, { type: 'ENRICH', fields: { utr: '633112345678' } });
    expect(r.fields.utr).toBe('633112345678');
    expect(r.phase).toBe('review');
  });

  it('ignores empty input', () => {
    const s = reducer({ ...initialState, phase: 'extracting', resume: 'idle' }, say('   '));
    expect(s.phase).toBe('idle');
    expect(s.messages).toHaveLength(0);
  });

  it('helpers', () => {
    expect(isSkipIntent("I don't have it")).toBe(true);
    expect(isSkipIntent('मेरे पास नहीं है')).toBe(true);
    expect(isSkipIntent('నా దగ్గర లేదు')).toBe(true);
    expect(isSkipIntent('ನನ್ನ ಬಳಿ ಇಲ್ಲ')).toBe(true);
    expect(isSkipIntent('no, it was 25,000')).toBe(false);
    expect(isCollected({ fraudsterUpi: 'a@ybl' }, 'fraudsterId')).toBe(true);
    expect(nextField({}, [])).toBe('amount');
    expect(nextField({ amount: 1, bank: 'SBI', time: { label: 'x' }, fraudType: 'other', fraudsterPhone: '9' }, ['utr'])).toBeUndefined();
  });

  it('runs every language sample end to end', () => {
    for (const sample of Object.values(SAMPLES)) {
      let s = run([say(sample.story)]);
      expect(s.fields.amount, sample.lang).toBeGreaterThan(0);
      expect(s.fields.bank, sample.lang).toBeTruthy();
      expect(s.fields.time, sample.lang).toBeTruthy();
      expect(s.asking, sample.lang).toBe('fraudsterId');
      s = reducer(s, say(sample.answers.fraudsterId!));
      expect(s.phase, sample.lang).toBe('sms_optional');
      s = reducer(s, say(sample.sms));
      expect(s.fields.utr, sample.lang).toMatch(/^\d{12}$/);
      expect(s.phase, sample.lang).toBe('review');
    }
  });
});

describe('LLM chat turns', () => {
  const ai = (text: string, turn: Partial<import('../lib/flow').AiTurn>): FlowEvent => ({
    type: 'USER_INPUT',
    text,
    now: NOW,
    ai: { fields: {}, lang: 'hi', ...turn },
  });

  it('uses the LLM reply when it asks for the same next field as the state machine', () => {
    // the sample gives bank, amount, time ("abhi") and type, so the next question is the fraudster's contact
    const s = run([ai(SAMPLES.hi.story, { reply: 'मुझे बहुत अफ़सोस है। किस नंबर से कॉल आया था?', next: 'fraudsterId' })]);
    expect(s.asking).toBe('fraudsterId');
    const last = lastAssistant(s)!;
    expect(last.text).toBe('मुझे बहुत अफ़सोस है। किस नंबर से कॉल आया था?');
    expect(last.aiLang).toBe('hi');
    expect(last.key).toBe('q.fraudsterId'); // kept as the fallback after a language switch
    // the canned "noted" line is replaced, so there is exactly one assistant line after the user line
    expect(s.messages.filter((m) => m.role === 'assistant')).toHaveLength(1);
  });

  it('keeps the canned lines when the LLM asks about something else', () => {
    const s = run([ai(SAMPLES.hi.story, { reply: 'Which bank?', next: 'bank' })]);
    expect(lastAssistant(s)!.text).toBeUndefined();
    expect(lastAssistant(s)!.key).toBe('q.fraudsterId');
  });

  it('ignores empty or overlong replies', () => {
    expect(lastAssistant(run([ai(SAMPLES.hi.story, { reply: '  ', next: 'fraudsterId' })]))!.text).toBeUndefined();
    expect(lastAssistant(run([ai(SAMPLES.hi.story, { reply: 'x'.repeat(401), next: 'fraudsterId' })]))!.text).toBeUndefined();
  });

  it('lets LLM fields fill gaps but never override the parser or earlier answers', () => {
    const s = run([ai('kuch paise kat gaye', { fields: { amount: 24999, bank: 'HDFC' }, reply: 'Kab hua?', next: 'time' })]);
    expect(s.fields.amount).toBe(24999);
    expect(s.fields.bank).toBe('HDFC');
    expect(s.asking).toBe('time');
    // the parser finds SBI in this line, so the LLM's "HDFC" must not win
    const s2 = run([ai('SBI se 5000 gaye', { fields: { bank: 'HDFC', amount: 9999 }, reply: 'Kab?', next: 'time' })]);
    expect(s2.fields.bank).toBe('SBI');
    expect(s2.fields.amount).toBe(5000);
    // an earlier answer is not overwritten by a later LLM guess
    const s3 = reducer(s2, ai('pata nahi', { fields: { amount: 1 }, next: 'time' }));
    expect(s3.fields.amount).toBe(5000);
  });

  it('keeps the masked-number safety note next to an LLM reply', () => {
    const s = run([ai('SBI se 5000 gaye, otp 482913 bataya', { reply: 'Kab hua?', next: 'time' })]);
    expect(s.messages.some((m) => m.key === 'a.masked')).toBe(true);
    expect(lastAssistant(s)!.text).toBe('Kab hua?');
  });

  it('uses "done" replies once everything is collected', () => {
    const full = 'SBI se 24999 kat gaye abhi, OTP share kiya, 9876543210 se call aaya, UTR 633112345678';
    const s = run([ai(full, { reply: 'Sab mil gaya, neeche dekh lijiye.', next: 'done' })]);
    expect(s.phase).toBe('review');
    expect(lastAssistant(s)!.text).toBe('Sab mil gaya, neeche dekh lijiye.');
  });
});
