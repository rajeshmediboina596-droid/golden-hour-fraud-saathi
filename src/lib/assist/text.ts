/**
 * Sentence templates for offline replies. The four core languages are written here; the other
 * seven come from src/locales (see tx / opener / channelLabel). {x} are filled in by compose.
 */
import { getLocale } from '../../locales';
import { isCoreLang, type CoreLang, type Lang } from '../types';
import type { ChannelId } from '../../data/playbooks';

type L4 = Record<CoreLang, string>;

export const OPENERS: L4[] = [
  { en: "I'm here with you.", hi: 'मैं आपके साथ हूँ।', te: 'నేను మీతో ఉన్నాను.', kn: 'ನಾನು ನಿಮ್ಮ ಜೊತೆಗಿದ್ದೇನೆ.' },
  { en: "Okay, let's sort this out together.", hi: 'ठीक है, इसे मिलकर सुलझाते हैं।', te: 'సరే, దీన్ని కలిసి సరిచేద్దాం.', kn: 'ಸರಿ, ಇದನ್ನು ಜೊತೆಯಾಗಿ ಸರಿಪಡಿಸೋಣ.' },
  { en: 'Thank you for telling me.', hi: 'बताने के लिए धन्यवाद।', te: 'చెప్పినందుకు ధన్యవాదాలు.', kn: 'ಹೇಳಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ.' },
  { en: 'I understand.', hi: 'मुझे समझ आ गया।', te: 'నాకు అర్థమైంది.', kn: 'ನನಗೆ ಅರ್ಥವಾಯಿತು.' },
  { en: 'Got it, thank you.', hi: 'ठीक है, धन्यवाद।', te: 'అర్థమైంది, ధన్యవాదాలు.', kn: 'ಅರ್ಥವಾಯಿತು, ಧನ್ಯವಾದ.' },
  { en: "Don't worry, we'll go step by step.", hi: 'घबराइए मत, हम एक-एक कदम चलेंगे।', te: 'భయపడకండి, ఒక్కో అడుగు వేద్దాం.', kn: 'ಗಾಬರಿಯಾಗಬೇಡಿ, ಒಂದೊಂದೇ ಹೆಜ್ಜೆ ಇಡೋಣ.' },
];

