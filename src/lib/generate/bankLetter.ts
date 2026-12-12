import { bankName, formatPhone } from '../extract';
import { scrubOutput } from '../extract/mask';
import type { Fields } from '../types';
import { amountText, consentSentence, dmy, fraudTypeText, incidentWhen, lowerFirst } from './format';

/** English letter for the bank branch / grievance email: block channels, raise dispute, request lien. */
export function generateBankLetter(f: Fields, opts: { ack?: string; now?: Date } = {}): string {
  const now = opts.now ?? new Date();
  const bank = f.bank ? bankName(f.bank) : '[Bank name]';
  const acct = f.accountLast4 ? `[Account number] (ending ${f.accountLast4})` : '[Account number]';
  const when = incidentWhen(f.time, now)?.sentence ?? 'On [date and time]';
  const amount = amountText(f) ?? '[amount]';
  const ref = f.utr ? ` (UTR / Ref. No. ${f.utr})` : '';
  // the money went to a UPI ID; a phone number is only where the fraudster called from
  const to = f.fraudsterUpi ? `, and credited to UPI ID ${f.fraudsterUpi}${f.payeeName ? ` (${f.payeeName})` : ''}` : f.payeeName ? `, and credited to ${f.payeeName}` : '';
  const caller = f.fraudsterPhone ? ` The fraudster contacted me from ${formatPhone(f.fraudsterPhone)}.` : '';
  const ack = opts.ack?.trim() || '[to be added after the 1930 call]';
  const ACK_TOKEN = '{{ACK}}';
  const type = fraudTypeText(f);

  return scrubOutput(
    [
      'To,',
      'The Branch Manager,',
      `${bank}, [Branch name]`,
      '',
      `Date: ${dmy(now)}`,
      '',
      'Subject: Unauthorised transaction: request to block my card / UPI / net banking and hold the disputed amount',
      '',
      'Dear Sir / Madam,',
      '',
      `I hold account ${acct} with your bank. ${when}, ${amount} was debited from my account${ref}${to}. ${consentSentence(f)} ${type ? `This was a case of ${lowerFirst(type)}.` : 'This was a fraud.'}${caller}`,
      '',
      'I request you to:',
      '1. Immediately block my debit card, UPI and net banking access to prevent further loss.',
      '2. Mark this transaction as fraudulent and raise a dispute / chargeback.',
      '3. Coordinate with the beneficiary bank and cybercrime authorities to put the amount on hold (lien) and return it.',
      '4. Share a written acknowledgement of this request.',
      '',
      `I have reported this on the National Cyber Crime Helpline 1930 / cybercrime.gov.in. Acknowledgement number: ${ACK_TOKEN}.`,
      'I am reporting this promptly, in line with RBI directions on limiting customer liability in unauthorised electronic banking transactions.',
      '',
      'Yours faithfully,',
      '[Your name]',
      '[Mobile number]',
      '[Signature]',
    ].join('\n'),
  ).replace(ACK_TOKEN, ack.replace(/[^\w\- /[\]().]/g, ''));
}
