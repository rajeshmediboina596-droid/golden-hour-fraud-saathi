import type { Fields } from '../lib/types';

/** Fixed "now" for all fixtures: 27 Nov 2026, 2:30 PM local time. */
export const NOW = new Date(2026, 10, 27, 14, 30, 0);

export interface Expect {
  amount?: number;
  bank?: string;
  fraudType?: Fields['fraudType'];
  fraudsterPhone?: string;
  fraudsterUpi?: string;
  utr?: string;
  time?: string;
  accountLast4?: string;
  payeeName?: string;
  masked?: number;
}

export interface Utterance {
  lang: 'hi' | 'te' | 'kn' | 'en' | 'hinglish';
  text: string;
  expect: Expect;
}

export const UTTERANCES: Utterance[] = [
  // ---- Hindi / Hinglish ----
  {
    lang: 'hinglish',
    text: 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.',
    expect: { amount: 24999, bank: 'SBI', fraudType: 'fake_bank_call', time: 'Just now (around 2:30 PM)' },
  },
  {
    lang: 'hi',
    text: 'मेरे SBI खाते से ₹25000 कट गए, अभी एक फोन आया था',
    expect: { amount: 25000, bank: 'SBI', fraudType: 'fake_bank_call', time: 'Just now (around 2:30 PM)' },
  },
  { lang: 'hi', text: 'पच्चीस हज़ार रुपये कट गए', expect: { amount: 25000 } },
  {
    lang: 'hinglish',
    text: 'Rs. 25,000 debit ho gaye HDFC account se 10 minutes ago',
    expect: { amount: 25000, bank: 'HDFC', time: 'About 10 minutes ago (around 2:20 PM)' },
  },
  {
    lang: 'hinglish',
    text: '1.5 lakh transfer ho gaye Axis bank se, kal raat',
    expect: { amount: 150000, bank: 'AXIS', time: 'Yesterday night' },
  },
  {
    lang: 'hinglish',
    text: 'ek lakh rupaye nikal gaye PNB se aaj subah 10:30 baje',
    expect: { amount: 100000, bank: 'PNB', time: 'Today, 10:30 AM' },
  },
  { lang: 'hinglish', text: 'pachees hazaar gaye', expect: { amount: 25000 } },
  { lang: 'hinglish', text: 'do hazaar paanch sau rupaye', expect: { amount: 2500 } },
  {
    lang: 'hinglish',
    text: 'unka UPI ID tha fraud123 at the rate oksbi',
    expect: { fraudsterUpi: 'fraud123@oksbi' },
  },
  { lang: 'hinglish', text: 'jis number se call aaya wo 98765 43210 tha', expect: { fraudsterPhone: '9876543210' } },
  {
    lang: 'hinglish',
    text: '+91-9123456780 se phone aaya tha SBI manager bolke',
    expect: { fraudsterPhone: '9123456780', bank: 'SBI', fraudType: 'fake_bank_call' },
  },
  { lang: 'hinglish', text: 'UTR hai 6 3 3 1 1 2 3 4 5 6 7 8', expect: { utr: '633112345678' } },
  { lang: 'hinglish', text: 'Ref No: 633198765432 hai', expect: { utr: '633198765432' } },
  {
    lang: 'hinglish',
    text: 'fraudster ka number 9988776655 aur UTR 633155554444',
    expect: { fraudsterPhone: '9988776655', utr: '633155554444' },
  },
  {
    lang: 'hinglish',
    text: 'OLX pe buyer ne QR code bheja, scan kiya to 12000 kat gaye',
    expect: { amount: 12000, fraudType: 'qr_scam' },
  },
  {
    lang: 'hinglish',
    text: 'customer care wale ne AnyDesk download karwaya aur 45,000 nikal liye',
    expect: { amount: 45000, fraudType: 'remote_access' },
  },
  {
    lang: 'hinglish',
    text: 'Telegram par task ke naam pe 2 lakh invest karwaye',
    expect: { amount: 200000, fraudType: 'investment_scam' },
  },
  { lang: 'hinglish', text: 'KBC lottery ke naam pe 15000 rupaye bheje', expect: { amount: 15000, fraudType: 'lottery_job' } },
  {
    lang: 'hinglish',
    text: 'SMS me link aaya, click kiya, 9,999 debit ho gaye',
    expect: { amount: 9999, fraudType: 'phishing_link' },
  },
  {
    lang: 'hinglish',
    text: 'paise milne ke liye PIN dala aur 3000 chale gaye',
    expect: { amount: 3000, fraudType: 'upi_collect' },
  },
  {
    lang: 'hinglish',
    text: '2 ghante pehle Bank of Baroda se 7500 rupaye gaye',
    expect: { amount: 7500, bank: 'BOB', time: 'About 2 hours ago (around 12:30 PM)' },
  },
  {
    lang: 'hinglish',
    text: 'kal shaam 6 baje Union Bank se 30 hazaar gaye',
    expect: { amount: 30000, bank: 'UNION', time: 'Yesterday, 6:00 PM' },
  },
  {
    lang: 'hinglish',
    text: '27/11 ko 11:45 am pe IndusInd account se 50000 gaye',
    expect: { amount: 50000, bank: 'INDUSIND', time: 'Today, 11:45 AM' },
  },
  { lang: 'hinglish', text: 'Yes Bank se Rs 999 cut', expect: { amount: 999, bank: 'YES' } },
  { lang: 'hinglish', text: 'IDBI mein se 1,20,000 gaye', expect: { amount: 120000, bank: 'IDBI' } },
  {
    lang: 'hinglish',
    text: 'S B I wale bol rahe the card block ho jayega',
    expect: { bank: 'SBI', fraudType: 'fake_bank_call' },
  },
  { lang: 'hi', text: 'मेरे खाते से ₹१२,५०० कट गए', expect: { amount: 12500 } },
  { lang: 'hinglish', text: 'abhi abhi 499 rupaye gaye', expect: { amount: 499, time: 'Just now (around 2:30 PM)' } },
  {
    lang: 'hinglish',
    text: 'OTP 482913 bataya aur 24999 kat gaye',
    expect: { amount: 24999, fraudType: 'otp_shared', masked: 1 },
  },
  {
    lang: 'hinglish',
    text: 'card number 4111 1111 1111 1111 bataya, 10000 gaye',
    expect: { amount: 10000, masked: 1 },
  },
  { lang: 'hinglish', text: 'Mera PIN 1234 tha', expect: { masked: 1 } },

  // ---- English ----
  {
    lang: 'en',
    text: 'twenty five thousand rupees gone from my ICICI account, someone called saying KYC update',
    expect: { amount: 25000, bank: 'ICICI', fraudType: 'fake_bank_call' },
  },
  {
    lang: 'en',
    text: 'I paid to ramesh.kumar@ybl 5000 rupees, he said it was for a refund',
    expect: { amount: 5000, fraudsterUpi: 'ramesh.kumar@ybl', fraudType: 'fake_customer_care' },
  },
  {
    lang: 'en',
    text: 'number nine eight seven six five four three two one zero',
    expect: { fraudsterPhone: '9876543210' },
  },
  { lang: 'en', text: 'UTR number 633112345678', expect: { utr: '633112345678' } },
  { lang: 'en', text: 'UPI Ref 633100011122', expect: { utr: '633100011122' } },
  { lang: 'en', text: 'NEFT reference SBIN526331123456 it was', expect: { utr: 'SBIN526331123456' } },
  {
    lang: 'en',
    text: 'Someone called pretending to be from Kotak, asked me to share OTP, 18,500 debited just now',
    expect: { amount: 18500, bank: 'KOTAK', fraudType: 'fake_bank_call', time: 'Just now (around 2:30 PM)' },
  },
  { lang: 'en', text: 'State Bank of India se 5000 rupees', expect: { amount: 5000, bank: 'SBI' } },
  { lang: 'en', text: 'Bank of India account se 5000 rupees', expect: { amount: 5000, bank: 'BOI' } },
  { lang: 'en', text: 'Indian Bank account se 4000 rupees gaye', expect: { amount: 4000, bank: 'INDIAN' } },
  { lang: 'en', text: 'Paytm Payments Bank se 2500 rupees', expect: { amount: 2500, bank: 'PAYTM' } },
  { lang: 'en', text: 'India Post Payments Bank khate se 1500 rupaye', expect: { amount: 1500, bank: 'IPPB' } },
  { lang: 'en', text: 'no, it was 25,000', expect: { amount: 25000 } },
  {
    lang: 'en',
    text: 'I called the Swiggy customer care number for a refund',
    expect: { fraudType: 'fake_customer_care' },
  },

  // ---- Telugu ----
  {
    lang: 'te',
    text: 'ఇప్పుడే SBI నుండి కాల్ వచ్చింది, OTP చెప్పాను, నా ఖాతా నుండి ఇరవై ఐదు వేలు పోయాయి',
    expect: { amount: 25000, bank: 'SBI', fraudType: 'fake_bank_call', time: 'Just now (around 2:30 PM)' },
  },
  { lang: 'te', text: '25 vela rupayalu poyayi canara bank nundi', expect: { amount: 25000, bank: 'CANARA' } },
  { lang: 'te', text: 'ఇరవై ఐదు వేలు', expect: { amount: 25000 } },
  {
    lang: 'te',
    text: 'నిన్న రాత్రి HDFC నుండి 8000 రూపాయలు పోయాయి',
    expect: { amount: 8000, bank: 'HDFC', time: 'Yesterday night' },
  },
  {
    lang: 'te',
    text: 'స్టేట్ బ్యాంక్ పేరుతో ఫోన్ వచ్చింది, లక్ష రూపాయలు పోయాయి',
    expect: { amount: 100000, bank: 'SBI', fraudType: 'fake_bank_call' },
  },

  // ---- Kannada ----
  {
    lang: 'kn',
    text: 'ಈಗ ತಾನೇ ಬ್ಯಾಂಕ್‌ನಿಂದ ಕರೆ ಬಂತು, OTP ಹೇಳಿದೆ, ಕೆನರಾ ಖಾತೆಯಿಂದ ಇಪ್ಪತ್ತೈದು ಸಾವಿರ ಹೋಯಿತು',
    expect: { amount: 25000, bank: 'CANARA', fraudType: 'fake_bank_call', time: 'Just now (around 2:30 PM)' },
  },
  { lang: 'kn', text: '25 saavira rupayi hogide, HDFC', expect: { amount: 25000, bank: 'HDFC' } },
  { lang: 'kn', text: 'ಇಪ್ಪತ್ತೈದು ಸಾವಿರ ರೂಪಾಯಿ', expect: { amount: 25000 } },
  {
    lang: 'kn',
    text: '10 ನಿಮಿಷದ ಹಿಂದೆ ಐಸಿಐಸಿಐ ಖಾತೆಯಿಂದ 5000 ರೂಪಾಯಿ ಕಟ್ ಆಯಿತು',
    expect: { amount: 5000, bank: 'ICICI', time: 'About 10 minutes ago (around 2:20 PM)' },
  },
  {
    lang: 'kn',
    text: 'ನಿನ್ನೆ ಸಂಜೆ ಎಸ್‌ಬಿಐ ಖಾತೆಯಿಂದ ಹತ್ತು ಸಾವಿರ ಹೋಯಿತು',
    expect: { amount: 10000, bank: 'SBI', time: 'Yesterday evening' },
  },
];