export const T = {
  youSaid: { en: 'You said: “{q}”.', hi: 'आपने बताया: “{q}”।', te: 'మీరు చెప్పింది: “{q}”.', kn: 'ನೀವು ಹೇಳಿದ್ದು: “{q}”.' },
  noted: { en: 'Noted: {d}.', hi: 'नोट किया: {d}।', te: 'గుర్తుపెట్టుకున్నాను: {d}.', kn: 'ಗುರುತಿಸಿಕೊಂಡೆ: {d}.' },
  one: { en: 'This looks like: {t}. Do this now:', hi: 'यह लगता है: {t}। अभी यह करें:', te: 'ఇది ఇలా ఉంది: {t}. ఇప్పుడే ఇవి చేయండి:', kn: 'ಇದು ಹೀಗಿದೆ: {t}. ಈಗಲೇ ಇವು ಮಾಡಿ:' },
  many: { en: 'You mentioned {n} problems: {t}. Do these in this order:', hi: 'आपने {n} परेशानियाँ बताईं: {t}। इसी क्रम में करें:', te: 'మీరు {n} సమస్యలు చెప్పారు: {t}. ఈ క్రమంలో చేయండి:', kn: 'ನೀವು {n} ಸಮಸ್ಯೆಗಳನ್ನು ಹೇಳಿದಿರಿ: {t}. ಈ ಕ್ರಮದಲ್ಲಿ ಮಾಡಿ:' },
  next: { en: 'Next, for {t}:', hi: 'अब {t} के लिए:', te: 'ఇప్పుడు {t} కోసం:', kn: 'ಈಗ {t} ಗಾಗಿ:' },
  allGiven: { en: "We've covered the main steps for {t}. Tell me if anything new happens, or if a step didn't work.", hi: '{t} के मुख्य कदम हो गए। कुछ नया हो या कोई कदम काम न करे, तो मुझे बताइए।', te: '{t} కోసం ముఖ్యమైన అడుగులు అయిపోయాయి. కొత్తగా ఏమైనా జరిగినా, ఏ అడుగైనా పనిచేయకపోయినా చెప్పండి.', kn: '{t} ಗಾಗಿ ಮುಖ್ಯ ಹೆಜ್ಜೆಗಳು ಮುಗಿದವು. ಹೊಸದೇನಾದರೂ ಆದರೆ ಅಥವಾ ಯಾವುದಾದರೂ ಹೆಜ್ಜೆ ಕೆಲಸ ಮಾಡದಿದ್ದರೆ ಹೇಳಿ.' },
  danger: { en: 'Your safety comes first: if anyone threatens you or is near you, call 112 now.', hi: 'आपकी सुरक्षा सबसे पहले: अगर कोई धमका रहा है या आपके पास है, तो अभी 112 पर कॉल करें।', te: 'మీ భద్రతే ముఖ్యం: ఎవరైనా బెదిరిస్తున్నా, మీ దగ్గర ఉన్నా, ఇప్పుడే 112కి కాల్ చేయండి.', kn: 'ನಿಮ್ಮ ಸುರಕ್ಷತೆ ಮೊದಲು: ಯಾರಾದರೂ ಬೆದರಿಸುತ್ತಿದ್ದರೆ ಅಥವಾ ನಿಮ್ಮ ಹತ್ತಿರವಿದ್ದರೆ, ಈಗಲೇ 112ಕ್ಕೆ ಕರೆ ಮಾಡಿ.' },
  selfHarm: { en: 'You matter, and this can be fixed. Please call 112 or Tele-MANAS 14416 now and talk to someone.', hi: 'आप बहुत ज़रूरी हैं, और इसका हल निकल सकता है। कृपया अभी 112 या Tele-MANAS 14416 पर कॉल करके किसी से बात करें।', te: 'మీరు చాలా ముఖ్యం, దీనికి పరిష్కారం ఉంది. దయచేసి ఇప్పుడే 112 లేదా Tele-MANAS 14416కి కాల్ చేసి ఎవరితోనైనా మాట్లాడండి.', kn: 'ನೀವು ತುಂಬಾ ಮುಖ್ಯ, ಇದಕ್ಕೆ ಪರಿಹಾರವಿದೆ. ದಯವಿಟ್ಟು ಈಗಲೇ 112 ಅಥವಾ Tele-MANAS 14416ಕ್ಕೆ ಕರೆ ಮಾಡಿ ಯಾರೊಂದಿಗಾದರೂ ಮಾತಾಡಿ.' },
  masked: { en: 'I hid a number that looked like an OTP or card number. Never share those with anyone.', hi: 'मैंने OTP या कार्ड नंबर जैसा दिखने वाला नंबर छुपा दिया। इन्हें किसी को न बताएँ।', te: 'OTP లేదా కార్డ్ నంబర్‌లా ఉన్న నంబర్‌ని దాచేశాను. వాటిని ఎవరికీ చెప్పకండి.', kn: 'OTP ಅಥವಾ ಕಾರ್ಡ್ ಸಂಖ್ಯೆಯಂತೆ ಕಾಣುವ ಸಂಖ್ಯೆಯನ್ನು ಮರೆಮಾಡಿದೆ. ಅವನ್ನು ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.' },
  channels: { en: 'Official help: {c}', hi: 'आधिकारिक मदद: {c}', te: 'అధికారిక సహాయం: {c}', kn: 'ಅಧಿಕೃತ ಸಹಾಯ: {c}' },
  verify: { en: 'Always check helpline numbers on official .gov.in websites.', hi: 'हेल्पलाइन नंबर हमेशा आधिकारिक .gov.in वेबसाइट पर जाँचें।', te: 'హెల్ప్‌లైన్ నంబర్లను ఎప్పుడూ అధికారిక .gov.in వెబ్‌సైట్లలో చెక్ చేయండి.', kn: 'ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆಗಳನ್ನು ಯಾವಾಗಲೂ ಅಧಿಕೃತ .gov.in ವೆಬ್‌ಸೈಟ್‌ಗಳಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.' },
  offer: { en: 'Want me to prepare your complaint for the 1930 call? Tap "Prepare my complaint".', hi: 'क्या मैं 1930 कॉल के लिए आपकी शिकायत तैयार कर दूँ? "मेरी शिकायत तैयार करें" दबाएँ।', te: '1930 కాల్ కోసం మీ ఫిర్యాదు సిద్ధం చేయనా? "నా ఫిర్యాదు సిద్ధం చేయండి" నొక్కండి.', kn: '1930 ಕರೆಗಾಗಿ ನಿಮ್ಮ ದೂರು ಸಿದ್ಧಪಡಿಸಲೇ? "ನನ್ನ ದೂರು ಸಿದ್ಧಪಡಿಸಿ" ಒತ್ತಿ.' },
  triage: { en: 'I help with fraud and online-safety problems, and I want to understand yours properly.', hi: 'Saathi धोखाधड़ी और ऑनलाइन सुरक्षा की परेशानियों में मदद के लिए है, इसलिए पहले आपकी बात ठीक से समझना ज़रूरी है।', te: 'నేను మోసాలు, ఆన్‌లైన్ భద్రత సమస్యల్లో సహాయం చేస్తాను, మీ సమస్యను సరిగ్గా అర్థం చేసుకోవాలనుకుంటున్నాను.', kn: 'ನಾನು ವಂಚನೆ ಮತ್ತು ಆನ್‌ಲೈನ್ ಸುರಕ್ಷತೆ ಸಮಸ್ಯೆಗಳಲ್ಲಿ ಸಹಾಯ ಮಾಡುತ್ತೇನೆ, ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ಸರಿಯಾಗಿ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಬಯಸುತ್ತೇನೆ.' },
  triageSafe: { en: 'Meanwhile, these are always safe to do:', hi: 'तब तक, ये करना हमेशा सुरक्षित है:', te: 'ఈలోపు, ఇవి చేయడం ఎప్పుడూ సురక్షితం:', kn: 'ಅಲ್ಲಿಯವರೆಗೆ, ಇವು ಮಾಡುವುದು ಯಾವಾಗಲೂ ಸುರಕ್ಷಿತ:' },
  alsoAsk: { en: 'And one more:', hi: 'और एक बात:', te: 'ఇంకో విషయం:', kn: 'ಇನ್ನೊಂದು ವಿಷಯ:' },
  again: { en: 'Going over it once more.', hi: 'एक बार फिर से देखते हैं।', te: 'ఇంకోసారి చూద్దాం.', kn: 'ಇನ್ನೊಮ್ಮೆ ನೋಡೋಣ.' },
} satisfies Record<string, L4>;

