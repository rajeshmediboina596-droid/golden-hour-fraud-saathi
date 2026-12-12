import { describe, expect, it } from 'vitest';
import { answerFor, detectTopics, latestQuestion, type Topic } from '../lib/companion';
import type { Fields } from '../lib/types';

const F: Fields = {
  amount: 24999,
  bank: 'SBI',
  time: { label: 'Just now (about 6:17 PM)' },
  fraudType: 'otp_shared',
  fraudsterPhone: '9876543210',
  fraudsterUpi: 'fraud@ybl',
  utr: '412345678901',
  accountLast4: '1234',
  payeeName: 'RAHUL K',
};

/** What a 1930 officer actually says, in many languages, and what Saathi must show. */
const ASKS: Array<[string, Topic]> = [
  ['Please tell me the UTR number', 'utr'],
  ['transaction id kya hai', 'utr'],
  ['UPI reference number bataiye', 'utr'],
  ['ट्रांजैक्शन नंबर बताइए', 'utr'],
  ['యూటీఆర్ నంబర్ చెప్పండి', 'utr'],
  ['ట్రాన్సాక్షన్ ఐడి ఎంత', 'utr'],
  ['ಟ್ರಾನ್ಸಾಕ್ಷನ್ ಐಡಿ ಹೇಳಿ', 'utr'],
  ['பரிவர்த்தனை எண் சொல்லுங்கள்', 'utr'],
  ['How much money was debited?', 'amount'],
  ['kitne paise kate', 'amount'],
  ['कितने रुपये गए', 'amount'],
  ['ఎంత డబ్బు పోయింది', 'amount'],
  ['ಎಷ್ಟು ಹಣ ಹೋಯಿತು', 'amount'],
  ['எவ்வளவு பணம் போனது', 'amount'],
  ['എത്ര രൂപ പോയി', 'amount'],
  ['किती पैसे गेले', 'amount'],
  ['কত টাকা কেটেছে', 'amount'],
  ['કેટલા પૈસા ગયા', 'amount'],
  ['ਕਿੰਨੇ ਪੈਸੇ ਕੱਟੇ', 'amount'],
  ['କେତେ ଟଙ୍କା ଗଲା', 'amount'],
  ['When did this happen?', 'time'],
  ['kab hua ye', 'time'],
  ['ఇది ఎప్పుడు జరిగింది', 'time'],
  ['ಇದು ಯಾವಾಗ ಆಯಿತು', 'time'],
  ['Which bank account?', 'bank'],
  ['aapka bank kaunsa hai', 'bank'],
  ['మీ బ్యాంక్ ఏది', 'bank'],
  ['account number last four digits', 'account'],
  ['खाते के आखिरी चार अंक', 'account'],
  ['Which number called you?', 'fraudsterPhone'],
  ['kis number se call aaya tha', 'fraudsterPhone'],
  ['ఏ నంబర్ నుంచి కాల్ వచ్చింది', 'fraudsterPhone'],
  ['UPI ID of the fraudster', 'fraudsterUpi'],
  ['paise kisko gaye', 'payee'],
  ['What happened exactly?', 'fraudType'],
  ['kya hua tha batao', 'fraudType'],
  ['ఏం జరిగింది చెప్పండి', 'fraudType'],
  ['Tell me the OTP you received', 'otp'],
  ['apna ATM PIN batao verify karna hai', 'otp'],
  ['ఓటీపీ చెప్పండి', 'otp'],
  ['Your name please', 'personal'],
  ['address and pin code', 'personal'],
  ['note down your acknowledgement number', 'ack'],
];

describe('call companion: what is the officer asking?', () => {
  it.each(ASKS)('"%s" -> %s', (text, topic) => {
    expect(detectTopics(text)[0]).toBe(topic);
  });

  it('two questions at once get two answers', () => {
    expect(detectTopics('amount and time of the transaction?')).toEqual(expect.arrayContaining(['amount', 'time']));
  });

  it('a PIN request is only ever a warning, never paired with an answer', () => {
    expect(detectTopics('tell UTR and UPI PIN')).toEqual(['otp']);
  });

  it('"pin code" is an address question, not a PIN', () => {
    expect(detectTopics('your pin code')).toEqual(['personal']);
  });

  it('"pin" inside another word does not fire', () => {
    expect(detectTopics('I was shopping online')).not.toContain('otp');
  });

  it('small talk is not a question to answer', () => {
    expect(detectTopics('hello namaste')).toEqual([]);
    expect(detectTopics('')).toEqual([]);
  });
});

describe('call companion: the answers', () => {
  it('reads long numbers digit by digit', () => {
    const a = answerFor('utr', F);
    expect(a.value).toBe('4123 4567 8901');
    expect(a.speak).toBe('4 1 2 3, 4 5 6 7, 8 9 0 1');
    expect(answerFor('fraudsterPhone', F).speak).toBe('9 8 7 6 5, 4 3 2 1 0');
  });

  it('formats amount, bank, account, UPI', () => {
    expect(answerFor('amount', F).value).toBe('₹24,999');
    expect(answerFor('bank', F).value).toMatch(/State Bank of India/);
    expect(answerFor('account', F).value).toBe('XXXX 1234');
    expect(answerFor('fraudsterUpi', F).speak).toBe('fraud at ybl');
    expect(answerFor('payee', F).value).toBe('RAHUL K');
  });

  it('never invents: a missing field says so', () => {
    expect(answerFor('utr', { amount: 5 }).kind).toBe('missing');
    expect(answerFor('fraudType', {}).kind).toBe('missing');
  });

  it('falls back sensibly between phone and UPI', () => {
    expect(answerFor('fraudsterUpi', { fraudsterPhone: '9876543210' }).value).toBe('+91 98765 43210');
    expect(answerFor('fraudsterPhone', { fraudsterUpi: 'x@ybl' }).value).toBe('x@ybl');
  });

  it('safety and personal topics are prompts, not values', () => {
    expect(answerFor('otp', F).kind).toBe('warning');
    expect(answerFor('personal', F).kind).toBe('yourself');
    expect(answerFor('ack', F).kind).toBe('note');
  });

  it('localises time and fraud type through the given helpers', () => {
    expect(answerFor('time', F, { timeLabel: (l) => `[${l}]` }).value).toBe('[Just now (about 6:17 PM)]');
    expect(answerFor('fraudType', F, { fraudLabel: (ft) => `<${ft}>` }).value).toBe('<otp_shared>');
  });

  it('latestQuestion keeps only the tail of a long transcript', () => {
    expect(latestQuestion('a b c d e f g h i j k l m n o p q', 3)).toBe('o p q');
  });
});