export interface SmsFixture {
  bank: string;
  text: string;
  expect: Expect;
}

export const SMS: SmsFixture[] = [
  {
    bank: 'HDFC',
    text: 'Rs.24999.00 debited from a/c **1234 on 27-11-26 to VPA fraudster@ybl (UPI Ref No 633112345678). Not you? Call 18002586161/SMS BLOCK UPI to 7308080808 -HDFC Bank',
    expect: { amount: 24999, bank: 'HDFC', accountLast4: '1234', utr: '633112345678', fraudsterUpi: 'fraudster@ybl', time: '27 Nov 2026' },
  },
  {
    bank: 'SBI',
    text: 'Dear UPI user A/C X1234 debited by 24999.0 on date 27Nov26 trf to RAHUL KUMAR Refno 633112345678. If not u? call 1800111109. -SBI',
    expect: { amount: 24999, bank: 'SBI', accountLast4: '1234', utr: '633112345678', time: '27 Nov 2026', payeeName: 'RAHUL KUMAR' },
  },
  {
    bank: 'ICICI',
    text: 'ICICI Bank Acct XX234 debited for Rs 24,999.00 on 27-Nov-26; fraud.pay@okaxis credited. UPI:633112345678. Call 18002662 for dispute. SMS BLOCK 234 to 9215676766.',
    expect: { amount: 24999, bank: 'ICICI', accountLast4: '234', utr: '633112345678', fraudsterUpi: 'fraud.pay@okaxis', time: '27 Nov 2026' },
  },
  {
    bank: 'AXIS',
    text: 'INR 24999.00 debited A/c no. XX1234 27-11-26 14:05:11 UPI/P2A/633112345678/RAHUL Not you? SMS BLOCKUPI Cust ID to 919951860002 Axis Bank',
    expect: { amount: 24999, bank: 'AXIS', accountLast4: '1234', utr: '633112345678', time: '27 Nov 2026, 2:05 PM', payeeName: 'RAHUL' },
  },
  {
    bank: 'KOTAK',
    text: 'Sent Rs.24999.00 from Kotak Bank AC X1234 to fraudster@ybl on 27-11-26.UPI Ref 633112345678. Not you, https://kotak.com/fraud',
    expect: { amount: 24999, bank: 'KOTAK', accountLast4: '1234', utr: '633112345678', fraudsterUpi: 'fraudster@ybl', time: '27 Nov 2026' },
  },
  {
    bank: 'PNB',
    text: 'Your A/c XX5678 is debited with INR 15,000.00 on 27-11-2026 14:10 for UPI txn to scam@paytm. UPI Ref no 633177778888. Avl Bal INR 2,345.00 -PNB',
    expect: { amount: 15000, bank: 'PNB', accountLast4: '5678', utr: '633177778888', fraudsterUpi: 'scam@paytm', time: '27 Nov 2026, 2:10 PM' },
  },
  {
    bank: 'BOB',
    text: 'Rs.5000.00 transferred from A/c ...4321 to:VPA cheat@okhdfcbank. Total Bal:Rs.1200.00CR. Avlbl Amt:Rs.1200.00(27-11-2026 14:20:00) Ref:633199990000 - Bank of Baroda',
    expect: { amount: 5000, bank: 'BOB', accountLast4: '4321', utr: '633199990000', fraudsterUpi: 'cheat@okhdfcbank', time: '27 Nov 2026, 2:20 PM' },
  },
  {
    bank: 'CANARA',
    text: 'An amount of INR 7,500.00 has been DEBITED to your account XXX890 on 27/11/2026 towards UPI/633122223333. Total Avail.bal INR 1,000.00. - Canara Bank',
    expect: { amount: 7500, bank: 'CANARA', accountLast4: '890', utr: '633122223333', time: '27 Nov 2026' },
  },
  {
    bank: 'UNION',
    text: 'A/c *9012 Debited for Rs:2000.00 on 27-11-2026 14:15:30 by Mob Bk ref no 633144445555 Avl Bal Rs:500.00.If not you, Call 1800222243 -Union Bank of India',
    expect: { amount: 2000, bank: 'UNION', accountLast4: '9012', utr: '633144445555', time: '27 Nov 2026, 2:15 PM' },
  },
  {
    bank: 'SBI-IMPS',
    text: 'Your a/c no. XXXXXXXX3456 is debited for Rs.49,999.00 on 27-11-26 and credited to a/c no. XXXXXXXX7788 (IMPS Ref no 633166667777). -SBI',
    expect: { amount: 49999, bank: 'SBI', accountLast4: '3456', utr: '633166667777', time: '27 Nov 2026' },
  },
  {
    bank: 'PAYTM',
    text: 'Rs 1,299 sent to merchant@paytm from Paytm Payments Bank a/c ending 6789. UPI Ref: 633188889999 on 27 Nov 2026, 01:55 PM',
    expect: { amount: 1299, bank: 'PAYTM', accountLast4: '6789', utr: '633188889999', fraudsterUpi: 'merchant@paytm', time: '27 Nov 2026, 1:55 PM' },
  },
  {
    bank: 'IPPB',
    text: 'IPPB: Rs.3,000 debited from A/C XX2233 on 27/11/26. UPI Ref 633100001111. Not you? Call 155299',
    expect: { amount: 3000, bank: 'IPPB', accountLast4: '2233', utr: '633100001111', time: '27 Nov 2026' },
  },
];
