import { beforeAll, describe, expect, it } from 'vitest';
import { classify, initialAssist, respond, type AssistState } from '../lib/assist';
import { readTalk, talkText } from '../lib/assist/talk';
import { loadLocale } from '../locales';
import { EXTRA_LANGS, LANGS, type Lang } from '../lib/types';

// Tester B: off-script conversations with the offline assistant, in all 11 languages.

const NOW = new Date('2026-12-12T10:00:00+05:30');
const say = (texts: string[], lang: Lang = 'en'): AssistState => texts.reduce((s, t) => respond(s, t, lang, NOW), initialAssist());
const reply = (s: AssistState) => s.messages.at(-1)!.reply!;
const ids = (text: string) => classify(text).playbooks.map((p) => p.id);

beforeAll(async () => {
  for (const l of EXTRA_LANGS) await loadLocale(l);
});

describe('lead-engineer audit items', () => {
  it('1. "scared, lost all my savings" is about money, not a lost phone, and opens calmly', () => {
    const s = say(['I am so scared, I lost all my savings, please help me']);
    const r = reply(s);
    expect(r.playbooks).not.toContain('phone_lost');
    expect(r.playbooks.some((p) => p === 'upi_fraud' || p === 'general_unknown')).toBe(true);
    expect(r.text).toMatch(/Don't worry, we'll go step by step/);
  });

  it('2. "phone chori ho gaya kal bus mein" is a lost phone only (bus is not a booking scam)', () => {
    expect(ids('mera phone chori ho gaya kal bus mein')).toEqual(['phone_lost']);
  });

  it('3. "otp share kiya galti se" is only OTP shared', () => {
    expect(ids('otp share kiya galti se')).toEqual(['otp_shared']);
  });

  it('4. Telugu / Kannada "someone called, asked OTP, 10 thousand gone" is OTP shared or a fake bank call, with money lost', () => {
    for (const t of ['ఎవరో కాల్ చేసి OTP అడిగారు, 10 వేలు పోయాయి', 'ಯಾರೋ ಕರೆ ಮಾಡಿ OTP ಕೇಳಿದರು, ಹತ್ತು ಸಾವಿರ ಹೋಯಿತು']) {
      const got = ids(t);
      expect(got[0], t).toMatch(/^(otp_shared|fake_kyc_call)$/);
      expect(got, t).not.toContain('pin_asked_safe');
      expect(got, t).not.toContain('task_scam');
    }
  });

  it('5. "fake job task scam I paid 10000" does not add an online-shopping problem', () => {
    const got = ids('fake job task scam I paid 10000');
    expect(got).toContain('task_scam');
    expect(got).not.toContain('shopping_fraud');
  });

  it('6. hello / namaste / thank you get a short warm reply, not a list of safety steps', () => {
    for (const [t, lang] of [['hello', 'en'], ['namaste', 'hi'], ['hi', 'en']] as const) {
      const r = reply(say([t], lang));
      expect(r.playbooks, t).toEqual([]);
      expect(r.steps ?? [], t).toEqual([]);
      expect(r.text, t).toContain(talkText('greet', lang));
      expect(r.question, t).toBeTruthy();
    }
    const thanks = reply(say(['thank you']));
    expect(thanks.text).toContain(talkText('thanks', 'en'));
    expect(thanks.steps ?? []).toEqual([]);
    expect(thanks.question).toBeFalsy();
  });

  it('7. answers questions: what is UTR, will I get my money back, how do I call 1930', () => {
    const utr = reply(say(['what is UTR?']));
    expect(utr.text).toContain(talkText('utr', 'en'));
    expect(utr.playbooks).toEqual([]);

    const refund = reply(say(['will I get my money back?']));
    expect(refund.text).toContain(talkText('refund', 'en'));
    expect(refund.playbooks).not.toContain('wrong_transfer');
    expect(talkText('refund', 'en')).toMatch(/1930/);
    expect(talkText('refund', 'en')).toMatch(/no one can promise|no guarantee|not guaranteed/i);

    for (const q of ['how do I call 1930?', 'what is 1930']) {
      const r = reply(say([q]));
      expect(r.text, q).toContain(talkText('call1930', 'en'));
      expect(r.text, q).not.toMatch(/Noted: ₹1,930/);
    }
  });

  it('8. typo "mi phne stln yestrday" is a stolen phone', () => {
    expect(ids('mi phne stln yestrday')[0]).toBe('phone_lost');
  });
});

