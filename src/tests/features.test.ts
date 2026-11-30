import { describe, expect, it } from 'vitest';
import { shareText, speakable, whatsappUrl } from '../lib/coach';
import { goldenStatus, inGoldenHour } from '../lib/golden';
import { generateCallScript } from '../lib/generate/script';

const NOW = new Date('2026-11-29T10:00:00+05:30');
const ago = (min: number) => ({ label: 'x', iso: new Date(NOW.getTime() - min * 60_000).toISOString() });

describe('golden-hour timer', () => {
  it('says "just now" for the first two minutes', () => {
    expect(goldenStatus(ago(0), NOW)).toEqual({ kind: 'now' });
    expect(goldenStatus(ago(1), NOW)).toEqual({ kind: 'now' });
  });
  it('counts minutes inside the golden hour', () => {
    expect(goldenStatus(ago(12), NOW)).toEqual({ kind: 'min', n: 12 });
    expect(goldenStatus(ago(59), NOW)).toEqual({ kind: 'min', n: 59 });
    expect(inGoldenHour(goldenStatus(ago(30), NOW))).toBe(true);
  });
  it('switches to hours after the first hour, rounded', () => {
    expect(goldenStatus(ago(60), NOW)).toEqual({ kind: 'hours', n: 1 });
    expect(goldenStatus(ago(150), NOW)).toEqual({ kind: 'hours', n: 3 });
    expect(inGoldenHour(goldenStatus(ago(90), NOW))).toBe(false);
  });
  it('after a day it still encourages reporting', () => {
    expect(goldenStatus(ago(24 * 60), NOW)).toEqual({ kind: 'late' });
    expect(goldenStatus(ago(5 * 24 * 60), NOW)).toEqual({ kind: 'late' });
  });
  it('shows nothing without a usable time', () => {
    expect(goldenStatus(undefined, NOW)).toBeUndefined();
    expect(goldenStatus({ label: 'Today' }, NOW)).toBeUndefined();
    expect(goldenStatus({ label: 'x', iso: 'not a date' }, NOW)).toBeUndefined();
    // a date-only SMS time would give a wrong count from midnight
    expect(goldenStatus({ ...ago(30), source: 'sms' }, NOW)).toBeUndefined();
    // a future time is a parsing guess gone wrong
    expect(goldenStatus(ago(-60), NOW)).toBeUndefined();
  });
  it('tolerates a small clock skew into the future', () => {
    expect(goldenStatus(ago(-3), NOW)).toEqual({ kind: 'now' });
  });
});

describe('call coach: numbers read digit by digit', () => {
  it('spells out a grouped UTR and a phone number', () => {
    expect(speakable('The UTR is 6331 1234 5678.')).toBe('The UTR is 6 3 3 1, 1 2 3 4, 5 6 7 8.');
    expect(speakable('Called from 98765 43210.')).toBe('Called from 9 8 7 6 5, 4 3 2 1 0.');
  });
  it('leaves amounts, short numbers and UPI IDs alone', () => {
    expect(speakable('₹24,999 was taken from account ending 4821.')).toBe('₹24,999 was taken from account ending 4821.');
    expect(speakable('UPI ID rakesh12@ybl')).toBe('UPI ID rakesh12@ybl');
    expect(speakable('Today, 10:30 AM')).toBe('Today, 10:30 AM');
  });
  it('works inside Indic text', () => {
    expect(speakable('UTR नंबर है: 6331 1234 5678।')).toBe('UTR नंबर है: 6 3 3 1, 1 2 3 4, 5 6 7 8।');
  });
});

describe('send to family', () => {
  const script = generateCallScript(
    { amount: 24999, bank: 'State Bank of India', utr: '633112345678', fraudsterPhone: '9876543210', time: { label: 'Just now' } },
    'hi',
  );
  const text = shareText({ intro: 'Please help', script, complaint: 'Complaint body' });

  it('has the plea, the script, the complaint and the official channels', () => {
    expect(text.startsWith('Please help')).toBe(true);
    expect(text).toContain('6331 1234 5678');
    expect(text).toContain('Complaint body');
    expect(text).toContain('1930');
    expect(text).toContain('https://cybercrime.gov.in');
  });
  it('never carries an OTP or a card number', () => {
    const leaky = shareText({ intro: 'OTP was 482913', script: ['card 4111 1111 1111 1111'], complaint: '' });
    expect(leaky).not.toContain('482913');
    expect(leaky).not.toMatch(/4111\s?1111\s?1111\s?1111/);
  });
  it('builds a WhatsApp link with the text encoded', () => {
    const url = whatsappUrl('a b&c');
    expect(url).toBe('https://wa.me/?text=a%20b%26c');
  });
});

describe('how-to video link', () => {
  it('reads the video id from every YouTube link form', async () => {
    const { youtubeId } = await import('../lib/video');
    for (const url of [
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ',
      'https://youtu.be/dQw4w9WgXcQ?si=abc',
      'https://www.youtube.com/shorts/dQw4w9WgXcQ',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    ])
      expect(youtubeId(url), url).toBe('dQw4w9WgXcQ');
    expect(youtubeId('')).toBeUndefined();
    expect(youtubeId('https://example.com/watch?v=dQw4w9WgXcQ')).toBeUndefined();
  });
});
