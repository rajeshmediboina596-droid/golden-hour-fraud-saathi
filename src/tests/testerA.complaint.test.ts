/**
 * Off-script tester pass on the complaint pipeline (extraction, flow, complaint, call script, bank letter)
 * across all 11 languages. Every case here was a real failure before the fix next to it.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { extract } from '../lib/extract';
import { initialState, isSkipIntent, reducer, type FlowState } from '../lib/flow';
import { generateBankLetter } from '../lib/generate/bankLetter';
import { generateComplaint } from '../lib/generate/complaint';
import { incidentWhen } from '../lib/generate/format';
import { generateCallScript } from '../lib/generate/script';
import { loadLocale } from '../locales';
import { LANGS, type AskField, type Fields } from '../lib/types';
import { NOW } from './fixtures';

const ex = (text: string, expect?: AskField) => extract(text, { now: NOW, expect }).fields;

describe('extraction in the seven newer languages (bank names, number words, time words)', () => {
  const cases: Array<[string, Partial<Fields> & { timeLabel?: string }]> = [
    // Tamil
    ['நேற்று இரவு 10 மணிக்கு இந்தியன் வங்கி கணக்கிலிருந்து ஐம்பதாயிரம் ரூபாய் போனது', { bank: 'INDIAN', amount: 50000, timeLabel: 'Yesterday, 10:00 PM' }],
    ['இருபத்தைந்து ஆயிரம் ரூபாய் எடுக்கப்பட்டது, கனரா வங்கி, 2 மணி நேரத்திற்கு முன்பு', { bank: 'CANARA', amount: 25000, timeLabel: 'About 2 hours ago (around 12:30 PM)' }],
    ['ippo thaan en account la irunthu 15000 poyiduchu, Indian Bank, OTP sonnen', { bank: 'INDIAN', amount: 15000, fraudType: 'otp_shared', timeLabel: 'Just now (around 2:30 PM)' }],
    ['என் SBI கணக்கிலிருந்து இப்போது 25,000 ரூபாய் போச்சு, வங்கியிலிருந்து அழைப்பு வந்தது', { bank: 'SBI', amount: 25000, fraudType: 'fake_bank_call' }],
    ['பத்தாயிரம் ரூபாய்', { amount: 10000 }],
    // Malayalam
    ['എന്റെ എസ്ബിഐ അക്കൗണ്ടിൽ നിന്ന് ഇപ്പോൾ 20,000 രൂപ പോയി', { bank: 'SBI', amount: 20000, timeLabel: 'Just now (around 2:30 PM)' }],
    ['ഇന്നലെ രാത്രി ഫെഡറൽ ബാങ്കിൽ നിന്ന് അമ്പതിനായിരം രൂപ നഷ്ടപ്പെട്ടു', { bank: 'FEDERAL', amount: 50000, timeLabel: 'Yesterday night' }],
    ['ഇരുപത്തയ്യായിരം രൂപ', { amount: 25000 }],
    ['ippol ente federal bank account il ninnu 12000 roopa poyi', { bank: 'FEDERAL', amount: 12000, timeLabel: 'Just now (around 2:30 PM)' }],
    // Marathi
    ['माझ्या एसबीआय खात्यातून आत्ताच पंचवीस हजार रुपये गेले, बँकेतून फोन आला होता', { bank: 'SBI', amount: 25000, fraudType: 'fake_bank_call' }],
    ['काल रात्री 10 वाजता बँक ऑफ महाराष्ट्र मधून 40,000 रुपये कापले गेले', { bank: 'BOM', amount: 40000, timeLabel: 'Yesterday, 10:00 PM' }],
    ['mazhya account madhun 2 tasapurvi 7000 rupaye gele, HDFC', { bank: 'HDFC', amount: 7000, timeLabel: 'About 2 hours ago (around 12:30 PM)' }],
    // Bengali
    ['আমার এসবিআই অ্যাকাউন্ট থেকে এইমাত্র ২৫,০০০ টাকা কেটে নিয়েছে', { bank: 'SBI', amount: 25000, timeLabel: 'Just now (around 2:30 PM)' }],
    ['গতকাল রাতে পঞ্চাশ হাজার টাকা চলে গেছে, পাঞ্জাব ন্যাশনাল ব্যাংক', { bank: 'PNB', amount: 50000, timeLabel: 'Yesterday night' }],
    ['রাত ১০টায় ৫০০০ টাকা কেটে নিয়েছে', { amount: 5000, timeLabel: 'Yesterday, 10:00 PM' }],
    ['দশ হাজার নয়, পঁচিশ হাজার', { amount: 25000 }],
    ['150000 টাকা গেছে', { amount: 150000 }],
    // Gujarati
    ['મારા એસબીઆઈ ખાતામાંથી હમણાં જ ₹25,000 કપાઈ ગયા', { bank: 'SBI', amount: 25000, timeLabel: 'Just now (around 2:30 PM)' }],
    ['ગઈકાલે રાત્રે બેંક ઓફ બરોડામાંથી પચાસ હજાર રૂપિયા ગયા', { bank: 'BOB', amount: 50000, timeLabel: 'Yesterday night' }],
    ['hamna j mara HDFC khata mathi 9000 rupiya gaya', { bank: 'HDFC', amount: 9000, timeLabel: 'Just now (around 2:30 PM)' }],
    // Punjabi
    ['ਮੇਰੇ ਐਸਬੀਆਈ ਖਾਤੇ ਵਿੱਚੋਂ ਹੁਣੇ 25,000 ਰੁਪਏ ਕੱਟ ਗਏ', { bank: 'SBI', amount: 25000, timeLabel: 'Just now (around 2:30 PM)' }],
    ['ਕੱਲ੍ਹ ਰਾਤ ਪੰਜਾਬ ਨੈਸ਼ਨਲ ਬੈਂਕ ਵਿੱਚੋਂ ਪੰਜਾਹ ਹਜ਼ਾਰ ਰੁਪਏ ਗਏ', { bank: 'PNB', amount: 50000, timeLabel: 'Yesterday night' }],
    ['hune mere PNB khate cho 18000 rupaye kat gaye', { bank: 'PNB', amount: 18000, timeLabel: 'Just now (around 2:30 PM)' }],
    // Odia
    ['ମୋ ଏସବିଆଇ ଖାତାରୁ ଏବେ ଏବେ 25,000 ଟଙ୍କା କଟିଗଲା', { bank: 'SBI', amount: 25000, timeLabel: 'Just now (around 2:30 PM)' }],
    ['ଗତକାଲି ରାତିରେ ପଚାଶ ହଜାର ଟଙ୍କା ଗଲା, ୟୁକୋ ବ୍ୟାଙ୍କ', { bank: 'UCO', amount: 50000, timeLabel: 'Yesterday night' }],
    ['ଦୁଇ ହଜାର ଟଙ୍କା', { amount: 2000 }],
    // core languages, romanised
    ['rendu gantala kritam 5000 rupayalu poyayi union bank', { bank: 'UNION', amount: 5000, timeLabel: 'About 2 hours ago (around 12:30 PM)' }],
    ['ninne raatri 20 saavira hogide canara bank, link click maadide', { bank: 'CANARA', amount: 20000, timeLabel: 'Yesterday night' }],
  ];
  for (const [text, want] of cases) {
    it(text, () => {
      const f = ex(text);
      const { timeLabel, ...rest } = want;
      expect(f).toMatchObject(rest);
      if (timeLabel) expect(f.time?.label).toBe(timeLabel);
    });
  }
});

describe('extraction: English and Hinglish edge cases', () => {
  it('"I just lost ..." is just now', () => {
    expect(ex('I just lost 24,999 from my SBI account after a guy claiming to be from the bank called me').time?.label).toBe('Just now (around 2:30 PM)');
  });
  it('a fraudster bank account number is not a UTR', () => {
    expect(ex('fraudster account number 123456789012 IFSC SBIN0001234, 10000 sent')).toEqual({ amount: 10000 });
  });
  it('the amount the "kat gaye" verb follows beats a small fee mentioned first', () => {
    expect(ex('20 minute pehle 99 rupaye ka link bheja, phir 49,999 kat gaye').amount).toBe(49999);
  });
  it('spoken "dot" inside a UPI ID', () => {
    expect(ex('upi id ramesh dot kumar at the rate oksbi').fraudsterUpi).toBe('ramesh.kumar@oksbi');
    expect(ex('ram dot kumar underscore 12 at ybl ko 500 bheje').fraudsterUpi).toBe('ram.kumar_12@ybl');
  });
  it('"5 tarikh ko" is the 5th of this month', () => {
    expect(ex('5 tarikh ko 3000 gaye').time?.label).toBe('5 Nov 2026');
    expect(ex('28 tarikh ko 3000 gaye').time?.label).toBe('28 Oct 2026');
  });
  it('a spoken story with a UPI ID and "sent Rs" keeps its phone number and fraud type (not mistaken for an SMS)', () => {
    const r = extract('I sent Rs 5000 to fraud@ybl via UPI, he called from 9876543210, SBI account', { now: NOW });
    expect(r.isSms).toBe(false);
    expect(r.fields).toMatchObject({ fraudsterPhone: '9876543210', fraudsterUpi: 'fraud@ybl', bank: 'SBI', fraudType: 'fake_bank_call', amount: 5000 });
  });
  it('a caller number said next to a pasted SMS is kept; the bank helpline in the SMS is not', () => {
    const r = extract('Rs.5000 debited from a/c XX4821 to VPA x@ybl. UPI Ref 633112345678. Not you? SMS BLOCK to 7308080808. He called from 9876543210', { now: NOW });
    expect(r.isSms).toBe(true);
    expect(r.fields.fraudsterPhone).toBe('9876543210');
    const bare = extract('Rs.5000 debited from a/c XX4821 to VPA x@ybl. UPI Ref 633112345678. Not you? SMS BLOCK to 7308080808', { now: NOW });
    expect(bare.fields.fraudsterPhone).toBeUndefined();
  });
});

describe('bank SMS formats', () => {
  it('SBI "has a debit by transfer of" is read as a debit SMS', () => {
    const r = extract('Dear Customer, Your A/C XXXXX4821 has a debit by transfer of Rs 24,999.00 on 27Nov26. Avl Bal Rs 1,234.50. -SBI', { now: NOW });
    expect(r.isSms).toBe(true);
    expect(r.fields).toMatchObject({ amount: 24999, bank: 'SBI', accountLast4: '4821' });
  });
  it('Bank of Baroda "(2026:11:27 14:15:10)" is 27 Nov 2:15 PM, not 11:27 AM', () => {
    const r = extract('Rs.3000.00 Dr. from A/C XXXXXX4821 and Cr. to cheat@paytm. Ref:633122223333. AvlBal:Rs10000.00(2026:11:27 14:15:10) - Bank of Baroda', { now: NOW });
    expect(r.fields.time?.label).toBe('27 Nov 2026, 2:15 PM');
    expect(r.fields).toMatchObject({ amount: 3000, bank: 'BOB', utr: '633122223333', fraudsterUpi: 'cheat@paytm' });
  });
  it('Paytm "Paid Rs ... to NAME" SMS', () => {
    const r = extract('Paid Rs.1,999 to FAKE DELIVERY from Paytm Payments Bank a/c 4821. UPI Ref: 633144445555. Bal: Rs 500', { now: NOW });
    expect(r.isSms).toBe(true);
    expect(r.fields).toMatchObject({ amount: 1999, bank: 'PAYTM', utr: '633144445555', payeeName: 'FAKE DELIVERY' });
  });
  it('multi-line HDFC SMS with line breaks', () => {
    const r = extract('Sent Rs.5000.00\nFrom HDFC Bank A/C *4821\nTo fraud.pay@ybl\nOn 27/11/26\nRef 433212345678\nNot You?\nCall 18002586161/SMS BLOCK UPI to 7308080808', { now: NOW });
    expect(r.fields).toMatchObject({ amount: 5000, bank: 'HDFC', utr: '433212345678', fraudsterUpi: 'fraud.pay@ybl', accountLast4: '4821' });
    expect(r.fields.fraudsterPhone).toBeUndefined();
  });
  it('a credit SMS is not a loss', () => {
    expect(extract('Rs.25,000.00 credited to your A/c XX4821 on 27-11-26 by VPA friend@ybl. UPI Ref 633100001111 -SBI', { now: NOW }).isCredit).toBe(true);
  });
});

describe('conversation in the newer languages', () => {
  const run = (inputs: string[]) => inputs.reduce<FlowState>((s, text) => reducer(s, { type: 'USER_INPUT', text, now: NOW }), initialState);
  it('Tamil answers fill bank and time, and "தெரியாது" skips an optional question', () => {
    const s = run(['என் பணம் போச்சு', '25000', 'இந்தியன் வங்கி', 'நேற்று இரவு 10 மணிக்கு', 'OTP', 'தெரியாது']);
    expect(s.fields).toMatchObject({ amount: 25000, bank: 'INDIAN', fraudType: 'otp_shared' });
    expect(s.fields.time?.label).toBe('Yesterday, 10:00 PM');
    expect(s.skipped).toContain('fraudsterId');
  });
  it('Marathi number words and bank, Bengali "জানি না"', () => {
    const mr = run(['माझे पैसे गेले', 'पंचवीस हजार', 'एसबीआय', 'काल रात्री']);
    expect(mr.fields).toMatchObject({ amount: 25000, bank: 'SBI' });
    expect(mr.asking).toBe('fraudType');
    const bn = run(['আমার টাকা চলে গেছে', '১০,০০০', 'এসবিআই', 'গতকাল রাতে', 'জানি না']);
    expect(bn.fields).toMatchObject({ amount: 10000, bank: 'SBI' });
    expect(bn.skipped).toContain('fraudType');
  });
  it('"I don\'t know" in every language is a skip', () => {
    for (const t of ['தெரியாது', 'അറിയില്ല', 'माहित नाही', 'জানি না', 'ખબર નથી', 'ਪਤਾ ਨਹੀਂ', 'ଜାଣିନି', 'இல்லை', 'ഇല്ല', 'नाही', 'নেই', 'નથી', 'ਨਹੀਂ', 'ନାହିଁ']) {
      expect(isSkipIntent(t), t).toBe(true);
    }
  });
  it('a correction in Tamil / Marathi while answering another question replaces the amount', () => {
    expect(ex('இல்லை, 30,000 ரூபாய்', 'bank').amount).toBe(30000);
    expect(ex('नाही, तीस हजार', 'bank').amount).toBe(30000);
  });
});

describe('complaint follows the cybercrime.gov.in order and wording', () => {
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
  it('has the portal sections in order, DD-MM-YYYY dates and the not-filed note', () => {
    const t = generateComplaint(FULL, NOW).text;
    const order = ['1. INCIDENT DETAILS', 'Category: Online Financial Fraud', 'Sub-category (suggested): Fraud Call/Vishing', 'Approximate date & time of incident: 27-11-2026, around 2:30 PM', '2. TRANSACTION DETAILS', 'Bank / Wallet / Merchant: State Bank of India (A/c ending 4821)', 'Transaction ID (UTR / RRN): 633112345678', 'Transaction date: 27-11-2026', 'Fraud amount: ₹24,999', '3. SUSPECT DETAILS', 'Suspect mobile number: +91 98765 43210', 'Suspect UPI ID: fraud@ybl', 'Beneficiary name (as per bank SMS): RAKESH SHARMA', '4. DESCRIPTION OF THE INCIDENT', '5. COMPLAINANT DETAILS'];
    let at = -1;
    for (const o of order) {
      const i = t.indexOf(o);
      expect(i, o).toBeGreaterThan(at);
      at = i;
    }
    expect(t).toContain('Prepared on 27-11-2026');
    expect(t).toContain('Not filed yet: final reporting must be done there.');
    expect(t).not.toMatch(/\bfiled (?:on|with)\b|has been (?:filed|registered)/i);
  });
  it('the description never starts a clause with a capital "A person" and never says "a few minutes ago"', () => {
    for (const ft of ['otp_shared', 'upi_collect', 'qr_scam', 'investment_scam', 'remote_access', 'lottery_job'] as const) {
      const d = generateComplaint({ ...FULL, fraudType: ft, fraudTags: [ft], time: { label: 'Yesterday night' } }, NOW).description;
      expect(d, ft).toMatch(/^On the night of 26-11-2026, a person/);
      expect(d).not.toMatch(/, A /);
      expect(d.length).toBeGreaterThan(200); // the portal wants a detailed narrative
    }
    expect(generateComplaint(FULL, NOW).description).toMatch(/^On 27-11-2026 at around 2:30 PM, I received a call/);
  });
  it('a payment made under deception is not called "unauthorised"', () => {
    expect(generateComplaint({ ...FULL, fraudType: 'investment_scam', fraudTags: ['investment_scam'] }, NOW).description).toContain('I made this payment only because I was deceived');
    expect(generateComplaint(FULL, NOW).description).toContain('I did not authorise this transaction.');
  });
  it('time labels without a timestamp still get a date', () => {
    expect(incidentWhen({ label: 'Yesterday, 9:00 PM' }, NOW)?.field).toBe('26-11-2026, 9:00 PM');
    expect(incidentWhen({ label: '25 Nov 2026 evening' }, NOW)?.field).toBe('25-11-2026, evening');
    expect(incidentWhen({ label: '27 Nov 2026', source: 'sms' }, NOW)?.field).toBe('27-11-2026 (time not known)');
    expect(incidentWhen({ label: 'Earlier today' }, NOW)?.field).toBe('27-11-2026, earlier in the day (exact time not known)');
    expect(incidentWhen({ label: 'Just now (around 2:30 PM)' }, NOW)?.field).toBe('27-11-2026, around 2:30 PM');
    expect(incidentWhen({ label: 'kal shaam' }, NOW)?.field).toBe('kal shaam');
  });
  it('missing items are marked, never invented', () => {
    const c = generateComplaint({ amount: 500 }, NOW);
    expect(c.lines.filter((l) => l.missing).map((l) => l.label)).toEqual(['Type of fraud', 'Approximate date & time of incident', 'Bank / Wallet / Merchant', 'Transaction ID (UTR / RRN)', 'Suspect mobile number / UPI ID']);
    expect(c.text).not.toContain('Transaction date');
  });
});

describe('bank letter', () => {
  it('money goes to the UPI ID; the phone is only where the fraudster called from', () => {
    const l = generateBankLetter({ amount: 5000, bank: 'SBI', fraudsterPhone: '9876543210', fraudsterUpi: 'fraud@ybl', time: { label: 'Yesterday night' } }, { now: NOW });
    expect(l).toContain('credited to UPI ID fraud@ybl');
    expect(l).not.toMatch(/sent to \+91/);
    expect(l).toContain('The fraudster contacted me from +91 98765 43210.');
    expect(l).toContain('On the night of 26-11-2026, ₹5,000 was debited');
    expect(l).toContain('Date: 27-11-2026');
  });
});

describe('call script in all 11 languages', () => {
  beforeAll(async () => {
    for (const l of LANGS) await loadLocale(l);
  });
  const combos: Fields[] = [
    { amount: 24999, bank: 'SBI', time: { label: 'Just now (around 2:30 PM)' }, fraudType: 'fake_bank_call', fraudsterPhone: '9876543210', fraudsterUpi: 'fraud@ybl', utr: '633112345678', accountLast4: '4821' },
    { amount: 150000, bank: 'HDFC', time: { label: 'Yesterday night' }, fraudType: 'investment_scam' },
    { amount: 500 },
    { amount: 2000.5, fraudsterUpi: 'x@paytm', utr: 'SBIN526331123456' },
  ];
  it('has no leftover {placeholders}, doubled full stops or lost details', () => {
    for (const f of combos) {
      for (const lang of LANGS) {
        const lines = generateCallScript(f, lang);
        const all = lines.join('\n');
        expect(all, `${lang}`).not.toMatch(/\{\w+\}|undefined|NaN|\.\.|।।/);
        expect(all).toContain(f.amount === 2000.5 ? '₹2,000.50' : `₹${f.amount!.toLocaleString('en-IN')}`);
        if (f.utr) expect(all).toContain(f.utr.length === 12 ? '6331 1234 5678' : 'SBIN 5263 3112 3456');
        if (f.fraudsterUpi) expect(all).toContain(f.fraudsterUpi);
        if (f.fraudsterPhone) expect(all).toContain('+91 98765 43210');
        if (f.accountLast4) expect(all).toContain('4821');
      }
    }
  });
  it('the English opener does not claim it "just happened" for an older fraud', () => {
    expect(generateCallScript({ amount: 500, time: { label: 'Yesterday night' } }, 'en')[0]).toBe('Hello, I want to report an online financial fraud.');
  });
});