describe('small talk in every language', () => {
  const GREET: Record<Lang, string> = {
    en: 'hello', hi: 'namaste', te: 'నమస్కారం', kn: 'ನಮಸ್ಕಾರ', ta: 'வணக்கம்', ml: 'നമസ്കാരം',
    mr: 'नमस्कार', bn: 'নমস্কার', gu: 'નમસ્તે', pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', or: 'ନମସ୍କାର',
  };
  const THANKS: Record<Lang, string> = {
    en: 'thanks', hi: 'dhanyavaad', te: 'ధన్యవాదాలు', kn: 'ಧನ್ಯವಾದ', ta: 'நன்றி', ml: 'നന്ദി',
    mr: 'धन्यवाद', bn: 'ধন্যবাদ', gu: 'આભાર', pa: 'ਧੰਨਵਾਦ', or: 'ଧନ୍ୟବାଦ',
  };
  for (const l of LANGS) {
    it(`${l}: greeting and thanks are short and in the user's language`, () => {
      const g = reply(say([GREET[l]], l));
      expect(g.playbooks).toEqual([]);
      expect(g.text).toContain(talkText('greet', l));
      const t = reply(say([THANKS[l]], l));
      expect(t.playbooks).toEqual([]);
      expect(t.text).toContain(talkText('thanks', l));
    });
  }

  it('"thanks" after a money problem reminds them to call 1930, and keeps the problem', () => {
    const r = reply(say(['my money got debited 24999 from SBI just now', 'thanks']));
    expect(r.text).toContain(talkText('thanksMoney', 'en'));
    expect(r.playbooks).toContain('upi_fraud');
  });

  it('rudeness gets an apology and one question, not a playbook', () => {
    for (const [t, l] of [['you are useless, stupid bot', 'en'], ['bakwas app hai, kuch kaam ka nahi', 'hi']] as const) {
      const r = reply(say([t], l));
      expect(r.playbooks, t).toEqual([]);
      expect(r.text, t).toContain(talkText('abuse', l));
    }
  });
});

describe('questions people ask (FAQ), in many languages', () => {
  const cases: Array<[string, Lang, Parameters<typeof talkText>[0]]> = [
    ['UTR kya hota hai?', 'hi', 'utr'],
    ['UTR nahi mil raha', 'hi', 'utr'],
    ['UTR ante enti?', 'te', 'utr'],
    ['UTR na enna?', 'ta', 'utr'],
    ['kya mere paise wapas milenge?', 'hi', 'refund'],
    ['naa dabbulu tirigi vastaya?', 'te', 'refund'],
    ['nanna hana vapas sigutta?', 'kn', 'refund'],
    ['en panam thirumba kidaikkuma?', 'ta', 'refund'],
    ['എന്റെ പണം തിരികെ കിട്ടുമോ?', 'ml', 'refund'],
    ['माझे पैसे परत मिळतील का?', 'mr', 'refund'],
    ['আমার টাকা ফেরত পাব?', 'bn', 'refund'],
    ['મારા પૈસા પાછા મળશે?', 'gu', 'refund'],
    ['ਮੇਰੇ ਪੈਸੇ ਵਾਪਸ ਮਿਲਣਗੇ?', 'pa', 'refund'],
    ['ମୋ ଟଙ୍କା ଫେରସ୍ତ ମିଳିବ କି?', 'or', 'refund'],
    ['1930 kaise call karu?', 'hi', 'call1930'],
    ['1930 ki ela call cheyali?', 'te', 'call1930'],
    ['kya aap meri complaint file kar doge?', 'hi', 'notFiling'],
    ['can you file my complaint?', 'en', 'notFiling'],
    ['is this app from the government?', 'en', 'notFiling'],
    ['aap kaun ho?', 'hi', 'who'],
    ['நீங்கள் யார்?', 'ta', 'who'],
    ['are you a real person?', 'en', 'who'],
    ['can you give me the bank customer care number?', 'en', 'careNumber'],
    ['what is cybercrime.gov.in', 'en', 'portal'],
    ['should I go to the police station?', 'en', 'police'],
    ['is it safe to share OTP with bank?', 'en', 'otpSafe'],
  ];
  for (const [text, lang, faq] of cases) {
    it(`${lang}: "${text}" is answered (${faq}) without guessing a problem`, () => {
      const r = reply(say([text], lang));
      expect(r.text).toContain(talkText(faq, lang));
      expect(r.playbooks).toEqual([]);
    });
  }

  it('the answers name only official numbers and never ask for an OTP', () => {
    for (const l of LANGS) {
      for (const k of ['utr', 'refund', 'call1930', 'notFiling', 'who', 'careNumber', 'portal', 'police', 'otpSafe', 'greet', 'thanks', 'thanksMoney', 'abuse', 'paste', 'unsafe'] as const) {
        const t = talkText(k, l);
        expect(t.length, `${k}/${l}`).toBeGreaterThan(5);
        for (const n of t.match(/\d{3,}/g) ?? []) expect(['1930', '112', '1098', '181', '14416', '1915'], `${k}/${l}: ${n}`).toContain(n);
        expect(t, `${k}/${l}`).not.toMatch(/(?:tell|give|share|send) (?:me )?(?:your|the) (?:otp|pin|cvv|password)/i);
      }
    }
  });

  it('a question inside a story is answered and the story still gets its steps', () => {
    const r = reply(say(['5000 kat gaye mere khate se, kya paise wapas milenge?'], 'hi'));
    expect(r.playbooks).toContain('upi_fraud');
    expect(r.text).toContain(talkText('refund', 'hi'));
  });
});

