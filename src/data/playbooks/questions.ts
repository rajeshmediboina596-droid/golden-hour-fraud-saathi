/**
 * Short follow-up questions, one asked per reply. `skipIf` names a detail that, once known from
 * what the person said, makes the question pointless (we never ask for something we already have).
 * No question ever asks for an OTP, PIN, CVV or password.
 */
import { getLocale } from '../../locales';
import { isCoreLang, type CoreLang, type Lang } from '../../lib/types';
import type { DetailKey } from '../../lib/assist/details';

type Row = { skipIf?: DetailKey[]; t: [string, string, string, string] }; // en, hi, te, kn

const Q = {
  moneyLost: { skipIf: ['amount'], t: ['Has any money left your account yet? If yes, how much?', 'क्या आपके खाते से कोई पैसा कटा है? अगर हाँ, तो कितना?', 'మీ ఖాతా నుంచి డబ్బు ఏమైనా పోయిందా? పోతే ఎంత?', 'ನಿಮ್ಮ ಖಾತೆಯಿಂದ ಹಣ ಏನಾದರೂ ಹೋಗಿದೆಯೇ? ಹೋಗಿದ್ದರೆ ಎಷ್ಟು?'] },
  when: { skipIf: ['time'], t: ['When did this happen: just now, or earlier?', 'यह कब हुआ: अभी-अभी, या पहले?', 'ఇది ఎప్పుడు జరిగింది: ఇప్పుడే, లేక ముందే?', 'ಇದು ಯಾವಾಗ ಆಯಿತು: ಈಗಷ್ಟೇ, ಅಥವಾ ಮೊದಲೇ?'] },
  whichBank: { skipIf: ['bank'], t: ['Which bank is your account with?', 'आपका खाता किस बैंक में है?', 'మీ ఖాతా ఏ బ్యాంక్‌లో ఉంది?', 'ನಿಮ್ಮ ಖಾತೆ ಯಾವ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿದೆ?'] },
  sharedCode: { skipIf: ['otp'], t: ['Did you share any code or install any app because they asked? (Don\'t tell me the code itself.)', 'क्या उनके कहने पर आपने कोई कोड बताया या कोई ऐप इंस्टॉल किया? (कोड मुझे न बताएँ।)', 'వాళ్లు అడిగితే మీరు ఏదైనా కోడ్ చెప్పారా, లేదా యాప్ ఇన్‌స్టాల్ చేశారా? (కోడ్ నాకు చెప్పకండి.)', 'ಅವರು ಕೇಳಿದಂತೆ ನೀವು ಯಾವುದಾದರೂ ಕೋಡ್ ಹೇಳಿದಿರಾ ಅಥವಾ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದಿರಾ? (ಕೋಡ್ ನನಗೆ ಹೇಳಬೇಡಿ.)'] },
  stillInTouch: { t: ['Are they still on the call or messaging you right now?', 'क्या वे अभी भी कॉल पर हैं या आपको मैसेज कर रहे हैं?', 'వాళ్లు ఇంకా కాల్‌లో ఉన్నారా, లేదా మెసేజ్ చేస్తున్నారా?', 'ಅವರು ಇನ್ನೂ ಕರೆಯಲ್ಲಿದ್ದಾರಾ ಅಥವಾ ಸಂದೇಶ ಕಳುಹಿಸುತ್ತಿದ್ದಾರಾ?'] },
  whichApp: { skipIf: ['app'], t: ['Which app was it: WhatsApp, Instagram, Facebook, Telegram or something else?', 'कौन सा ऐप था: WhatsApp, Instagram, Facebook, Telegram या कोई और?', 'ఏ యాప్: WhatsApp, Instagram, Facebook, Telegram లేక వేరేదా?', 'ಯಾವ ಆ್ಯಪ್: WhatsApp, Instagram, Facebook, Telegram ಅಥವಾ ಬೇರೆ?'] },
  safeNow: { t: ['Are you safe right now? Is anyone threatening you in person?', 'क्या आप अभी सुरक्षित हैं? क्या कोई आपको सामने से धमका रहा है?', 'మీరు ఇప్పుడు సురక్షితంగా ఉన్నారా? ఎవరైనా నేరుగా బెదిరిస్తున్నారా?', 'ನೀವು ಈಗ ಸುರಕ್ಷಿತವಾಗಿದ್ದೀರಾ? ಯಾರಾದರೂ ನೇರವಾಗಿ ಬೆದರಿಸುತ್ತಿದ್ದಾರಾ?'] },
  upiOnPhone: { t: ['Were UPI or bank apps set up on that phone?', 'क्या उस फ़ोन में UPI या बैंक ऐप थे?', 'ఆ ఫోన్‌లో UPI లేదా బ్యాంక్ యాప్‌లు ఉన్నాయా?', 'ಆ ಫೋನ್‌ನಲ್ಲಿ UPI ಅಥವಾ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ಗಳಿದ್ದವೇ?'] },
  utr: { skipIf: ['utr'], t: ['Do you have the bank SMS with the transaction ID (UTR)? You can paste it here.', 'क्या आपके पास ट्रांज़ैक्शन ID (UTR) वाला बैंक SMS है? आप उसे यहाँ पेस्ट कर सकते हैं।', 'ట్రాన్సాక్షన్ ID (UTR) ఉన్న బ్యాంక్ SMS మీ దగ్గర ఉందా? ఇక్కడ పేస్ట్ చేయవచ్చు.', 'ವಹಿವಾಟು ID (UTR) ಇರುವ ಬ್ಯಾಂಕ್ SMS ನಿಮ್ಮ ಬಳಿ ಇದೆಯೇ? ಇಲ್ಲಿ ಪೇಸ್ಟ್ ಮಾಡಬಹುದು.'] },
  paidHow: { t: ['How did you pay: UPI, card, or bank transfer?', 'आपने कैसे भुगतान किया: UPI, कार्ड या बैंक ट्रांसफ़र?', 'మీరు ఎలా చెల్లించారు: UPI, కార్డ్, లేక బ్యాంక్ ట్రాన్స్‌ఫర్?', 'ನೀವು ಹೇಗೆ ಪಾವತಿಸಿದಿರಿ: UPI, ಕಾರ್ಡ್ ಅಥವಾ ಬ್ಯಾಂಕ್ ವರ್ಗಾವಣೆ?'] },
  whatHappened: { t: ['In one line, what happened: a call, a message, a link, an app, or money missing?', 'एक लाइन में बताइए क्या हुआ: कॉल, मैसेज, लिंक, ऐप, या पैसे गायब?', 'ఒక్క మాటలో ఏం జరిగింది: కాల్, మెసేజ్, లింక్, యాప్, లేక డబ్బు పోయిందా?', 'ಒಂದೇ ಸಾಲಿನಲ್ಲಿ ಏನಾಯಿತು: ಕರೆ, ಸಂದೇಶ, ಲಿಂಕ್, ಆ್ಯಪ್, ಅಥವಾ ಹಣ ಕಾಣೆ?'] },
  lockedOut: { t: ['Can you still log in, or are you locked out?', 'क्या आप अभी भी लॉग इन कर पा रहे हैं, या अकाउंट से बाहर हो गए हैं?', 'మీరు ఇంకా లాగిన్ అవ్వగలుగుతున్నారా, లేక అకౌంట్ నుంచి బయటకు వచ్చేశారా?', 'ನೀವು ಇನ್ನೂ ಲಾಗಿನ್ ಆಗಬಹುದೇ, ಅಥವಾ ಖಾತೆಯಿಂದ ಹೊರಗುಳಿದಿದ್ದೀರಾ?'] },
  threatMaterial: { t: ['Are they threatening to share a photo or video, or to come to you?', 'क्या वे कोई फ़ोटो या वीडियो फैलाने, या आपके पास आने की धमकी दे रहे हैं?', 'వాళ్లు ఫోటో లేదా వీడియో షేర్ చేస్తామని, లేదా మీ దగ్గరకు వస్తామని బెదిరిస్తున్నారా?', 'ಅವರು ಫೋಟೋ ಅಥವಾ ವಿಡಿಯೋ ಹಂಚುವುದಾಗಿ, ಅಥವಾ ನಿಮ್ಮ ಬಳಿ ಬರುವುದಾಗಿ ಬೆದರಿಸುತ್ತಿದ್ದಾರಾ?'] },
  loanTaken: { t: ['Did you actually take a loan from that app, and how much have you repaid?', 'क्या आपने सच में उस ऐप से लोन लिया था, और कितना चुका दिया है?', 'ఆ యాప్ నుంచి నిజంగా లోన్ తీసుకున్నారా, ఎంత తిరిగి కట్టారు?', 'ಆ ಆ್ಯಪ್‌ನಿಂದ ನಿಜವಾಗಿ ಸಾಲ ಪಡೆದಿದ್ದೀರಾ, ಎಷ್ಟು ಮರುಪಾವತಿಸಿದ್ದೀರಿ?'] },
  clickedOrInstalled: { t: ['Did you open a link or install an app they sent?', 'क्या आपने उनका भेजा कोई लिंक खोला या ऐप इंस्टॉल किया?', 'వాళ్లు పంపిన లింక్ ఓపెన్ చేశారా, లేదా యాప్ ఇన్‌స్టాల్ చేశారా?', 'ಅವರು ಕಳುಹಿಸಿದ ಲಿಂಕ್ ತೆರೆದಿರಾ ಅಥವಾ ಆ್ಯಪ್ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದಿರಾ?'] },
  whoClaimed: { t: ['Who did they say they were: bank, police, courier, company, or a relative?', 'उन्होंने खुद को कौन बताया: बैंक, पुलिस, कूरियर, कंपनी, या कोई रिश्तेदार?', 'వాళ్లు తమని ఎవరని చెప్పారు: బ్యాంక్, పోలీస్, కొరియర్, కంపెనీ, లేక బంధువు?', 'ಅವರು ತಮ್ಮನ್ನು ಯಾರು ಎಂದು ಹೇಳಿದರು: ಬ್ಯಾಂಕ್, ಪೊಲೀಸ್, ಕೊರಿಯರ್, ಕಂಪನಿ, ಅಥವಾ ಸಂಬಂಧಿ?'] },
  cardWithYou: { t: ['Is the card still with you?', 'क्या कार्ड अभी भी आपके पास है?', 'కార్డ్ ఇంకా మీ దగ్గరే ఉందా?', 'ಕಾರ್ಡ್ ಇನ್ನೂ ನಿಮ್ಮ ಬಳಿಯೇ ಇದೆಯೇ?'] },
  simDead: { t: ['Did your SIM suddenly show "No service" or "SIM not registered"?', 'क्या आपकी SIM में अचानक "No service" या "SIM not registered" आया?', 'మీ SIM లో అకస్మాత్తుగా "No service" లేదా "SIM not registered" వచ్చిందా?', 'ನಿಮ್ಮ SIM ನಲ್ಲಿ ಇದ್ದಕ್ಕಿದ್ದಂತೆ "No service" ಅಥವಾ "SIM not registered" ಬಂತೆ?'] },
  childContact: { t: ['Is the stranger still in contact with the child, and on which app?', 'क्या वह अजनबी अभी भी बच्चे के संपर्क में है, और किस ऐप पर?', 'ఆ అపరిచితుడు ఇంకా పిల్లలతో టచ్‌లో ఉన్నాడా, ఏ యాప్‌లో?', 'ಆ ಅಪರಿಚಿತರು ಇನ್ನೂ ಮಗುವಿನ ಸಂಪರ್ಕದಲ್ಲಿದ್ದಾರಾ, ಯಾವ ಆ್ಯಪ್‌ನಲ್ಲಿ?'] },
  whereSeen: { t: ['Where did you find it: a website, an Instagram / Facebook ad, or a Telegram / WhatsApp group?', 'यह आपको कहाँ मिला: वेबसाइट, Instagram / Facebook विज्ञापन, या Telegram / WhatsApp ग्रुप?', 'ఇది మీకు ఎక్కడ కనిపించింది: వెబ్‌సైట్, Instagram / Facebook ప్రకటన, లేక Telegram / WhatsApp గ్రూప్?', 'ಇದು ನಿಮಗೆ ಎಲ್ಲಿ ಸಿಕ್ಕಿತು: ವೆಬ್‌ಸೈಟ್, Instagram / Facebook ಜಾಹೀರಾತು, ಅಥವಾ Telegram / WhatsApp ಗುಂಪು?'] },
  investedTotal: { skipIf: ['amount'], t: ['How much have you put in so far, and are they asking for more?', 'अब तक कितना पैसा लगाया है, और क्या वे और माँग रहे हैं?', 'ఇప్పటి వరకు ఎంత పెట్టారు, వాళ్లు ఇంకా అడుగుతున్నారా?', 'ಇಲ್ಲಿಯವರೆಗೆ ಎಷ್ಟು ಹಾಕಿದ್ದೀರಿ, ಅವರು ಇನ್ನೂ ಕೇಳುತ್ತಿದ್ದಾರಾ?'] },
  relativeReached: { t: ['Have you managed to speak to your relative directly on their own number?', 'क्या आपकी अपने रिश्तेदार से उनके अपने नंबर पर सीधे बात हो पाई?', 'మీ బంధువుతో వాళ్ల సొంత నంబర్‌లో నేరుగా మాట్లాడగలిగారా?', 'ನಿಮ್ಮ ಸಂಬಂಧಿಯೊಂದಿಗೆ ಅವರ ಸ್ವಂತ ಸಂಖ್ಯೆಯಲ್ಲಿ ನೇರವಾಗಿ ಮಾತಾಡಲು ಸಾಧ್ಯವಾಯಿತೇ?'] },
  frozenWho: { t: ['Did the bank tell you which police station or cyber cell put the hold?', 'क्या बैंक ने बताया कि किस पुलिस स्टेशन या साइबर सेल ने रोक लगाई?', 'ఏ పోలీస్ స్టేషన్ లేదా సైబర్ సెల్ హోల్డ్ పెట్టిందో బ్యాంక్ చెప్పిందా?', 'ಯಾವ ಪೊಲೀಸ್ ಠಾಣೆ ಅಥವಾ ಸೈಬರ್ ಸೆಲ್ ತಡೆ ಹಾಕಿದೆ ಎಂದು ಬ್ಯಾಂಕ್ ಹೇಳಿತೇ?'] },
  pasteMessage: { t: ['Can you paste the message here? (Any OTP in it will be hidden.)', 'क्या आप वह मैसेज यहाँ पेस्ट कर सकते हैं? (उसमें कोई OTP होगा तो छुपा दिया जाएगा।)', 'ఆ మెసేజ్ ఇక్కడ పేస్ట్ చేయగలరా? (అందులో OTP ఉంటే దాచేస్తాం.)', 'ಆ ಸಂದೇಶವನ್ನು ಇಲ್ಲಿ ಪೇಸ್ಟ್ ಮಾಡಬಹುದೇ? (ಅದರಲ್ಲಿ OTP ಇದ್ದರೆ ಮರೆಮಾಡಲಾಗುತ್ತದೆ.)'] },
  whereLost: { t: ['Was the phone lost or stolen, and roughly when?', 'फ़ोन खोया या चोरी हुआ, और लगभग कब?', 'ఫోన్ పోయిందా లేక దొంగిలించారా, సుమారు ఎప్పుడు?', 'ಫೋನ್ ಕಳೆದುಹೋಯಿತೇ ಅಥವಾ ಕಳ್ಳತನವಾಯಿತೇ, ಸುಮಾರು ಯಾವಾಗ?'] },
  sellerOrBuyer: { t: ['Were you buying or selling, and did you pay or scan anything?', 'आप खरीद रहे थे या बेच रहे थे, और क्या आपने कुछ भुगतान या स्कैन किया?', 'మీరు కొంటున్నారా, అమ్ముతున్నారా, ఏదైనా చెల్లించారా లేదా స్కాన్ చేశారా?', 'ನೀವು ಖರೀದಿಸುತ್ತಿದ್ದಿರಾ ಅಥವಾ ಮಾರುತ್ತಿದ್ದಿರಾ, ಏನಾದರೂ ಪಾವತಿಸಿದಿರಾ ಅಥವಾ ಸ್ಕ್ಯಾನ್ ಮಾಡಿದಿರಾ?'] },
} satisfies Record<string, Row>;

export type QuestionId = keyof typeof Q;
export const QUESTION_IDS = Object.keys(Q) as QuestionId[];

const COL: Record<CoreLang, 0 | 1 | 2 | 3> = { en: 0, hi: 1, te: 2, kn: 3 };

export function questionText(id: QuestionId, lang: Lang): string {
  const row = Q[id] as Row;
  return isCoreLang(lang) ? row.t[COL[lang]] : (getLocale(lang)?.questions[id] ?? row.t[0]);
}

export function questionSkipIf(id: QuestionId): DetailKey[] {
  return (Q[id] as Row).skipIf ?? [];
}
