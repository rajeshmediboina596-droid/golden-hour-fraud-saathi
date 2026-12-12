import type { FraudType } from '../types';

/**
 * Fraud type classification by keyword. Several can apply ("SBI call, shared OTP"),
 * so we return every tag plus the most specific one as the primary type.
 */

const CALL = /(?<![\p{L}])(?:call|called|calling|phone|kaal|kol|फोन|फ़ोन|कॉल|काल|ఫోన్|కాల్|కాల్‌|ಫೋನ್|ಕಾಲ್|ಕರೆ|కరె)/iu;
/** call / bank words in Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia (whole words: "কল" is not "কলকাতা") */
const CALL_EXTRA = new RegExp(
  String.raw`(?<![\p{L}\p{M}])(?:அழைப்பு|கால்|போன்|ஃபோன்|ഫോൺ|കോൾ|വിളിച്ചു|വിളി|कॉल|फोन|কল|ফোন|ફોન|કૉલ|કોલ|ਫ਼ੋਨ|ਫੋਨ|ਕਾਲ|ଫୋନ|କଲ)(?![\p{L}])`.normalize('NFC'),
  'iu',
);
const BANK_WORD = /(?<![\p{L}])(?:bank|banking|manager|बैंक|బ్యాంక్|బ్యాంకు|ಬ್ಯಾಂಕ್|ಬ್ಯಾಂಕಿನ|ಬ್ಯಾಂಕ್‌ನಿಂದ)|ke naam se|के नाम से|పేరుతో|ಹೆಸರಿನಲ್ಲಿ/iu;
const BANK_EXTRA = new RegExp(
  String.raw`வங்கி|பேங்க்|ബാങ്ക്|बँक|ব্যাংক|ব্যাঙ্ক|બેંક|ਬੈਂਕ|ବ୍ୟାଙ୍କ|மேனேஜர்|മാനേജർ|मॅनेजर|ম্যানেজার|મેનેજર|ਮੈਨੇਜਰ|ମ୍ୟାନେଜର`.normalize('NFC'),
  'u',
);

const RULES: Array<[FraudType, RegExp]> = [
  ['remote_access', /any\s*desk|anydesk|team\s*viewer|quick\s*support|rustdesk|airdroid|screen\s*shar|remote\s*app|app\s*(?:download|install)|एनीडेस्क|ऐप डाउनलोड|ఎనీడెస్క్|యాప్ డౌన్‌లోడ్|ಎನಿಡೆಸ್ಕ್|ಆ್ಯಪ್ ಡೌನ್‌ಲೋಡ್/iu],
  ['upi_collect', /collect\s*request|payment\s*request|request\s*(?:aaya|bheja|accept)|money\s*request|paise\s*milne|receive\s*(?:money|karne)|pin\s*(?:dala|daala|daalo|enter)|पिन\s*डाल|रिक्वेस्ट|కలెక్ట్\s*రిక్వెస్ట్|రిక్వెస్ట్|ಕಲೆಕ್ಟ್\s*ರಿಕ್ವೆಸ್ಟ್|ರಿಕ್ವೆಸ್ಟ್/iu],
  ['qr_scam', /(?<![\p{L}])qr|scan\s*(?:kiya|karo|code|ki)|scanned|क्यूआर|स्कैन|క్యూఆర్|స్కాన్|ಕ್ಯೂಆರ್|ಸ್ಕ್ಯಾನ್/iu],
  ['investment_scam', /invest|trading|stock|crypto|bitcoin|task|telegram|part[\s-]*time|double\s*(?:money|paisa)|high\s*return|youtube\s*(?:like|video)|निवेश|टास्क|ट्रेडिंग|పెట్టుబడి|టాస్క్|ట్రేడింగ్|ಹೂಡಿಕೆ|ಟಾಸ್ಕ್|ಟ್ರೇಡಿಂಗ್/iu],
  ['lottery_job', /lottery|lucky\s*draw|prize|inaam|kbc|job|naukri|work\s*from\s*home|लॉटरी|इनाम|नौकरी|లాటరీ|బహుమతి|ఉద్యోగం|ಲಾಟರಿ|ಬಹುಮಾನ|ಉದ್ಯೋಗ|ಕೆಲಸ\s*ಕೊಡ/iu],
  ['phishing_link', new RegExp(String.raw`(?<![\p{L}])link|लिंक|లింక్|ಲಿಂಕ್|லிங்க்|ലിങ്ക്|লিংক|লিঙ্ক|લિંક|ਲਿੰਕ|ଲିଙ୍କ|click\s*kiya|clicked|website|apk|https?:\/\/`.normalize('NFC'), 'iu')],
  ['fake_customer_care', /customer\s*care|customer\s*service|customer\s*support|helpline\s*number|refund|कस्टमर\s*केयर|रिफंड|కస్టమర్\s*కేర్|రీఫండ్|ಕಸ್ಟಮರ್\s*ಕೇರ್|ರೀಫಂಡ್/iu],
  ['fake_bank_call', /kyc|केवाईसी|కేవైసీ|ಕೆವೈಸಿ|card\s*block|account\s*block|khata\s*band|खाता\s*बंद|अकाउंट\s*ब्लॉक|ఖాతా\s*బ్లాక్|ಖಾತೆ\s*ಬ್ಲಾಕ್|aadhaar\s*link|pan\s*(?:card\s*)?(?:update|link)/iu],
  ['otp_shared', new RegExp(String.raw`(?<![\p{L}])otp|o\.t\.p|o t p|one\s*time\s*password|ओटीपी|ओ टी पी|ఓటీపీ|ఓటిపి|ఒటిపి|ಒಟಿಪಿ|ಓಟಿಪಿ|ஓடிபி|ஓ.டி.பி|ഒടിപി|ഒ.ടി.പി|ওটিপি|ઓટીપી|ਓਟੀਪੀ|ଓଟିପି|code\s*(?:bataya|diya|share)|कोड\s*बताया`.normalize('NFC'), 'iu')],
];

export interface FraudMatch {
  primary: FraudType;
  tags: FraudType[];
}

export function findFraudType(text: string, bankMentioned: boolean): FraudMatch | undefined {
  const tags: FraudType[] = [];
  for (const [type, re] of RULES) {
    if (re.test(text)) tags.push(type);
  }
  if (!tags.includes('fake_bank_call') && (CALL.test(text) || CALL_EXTRA.test(text)) && (bankMentioned || BANK_WORD.test(text) || BANK_EXTRA.test(text))) {
    tags.push('fake_bank_call');
  }
  if (tags.length === 0) return undefined;
  // primary = the most specific scheme; RULES order is the priority, fake bank call outranks plain OTP
  const order: FraudType[] = [
    'remote_access', 'upi_collect', 'qr_scam', 'investment_scam', 'lottery_job', 'fake_customer_care',
    'fake_bank_call', 'phishing_link', 'otp_shared',
  ];
  const primary = order.find((t) => tags.includes(t))!;
  return { primary, tags: order.filter((t) => tags.includes(t)) };
}

/** Words for answering "what kind of fraud?" with chips or short replies. */
export function fraudTypeFromAnswer(text: string): FraudType | undefined {
  const m = findFraudType(text, false);
  if (m) return m.primary;
  if (/other|else|kuch aur|dusra|कुछ और|अन्य|ఇతర|వేరే|ಬೇರೆ|ಇತರ/iu.test(text)) return 'other';
  return undefined;
}
