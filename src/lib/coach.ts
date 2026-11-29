import { scrubOutput } from './extract/mask';

/**
 * Call coach helpers: the 1930 script read one line at a time, and the text that is
 * shared with a family member who will make the call.
 */

/**
 * Long numbers (UTR, phone) are read digit by digit, so "6331 1234 5678" is spoken as
 * "6 3 3 1, 1 2 3 4, 5 6 7 8" and not as "six thousand three hundred...".
 * Amounts like "₹24,999" are left alone.
 */
export function speakable(line: string): string {
  return line.replace(/\b\d(?:[\d ]*\d)?\b/g, (run) => {
    const digits = run.replace(/ /g, '');
    if (digits.length < 6) return run;
    const groups = run.trim().split(/ +/);
    return groups.map((g) => g.split('').join(' ')).join(', ');
  });
}

export interface ShareParts {
  intro: string;
  script: string[];
  complaint: string;
}

/** What "Send to family" shares: a plea for help, the call script, the complaint. OTP / PIN / card numbers are scrubbed again. */
export function shareText({ intro, script, complaint }: ShareParts): string {
  return scrubOutput([intro, '', ...script, '', complaint, '', '1930 · https://cybercrime.gov.in'].join('\n'));
}

export const whatsappUrl = (text: string): string => `https://wa.me/?text=${encodeURIComponent(text)}`;