const CHANNEL: Record<ChannelId, L4> = {
  '1930': { en: '1930 (cyber fraud)', hi: '1930 (साइबर फ्रॉड)', te: '1930 (సైబర్ మోసం)', kn: '1930 (ಸೈಬರ್ ವಂಚನೆ)' },
  portal: { en: 'cybercrime.gov.in', hi: 'cybercrime.gov.in', te: 'cybercrime.gov.in', kn: 'cybercrime.gov.in' },
  '112': { en: '112 (emergency)', hi: '112 (आपातकाल)', te: '112 (అత్యవసరం)', kn: '112 (ತುರ್ತು)' },
  sancharsaathi: { en: 'sancharsaathi.gov.in', hi: 'sancharsaathi.gov.in', te: 'sancharsaathi.gov.in', kn: 'sancharsaathi.gov.in' },
  rbi: { en: 'cms.rbi.org.in (RBI)', hi: 'cms.rbi.org.in (RBI)', te: 'cms.rbi.org.in (RBI)', kn: 'cms.rbi.org.in (RBI)' },
  '1098': { en: '1098 (children)', hi: '1098 (बच्चे)', te: '1098 (పిల్లలు)', kn: '1098 (ಮಕ್ಕಳು)' },
  '181': { en: '181 (women)', hi: '181 (महिलाएँ)', te: '181 (మహిళలు)', kn: '181 (ಮಹಿಳೆಯರು)' },
  '14416': { en: '14416 (Tele-MANAS)', hi: '14416 (Tele-MANAS)', te: '14416 (Tele-MANAS)', kn: '14416 (Tele-MANAS)' },
  '1915': { en: '1915 (consumer)', hi: '1915 (उपभोक्ता)', te: '1915 (వినియోగదారులు)', kn: '1915 (ಗ್ರಾಹಕ)' },
  stopncii: { en: 'stopncii.org', hi: 'stopncii.org', te: 'stopncii.org', kn: 'stopncii.org' },
  police: { en: 'local police / cyber cell', hi: 'स्थानीय पुलिस / साइबर सेल', te: 'స్థానిక పోలీస్ / సైబర్ సెల్', kn: 'ಸ್ಥಳೀಯ ಪೊಲೀಸ್ / ಸೈಬರ್ ಸೆಲ್' },
};

export function fill(s: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce((out, [k, v]) => out.split(`{${k}}`).join(String(v)), s);
}

export type PhraseKey = keyof typeof T;
export const CHANNEL_IDS = Object.keys(CHANNEL) as ChannelId[];

/** A reply phrase in any language: core text, else the loaded locale, else English. */
export const tx = (k: PhraseKey, lang: Lang): string => (isCoreLang(lang) ? T[k][lang] : (getLocale(lang)?.phrases[k] ?? T[k].en));

export const opener = (i: number, lang: Lang): string => {
  const row = OPENERS[i % OPENERS.length];
  return isCoreLang(lang) ? row[lang] : (getLocale(lang)?.openers[i % OPENERS.length] ?? row.en);
};

export const channelLabel = (c: ChannelId, lang: Lang): string =>
  isCoreLang(lang) ? CHANNEL[c][lang] : (getLocale(lang)?.channels[c] ?? CHANNEL[c].en);