describe('answers to the question we asked', () => {
  it('"yes" to "do you have the UTR?" asks them to paste the SMS', () => {
    let s = say(['my money got debited 24999 from SBI just now']);
    // walk forward until the UTR question is asked
    for (let i = 0; i < 6 && s.lastQ !== 'utr'; i++) s = respond(s, 'ok', 'en', NOW);
    expect(s.lastQ).toBe('utr');
    expect(reply(respond(s, 'yes', 'en', NOW)).text).toContain(talkText('paste', 'en'));
  });

  it('"no money taken" is read as an answer: no UPI-fraud steps, money question not asked again', () => {
    const s = say(['my phone was stolen', 'yes', 'no money taken']);
    const r = reply(s);
    expect(r.playbooks).toEqual(['phone_lost']);
    expect(r.text).toContain(talkText('moneyNo', 'en'));
    expect(r.question ?? '').not.toMatch(/money left your account/);
    const r2 = reply(say(['I clicked a link in sms about electricity bill', 'no money lost', 'ok']));
    expect(r2.playbooks).not.toContain('upi_fraud');
    expect(r2.question ?? '').not.toMatch(/money left your account/);
  });

  it('"no" to "are you safe?" brings 112 to the top; "no, I didn\'t pay" does not', () => {
    const unsafe = reply(say(['he is threatening to kill me', 'no I am not safe']));
    expect(unsafe.danger).toBe(true);
    expect(unsafe.text).toMatch(/112/);
    const paid = say(['ek ladki ne video call kiya aur ab video viral karne ki dhamki de rahi hai, 10000 maang rahi', 'haan'], 'hi');
    expect(paid.lastQ).toBe('safeNow');
    expect(reply(respond(paid, 'nahi maine paise nahi diye', 'hi', NOW)).danger).toBe(false);
  });

  it('"yes they are still on the call" tells them to cut the call', () => {
    const r = reply(say(['police video call digital arrest', 'yes they are still on the call']));
    expect(r.text).toContain(talkText('stillOn', 'en'));
  });

  it('"no I couldn\'t reach him" in a relative-in-trouble call warns not to send money', () => {
    const r = reply(say(['my son is in police custody, the caller says send 50000 now', "no I couldn't reach him"]));
    expect(r.playbooks).toEqual(['voice_clone_relative']);
    expect(r.text).toContain(talkText('relativeNo', 'en'));
  });

  it('readTalk: yes/no only count as the whole reply or its first word', () => {
    expect(readTalk('yes').yes).toBe(true);
    expect(readTalk('haan 5000 liya tha').yes).toBe(true);
    expect(readTalk('I said no to them but they took money').no).toBe(false);
    expect(readTalk('no money taken').noMoney).toBe(true);
  });
});

