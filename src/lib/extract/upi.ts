/** UPI virtual payment address: name@handle (not an email address). */

const UPI_RE = /(?<![\w.-])([a-z0-9][a-z0-9._-]{1,255})@([a-z][a-z0-9]{1,63})(?![\w-]|\.[a-z])/gi;

export interface Found<T> {
  value: T;
  raw: string;
}

export function findUpi(text: string): Found<string> | undefined {
  for (const m of text.matchAll(UPI_RE)) {
    // Federal / some SMS glue the reference on: "UPI-412345678901-fraud@ybl" is fraud@ybl
    const local = m[1].replace(/^(?:upi|imps|ref)?[-/]?\d{9,}[-/]/i, '');
    return { value: `${local}@${m[2]}`.toLowerCase(), raw: m[0] };
  }
  return undefined;
}

export function isValidUpi(s: string): boolean {
  UPI_RE.lastIndex = 0;
  const m = new RegExp(`^${UPI_RE.source}$`, 'i').exec(s.trim());
  return m !== null;
}
