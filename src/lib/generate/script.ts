import { bankShort, formatINR, formatPhone } from '../extract';
import { scrubOutput } from '../extract/mask';
import { fraudLabel, localizeTime } from '../i18n';
import type { Fields, Lang } from '../types';
import { groupDigits } from './format';

/**
 * "Say this when they answer": short lines for the 1930 call in the victim's own language.
 * Numbers are grouped so they're easy to read out.
 */

interface Parts {
  amount?: string;
  bank?: string;
  time?: string;
  type?: string;
  utr?: string;
  phone?: string;
  upi?: string;
  last4?: string;
}

type Template = (p: Parts) => Array<string | false | undefined>;

const TEMPLATES: Record<Lang, Template> = {
  en: (p) => [
    'Hello, I want to report a financial fraud that just happened.',
    p.amount && `${p.amount} was taken from my ${p.bank ?? 'bank'} account${p.last4 ? ` ending ${p.last4}` : ''}.`,
    p.time && `It happened ${p.time.toLowerCase().startsWith('just now') ? p.time.toLowerCase() : `on/at: ${p.time}`}.`,
    p.type && `Type of fraud: ${p.type}.`,
    p.utr && `The UTR / transaction reference number is ${p.utr}.`,
    p.phone && `The fraudster called from ${p.phone}.`,
    p.upi && `The money went to UPI ID ${p.upi}.`,
    'Please freeze the money and give me the acknowledgement number.',
  ],
  hi: (p) => [
    'नमस्ते, मुझे एक ऑनलाइन वित्तीय धोखाधड़ी की शिकायत करनी है।',
    p.amount && `मेरे ${p.bank ?? 'बैंक'} खाते${p.last4 ? ` (आख़िरी अंक ${p.last4})` : ''} से ${p.amount} कट गए हैं।`,
    p.time && `यह ${p.time} हुआ।`,
    p.type && `धोखे का तरीका: ${p.type}।`,
    p.utr && `UTR / ट्रांज़ैक्शन रेफ़रेंस नंबर है: ${p.utr}।`,
    p.phone && `ठग ने इस नंबर से फ़ोन किया था: ${p.phone}।`,
    p.upi && `पैसा इस UPI ID पर गया: ${p.upi}।`,
    'कृपया पैसा रुकवा दीजिए और मुझे एक्नॉलेजमेंट नंबर दीजिए।',
  ],
  te: (p) => [
    'నమస్కారం, నేను ఒక ఆన్‌లైన్ ఆర్థిక మోసం గురించి ఫిర్యాదు చేయాలి.',
    p.amount && `నా ${p.bank ?? 'బ్యాంక్'} ఖాతా${p.last4 ? ` (చివరి అంకెలు ${p.last4})` : ''} నుండి ${p.amount} పోయాయి.`,
    p.time && `ఇది ${p.time} జరిగింది.`,
    p.type && `మోసం రకం: ${p.type}.`,
    p.utr && `UTR / లావాదేవీ రిఫరెన్స్ నంబర్: ${p.utr}.`,
    p.phone && `మోసగాడు ఈ నంబర్ నుండి ఫోన్ చేశాడు: ${p.phone}.`,
    p.upi && `డబ్బు ఈ UPI ID కి వెళ్ళింది: ${p.upi}.`,
    'దయచేసి డబ్బు ఆపండి, నాకు అక్నాలెడ్జ్‌మెంట్ నంబర్ ఇవ్వండి.',
  ],
  kn: (p) => [
    'ನಮಸ್ಕಾರ, ನಾನು ಒಂದು ಆನ್‌ಲೈನ್ ಹಣಕಾಸು ವಂಚನೆಯ ಬಗ್ಗೆ ದೂರು ನೀಡಬೇಕು.',
    p.amount && `ನನ್ನ ${p.bank ?? 'ಬ್ಯಾಂಕ್'} ಖಾತೆಯಿಂದ${p.last4 ? ` (ಕೊನೆಯ ಅಂಕಿ ${p.last4})` : ''} ${p.amount} ಹೋಗಿದೆ.`,
    p.time && `ಇದು ${p.time} ಆಯಿತು.`,
    p.type && `ವಂಚನೆಯ ಬಗೆ: ${p.type}.`,
    p.utr && `UTR / ವಹಿವಾಟು ರೆಫರೆನ್ಸ್ ಸಂಖ್ಯೆ: ${p.utr}.`,
    p.phone && `ವಂಚಕ ಈ ಸಂಖ್ಯೆಯಿಂದ ಕರೆ ಮಾಡಿದ: ${p.phone}.`,
    p.upi && `ಹಣ ಈ UPI ID ಗೆ ಹೋಗಿದೆ: ${p.upi}.`,
    'ದಯವಿಟ್ಟು ಹಣ ತಡೆಯಿರಿ ಮತ್ತು ನನಗೆ ಸ್ವೀಕೃತಿ ಸಂಖ್ಯೆ ಕೊಡಿ.',
  ],
};

export function generateCallScript(f: Fields, lang: Lang): string[] {
  const parts: Parts = {
    amount: f.amount ? formatINR(f.amount) : undefined,
    bank: f.bank ? bankShort(f.bank) : undefined,
    time: f.time?.label ? localizeTime(f.time.label, lang) : undefined,
    type: f.fraudType ? fraudLabel(lang, f.fraudType) : undefined,
    utr: f.utr ? groupDigits(f.utr) : undefined,
    phone: f.fraudsterPhone ? formatPhone(f.fraudsterPhone) : undefined,
    upi: f.fraudsterUpi,
    last4: f.accountLast4,
  };
  return TEMPLATES[lang](parts)
    .filter((l): l is string => typeof l === 'string' && l.length > 0)
    .map(scrubOutput);
}