describe('classification fixes', () => {
  const cases: Array<[string, string, string[]?]> = [
    // extra languages: money taken, WhatsApp, lost phone, OTP
    ['என் கணக்கிலிருந்து 5000 ரூபாய் போய்விட்டது', 'upi_fraud'],
    ['എന്റെ അക്കൗണ്ടിൽ നിന്ന് 2000 രൂപ പോയി', 'upi_fraud'],
    ['ମୋ ଖାତାରୁ 8000 ଟଙ୍କା କଟିଗଲା', 'upi_fraud'],
    ['મારા ખાતામાંથી 6000 રૂપિયા કપાઈ ગયા', 'upi_fraud'],
    ['আমার হোয়াটসঅ্যাপ হ্যাক হয়ে গেছে', 'whatsapp_hacked'],
    ['എന്റെ വാട്സ്ആപ്പ് ഹാക്ക് ചെയ്തു', 'whatsapp_hacked'],
    ['माझा फोन चोरीला गेला', 'phone_lost'],
    ['મારો ફોન ચોરાઈ ગયો', 'phone_lost'],
    ['ମୋ ଫୋନ ହଜିଗଲା', 'phone_lost'],
    ['OTP sonnen, panam poyiduchu', 'otp_shared'],
    ['পুলিশ পরিচয় দিয়ে ভিডিও কলে ডিজিটাল অ্যারেস্ট বলছে', 'digital_arrest'],
    ['ଲୋନ ଆପ ଲୋକ ଧମକ ଦେଉଛନ୍ତି', 'loan_app_harassment'],
    // romanized / English stories that picked a wrong or extra problem
    ['nanna sim card work aagtilla, bank inda 20000 hoytu', 'sim_swap', ['fake_kyc_call']],
    ['my aadhaar was used to withdraw money without otp', 'aeps_fraud', ['investment_scam', 'otp_shared']],
    ['I did not get any OTP but money is gone', 'upi_fraud', ['otp_shared']],
    ['Hi I am Ramesh, someone took 50000 from my account through anydesk', 'remote_access'],
    ['my son is in police custody, the caller says send 50000 now', 'voice_clone_relative', ['fake_customer_care']],
    ['someone sent me money by mistake and wants it back', 'wrong_transfer', ['mule_account']],
    ['ek ladki ne video call kiya aur ab video viral karne ki dhamki de rahi hai, 10000 maang rahi', 'sextortion', ['otp_shared']],
  ];
  for (const [text, want, not = []] of cases) {
    it(`"${text}" -> ${want}`, () => {
      const got = ids(text);
      expect(got[0]).toBe(want);
      for (const n of not) expect(got).not.toContain(n);
    });
  }

  it('"thanks" / "no" in other scripts are not stories', () => {
    for (const t of ['நன்றி', 'না', 'ਨਹੀਂ', 'ଧନ୍ୟବାଦ']) expect(readTalk(t).pure, t).toBe(true);
  });

  it('a helpline number in a question is not noted as an amount', () => {
    const r = reply(say(['how do I call 1930']));
    expect(r.text).not.toMatch(/₹1,930/);
    expect(reply(say(['I sent ₹1930 to a fraudster'])).text).toMatch(/₹1,930/);
  });

  it('a pasted bank SMS adds details, not a fake-customer-care problem', () => {
    const r = reply(
      say([
        'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye',
        'Dear Customer, Rs.24999.00 debited from A/c XX1234 to VPA fraud@ybl. UPI Ref 412345678901',
      ]),
    );
    expect(r.playbooks).not.toContain('fake_customer_care');
    expect(r.text).toMatch(/412345678901/);
  });
});

describe('whole conversations stay safe', () => {
  const convs: Array<[Lang, string[]]> = [
    ['en', ['hi', 'my money got debited 24999 from SBI just now', 'yes', 'what is UTR?', 'thanks']],
    ['en', ['hello', "I don't know what happened", 'someone called me', 'no', 'will I get my money back?', 'how do I call 1930?', 'thank you']],
    ['hi', ['namaste', 'mere khate se 10000 kat gaye', 'haan', 'SBI', 'dhanyavaad']],
    ['te', ['naa phone poyindi', 'avunu phonepe undi', 'naa whatsapp hack ayyindi']],
    ['ta', ['bank la irundhu call vandhuchu, KYC update pannanum nu sonnanga, OTP sonnen', 'aama', 'SBI']],
    ['gu', ['મારો ફોન ચોરાઈ ગયો', 'હા', 'આભાર']],
    ['or', ['ନମସ୍କାର', 'ମୋ ଖାତାରୁ 8000 ଟଙ୍କା କଟିଗଲା', 'ହଁ']],
    ['en', ['ok', 'ok', 'ok', 'ok']],
  ];
  for (const [lang, msgs] of convs) {
    it(`${lang}: ${msgs[0]} ... never repeats a reply, invents a number or asks for an OTP`, () => {
      let s = initialAssist();
      const texts: string[] = [];
      for (const m of msgs) {
        s = respond(s, m, lang, NOW);
        texts.push(reply(s).text);
      }
      expect(new Set(texts).size).toBe(texts.length);
      for (const t of texts) {
        for (const n of t.replace(/412345678901|24[,]?999|10000|8000|10,000|8,000|24,999/g, '').match(/\b\d{3,}\b/g) ?? [])
          expect(['1930', '112', '1098', '181', '14416', '1915'], t).toContain(n);
        expect(t).not.toMatch(/(?:tell|give|share|send) (?:me )?(?:your|the) (?:otp|pin|cvv|password)/i);
      }
    });
  }
});
