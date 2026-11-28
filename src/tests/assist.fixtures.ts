/**
 * Utterances for the offline assistant: English, Hindi, Telugu, Kannada (native script and
 * romanized), Hinglish, and typos. `want` must be among the playbooks the classifier picks.
 */
import type { Lang } from '../lib/types';

export interface Utt {
  text: string;
  want: string;
  lang: Lang;
}

export const UTTERANCES: Utt[] = [
  // ---- phone lost / stolen
  { text: 'my phone was stolen in the bus', want: 'phone_lost', lang: 'en' },
  { text: 'my phnoe was stollen at the market', want: 'phone_lost', lang: 'en' },
  { text: 'lost my mobile, it had google pay', want: 'phone_lost', lang: 'en' },
  { text: 'mera phone kho gaya kya karu', want: 'phone_lost', lang: 'hi' },
  { text: 'मेरा फ़ोन चोरी हो गया', want: 'phone_lost', lang: 'hi' },
  { text: 'నా ఫోన్ పోయింది', want: 'phone_lost', lang: 'te' },
  { text: 'naa phone poyindi bus lo', want: 'phone_lost', lang: 'te' },
  { text: 'ನನ್ನ ಫೋನ್ ಕಳ್ಳತನವಾಯಿತು', want: 'phone_lost', lang: 'kn' },
  // ---- UPI / OTP / bank call
  { text: 'Abhi SBI ke naam se call aaya, OTP bataya, khate se 24,999 kat gaye.', want: 'otp_shared', lang: 'hi' },
  { text: 'I shared the OTP with a caller and money got debited', want: 'otp_shared', lang: 'en' },
  { text: 'i gave otp to someone on phone', want: 'otp_shared', lang: 'en' },
  { text: 'ओटीपी बताया और पैसे कट गए', want: 'otp_shared', lang: 'hi' },
  { text: 'otp cheppanu, dabbulu poyayi', want: 'otp_shared', lang: 'te' },
  { text: 'ಒಟಿಪಿ ಹೇಳಿದೆ, ಹಣ ಹೋಯಿತು', want: 'otp_shared', lang: 'kn' },
  { text: 'money debited from my account through upi, I did not do it', want: 'upi_fraud', lang: 'en' },
  { text: 'phonepe se 5000 kat gaye bina bataye', want: 'upi_fraud', lang: 'hi' },
  { text: 'खाते से पैसे कट गए, मैंने कुछ नहीं किया', want: 'upi_fraud', lang: 'hi' },
  { text: 'నా ఖాతా నుంచి డబ్బులు పోయాయి', want: 'upi_fraud', lang: 'te' },
  { text: 'ನನ್ನ ಖಾತೆಯಿಂದ ಹಣ ಹೋಯಿತು', want: 'upi_fraud', lang: 'kn' },
  { text: 'someone called saying my KYC expired and account will be blocked', want: 'fake_kyc_call', lang: 'en' },
  { text: 'bank se call aaya kyc update karna hai warna khata band', want: 'fake_kyc_call', lang: 'hi' },
  { text: 'బ్యాంక్ నుంచి కాల్ వచ్చింది, కేవైసీ అప్‌డేట్ చేయాలన్నారు', want: 'fake_kyc_call', lang: 'te' },
  { text: 'ಬ್ಯಾಂಕ್‌ನಿಂದ ಕರೆ ಬಂತು, ಕೆವೈಸಿ ಅಪ್‌ಡೇಟ್ ಮಾಡಬೇಕು ಅಂದರು', want: 'fake_kyc_call', lang: 'kn' },
  { text: 'got a collect request and he said enter pin to receive money', want: 'collect_request', lang: 'en' },
  { text: 'usne bola pin dalo paise milenge', want: 'collect_request', lang: 'hi' },
  { text: 'he asked me to scan a qr code to get payment', want: 'qr_scam', lang: 'en' },
  { text: 'qr scan kiya aur paise chale gaye', want: 'qr_scam', lang: 'hi' },
  { text: 'qr scan chesanu dabbulu poyayi', want: 'qr_scam', lang: 'te' },
  // ---- remote access
  { text: 'they made me install anydesk and took money', want: 'remote_access', lang: 'en' },
  { text: 'customer care ne teamviewer download karwaya', want: 'remote_access', lang: 'hi' },
  { text: 'screen share app install cheyamannaru', want: 'remote_access', lang: 'te' },
  { text: 'any desk app haakisidru, hana hoytu', want: 'remote_access', lang: 'kn' },
  // ---- investment / task / crypto
  { text: 'stock market tips group asked me to invest, now they want withdrawal fee', want: 'investment_scam', lang: 'en' },
  { text: 'share market mein paise double karne ka bola tha', want: 'investment_scam', lang: 'hi' },
  { text: 'pettubadi pedithe labham vastundi annaru, ippudu dabbulu ravatledu', want: 'investment_scam', lang: 'te' },
  { text: 'telegram task like youtube videos and earn money', want: 'task_scam', lang: 'en' },
  { text: 'part time job mein task diya, pehle paise bhare', want: 'task_scam', lang: 'hi' },
  { text: 'I put money in a bitcoin usdt wallet app and cannot withdraw', want: 'crypto_scam', lang: 'en' },
  // ---- fake customer care / refunds
  { text: 'I searched customer care number on google for flipkart refund and lost money', want: 'fake_customer_care', lang: 'en' },
  { text: 'कस्टमर केयर नंबर पर कॉल किया, रिफ़ंड के नाम पर पैसे कट गए', want: 'fake_customer_care', lang: 'hi' },
  { text: 'customer care ki call chesanu, refund pettaru ani dabbulu theesaru', want: 'fake_customer_care', lang: 'te' },
  // ---- lottery / job / loan
  { text: 'I won a KBC lottery and they want processing fee', want: 'lottery_prize', lang: 'en' },
  { text: 'लॉटरी लगी है बोलकर पैसे माँग रहे हैं', want: 'lottery_prize', lang: 'hi' },
  { text: 'job offer letter came and they asked registration fee', want: 'fake_job', lang: 'en' },
  { text: 'naukri ke liye joining fee maang rahe hain', want: 'fake_job', lang: 'hi' },
  { text: 'ఉద్యోగం ఇస్తామని ఫీజు అడిగారు', want: 'fake_job', lang: 'te' },
  { text: 'pre approved loan offer, they want loan processing fee first', want: 'fake_loan_offer', lang: 'en' },
  { text: 'loan app people are abusing me and calling my contacts', want: 'loan_app_harassment', lang: 'en' },
  { text: 'लोन ऐप वाले गाली दे रहे हैं और मॉर्फ फ़ोटो भेज रहे हैं', want: 'loan_app_harassment', lang: 'hi' },
  { text: 'loan app vallu tidutunnaru, contacts ki message pamputunnaru', want: 'loan_app_harassment', lang: 'te' },
  { text: 'ಸಾಲದ ಆ್ಯಪ್ ಅವರು ಬೈಯುತ್ತಿದ್ದಾರೆ', want: 'loan_app_harassment', lang: 'kn' },
  // ---- shopping / marketplace / booking
  { text: 'I paid on an instagram shop but the order was not delivered', want: 'shopping_fraud', lang: 'en' },
  { text: 'online order kiya, saman nahi aaya, paise gaye', want: 'shopping_fraud', lang: 'hi' },
  { text: 'ఆర్డర్ చేశాను, వస్తువు రాలేదు', want: 'shopping_fraud', lang: 'te' },
  { text: 'army officer buyer on olx sent a qr code to pay me', want: 'marketplace_scam', lang: 'en' },
  { text: 'booked kedarnath helicopter ticket on a website, it was fake', want: 'booking_scam', lang: 'en' },
  { text: 'tirupati darshan booking site lo dabbulu kattanu, fake', want: 'booking_scam', lang: 'te' },
  { text: 'paid advance for a flat on rent, owner says he is in army', want: 'rent_scam', lang: 'en' },
  // ---- cards / ATM / AePS / SIM
  { text: 'my credit card was charged for an international transaction I never made', want: 'card_fraud', lang: 'en' },
  { text: 'क्रेडिट कार्ड से पैसे कट गए, कार्ड मेरे पास है', want: 'card_fraud', lang: 'hi' },
  { text: 'someone helped me at the atm and swapped my card', want: 'atm_skimming', lang: 'en' },
  { text: 'atm lo card maarcharu, dabbulu theesaru', want: 'atm_skimming', lang: 'te' },
  { text: 'money withdrawn using my aadhaar fingerprint, aeps', want: 'aeps_fraud', lang: 'en' },
  { text: 'आधार से पैसे निकल गए, अंगूठा लगाया था', want: 'aeps_fraud', lang: 'hi' },
  { text: 'my sim suddenly shows no service and then bank sms came', want: 'sim_swap', lang: 'en' },
  { text: 'सिम अचानक बंद हो गई, नेटवर्क नहीं', want: 'sim_swap', lang: 'hi' },
  // ---- arrest / courier / relative
  { text: 'they said my parcel has drugs and CBI will arrest me on video call', want: 'digital_arrest', lang: 'en' },
  { text: 'digital arrest bol ke skype pe rakha, paise maange', want: 'digital_arrest', lang: 'hi' },
  { text: 'పోలీస్ అని చెప్పి అరెస్ట్ చేస్తామని బెదిరించారు', want: 'digital_arrest', lang: 'te' },
  { text: 'ಪೊಲೀಸ್ ಅಂತ ಹೇಳಿ arrest maadtivi ಅಂದರು', want: 'digital_arrest', lang: 'kn' },
  { text: 'call came that my son was arrested, voice sounded like my son, they want money', want: 'voice_clone_relative', lang: 'en' },
  { text: 'beta pakda gaya bolkar paise maange, aawaz bete jaisi thi', want: 'voice_clone_relative', lang: 'hi' },
  { text: 'courier delivery failed sms asked to pay rs 25 redelivery fee', want: 'courier_fee', lang: 'en' },
  // ---- links / apps / messages
  { text: 'I clicked on a link in an sms about reward points', want: 'phishing_link', lang: 'en' },
  { text: 'link pe click kiya aur details daal di', want: 'phishing_link', lang: 'hi' },
  { text: 'link click chesanu, details ichanu', want: 'phishing_link', lang: 'te' },
  { text: 'ಲಿಂಕ್ ಕ್ಲಿಕ್ ಮಾಡಿದೆ, ವಿವರ ಕೊಟ್ಟೆ', want: 'phishing_link', lang: 'kn' },
  { text: 'installed a wedding invitation apk from whatsapp', want: 'malicious_apk', lang: 'en' },
  { text: 'got an e challan sms with a link to pay traffic fine', want: 'challan_scam', lang: 'en' },
  { text: 'electricity will be cut tonight, call this officer, they said', want: 'electricity_bill', lang: 'en' },
  { text: 'बिजली बिल नहीं भरा तो आज रात बिजली कटेगी बोला', want: 'electricity_bill', lang: 'hi' },
  { text: 'current bill kattaledu ani current cut chestam annaru', want: 'electricity_bill', lang: 'te' },
  { text: 'income tax refund approved message with link', want: 'tax_refund_scam', lang: 'en' },
  { text: 'lic policy bonus call, they want charges', want: 'insurance_scam', lang: 'en' },
  { text: 'is this message real? it says my account is suspended', want: 'suspicious_message', lang: 'en' },
  { text: 'someone asked for my otp but I did not share', want: 'pin_asked_safe', lang: 'en' },
  { text: 'i keep getting fraud calls from unknown international numbers', want: 'spam_calls', lang: 'en' },
  // ---- accounts / social
  { text: 'my whatsapp got hacked and friends are getting messages asking money', want: 'whatsapp_hacked', lang: 'en' },
  { text: 'whatsap hackd', want: 'whatsapp_hacked', lang: 'en' },
  { text: 'मेरा व्हाट्सएप हैक हो गया', want: 'whatsapp_hacked', lang: 'hi' },
  { text: 'నా వాట్సాప్ హ్యాక్ అయింది', want: 'whatsapp_hacked', lang: 'te' },
  { text: 'ನನ್ನ ವಾಟ್ಸಾಪ್ ಹ್ಯಾಕ್ ಆಗಿದೆ', want: 'whatsapp_hacked', lang: 'kn' },
  { text: 'my instagram account was hacked and password changed', want: 'social_hacked', lang: 'en' },
  { text: 'फेसबुक अकाउंट हैक हो गया', want: 'social_hacked', lang: 'hi' },
  { text: 'someone made a fake profile using my photo and asks my friends for money', want: 'fake_profile', lang: 'en' },
  { text: 'my gmail is hacked, cannot login', want: 'email_hacked', lang: 'en' },
  { text: 'net banking password changed, a beneficiary was added', want: 'netbanking_hacked', lang: 'en' },
  // ---- threats / sextortion / harassment / child / deepfake
  { text: 'someone is blackmailing me with a recording of a nude video call', want: 'sextortion', lang: 'en' },
  { text: 'video call recording viral kar denge bol rahe hain', want: 'sextortion', lang: 'hi' },
  { text: 'వీడియో కాల్ రికార్డ్ చేసి video viral chestam antunnaru', want: 'sextortion', lang: 'te' },
  { text: 'ವಿಡಿಯೋ ಕರೆ ರೆಕಾರ್ಡ್ ಮಾಡಿ video viral maadtivi ಅಂತಿದ್ದಾರೆ', want: 'sextortion', lang: 'kn' },
  { text: 'he is threatening to kill me if I do not pay', want: 'blackmail_threat', lang: 'en' },
  { text: 'जान से मारने की धमकी दे रहा है', want: 'blackmail_threat', lang: 'hi' },
  { text: 'champestam ani bedirimpu', want: 'blackmail_threat', lang: 'te' },
  { text: 'someone made a deepfake video of me', want: 'deepfake', lang: 'en' },
  { text: 'a stranger is stalking me online and sending abusive messages', want: 'harassment_stalking', lang: 'en' },
  { text: 'a stranger in a game chat is talking to my child and asking for photos', want: 'child_safety', lang: 'en' },
  // ---- other
  { text: 'my bank account has been frozen by cyber cell, lien marked', want: 'account_frozen', lang: 'en' },
  { text: 'खाता फ़्रीज़ हो गया, बैंक बोल रहा पुलिस ने किया', want: 'account_frozen', lang: 'hi' },
  { text: 'someone offered commission to use my account for money transfers', want: 'mule_account', lang: 'en' },
  { text: 'a loan i did not take shows in my cibil', want: 'identity_misuse', lang: 'en' },
  { text: 'my phone is hacked, apps opening by itself and virus ads', want: 'phone_hacked', lang: 'en' },
  { text: 'online betting app aviator, lost a lot and cannot withdraw', want: 'betting_gaming', lang: 'en' },
  { text: 'met a girl on a dating app, she asked money for customs on a gift', want: 'romance_scam', lang: 'en' },
  { text: 'boss texted me to buy amazon gift cards urgently', want: 'gift_card_scam', lang: 'en' },
  { text: 'donation for a sick child, sent money to an ngo that disappeared', want: 'charity_scam', lang: 'en' },
  { text: 'someone said they sent me money by mistake and asked me to return it', want: 'wrong_transfer', lang: 'en' },
  { text: 'help, I dont know what happened', want: 'general_unknown', lang: 'en' },
  { text: 'पता नहीं क्या हुआ, मदद करो', want: 'general_unknown', lang: 'hi' },
];

/** Messages with two problems: both must be picked, most urgent first. */
export const MULTI: { text: string; want: string[] }[] = [
  { text: 'my phone was stolen and someone did upi transactions from my account', want: ['phone_lost', 'upi_fraud'] },
  { text: 'my whatsapp got hacked and also my instagram account was hacked', want: ['whatsapp_hacked', 'social_hacked'] },
  { text: 'loan app is harassing me and also they are threatening to kill me', want: ['loan_app_harassment', 'blackmail_threat'] },
  { text: 'I clicked a link and also installed anydesk', want: ['phishing_link', 'remote_access'] },
];

/** Nothing to do with fraud, or too vague: triage, not a playbook. */
export const UNKNOWN: string[] = ['what is the weather today', 'हलो', 'ಹಲೋ', 'hmm', 'tell me a joke', 'నమస్తే'];
