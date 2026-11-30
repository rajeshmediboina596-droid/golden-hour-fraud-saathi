import { getLocale } from '../locales';
import { isCoreLang, type AskField, type CoreLang, type Lang } from './types';

/** Demo stories for "Try a sample". Each fills the whole flow in about 30 seconds. */
export interface Sample {
  lang: Lang;
  story: string;
  answers: Partial<Record<AskField, string>>;
  sms: string;
}

const SMS_SBI =
  'Dear UPI user A/C X4821 debited by 24999.00 on date 27Nov26 trf to RAKESH SHARMA Refno 633112345678. If not u? call 1800111109. -SBI';
const SMS_HDFC =
  'Rs.25000.00 debited from a/c **7712 on 27-11-26 to VPA kycupdate.help@ybl (UPI Ref No 633154329876). Not you? Call 18002586161 -HDFC Bank';
const SMS_CANARA =
  'An amount of INR 25,000.00 has been DEBITED to your account XXX3390 on 27/11/2026 towards UPI/633177665544. Total Avail.bal INR 1,250.00. - Canara Bank';

/** English source of the sample story translated into the seven extra languages. */
export const SAMPLE_EN = {
  story: 'Someone called just now saying he was from SBI. I shared the OTP and ₹24,999 was debited from my account.',
  fraudsterId: 'The number was 98765 43210',
};

export const SAMPLES: Record<CoreLang, Sample> = {
  hi: {
    lang: 'hi',
    story: 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.',
    answers: { fraudsterId: 'Jis number se call aaya wo 98765 43210 tha' },
    sms: SMS_SBI,
  },
  te: {
    lang: 'te',
    story: 'ఇప్పుడే HDFC బ్యాంక్ నుండి అని కాల్ వచ్చింది, KYC అప్‌డేట్ అని OTP అడిగారు, నా ఖాతా నుండి ఇరవై ఐదు వేలు పోయాయి.',
    answers: { fraudsterId: 'ఆ నంబర్ 91234 56780' },
    sms: SMS_HDFC,
  },
  kn: {
    lang: 'kn',
    story: 'ಈಗ ತಾನೇ ಬ್ಯಾಂಕ್‌ನಿಂದ ಕರೆ ಬಂತು, OTP ಹೇಳಿದೆ, ಕೆನರಾ ಖಾತೆಯಿಂದ ಇಪ್ಪತ್ತೈದು ಸಾವಿರ ಹೋಯಿತು.',
    answers: { fraudsterId: 'ಆ ಸಂಖ್ಯೆ 99887 76655' },
    sms: SMS_CANARA,
  },
  en: {
    lang: 'en',
    story: 'Someone called just now saying he was from SBI, I shared the OTP and 24,999 rupees got debited.',
    answers: { fraudsterId: 'The number was 98765 43210' },
    sms: SMS_SBI,
  },
};

/** The sample for any language: written for the core four, translated for the rest (English until loaded). */
export function getSample(lang: Lang): Sample {
  if (isCoreLang(lang)) return SAMPLES[lang];
  const loc = getLocale(lang)?.sample;
  if (!loc) return { ...SAMPLES.en, lang };
  return { lang, story: loc.story, answers: { fraudsterId: loc.fraudsterId }, sms: SMS_SBI };
}
