import type { TimeInfo } from './types';

/**
 * How long ago the money was taken, for the "golden hour" timer on the result screen.
 * Money is most often frozen when 1930 hears about it within the first hour, so the
 * message gets more urgent the sooner it is, and never tells anyone it is too late.
 */
export type Golden =
  | { kind: 'now' }
  | { kind: 'min'; n: number }
  | { kind: 'hours'; n: number }
  | { kind: 'late' };

export const GOLDEN_MINUTES = 60;

export function goldenStatus(time: TimeInfo | undefined, now: Date = new Date()): Golden | undefined {
  // a debit SMS often gives only the date: a "minutes ago" count from midnight would be wrong
  if (!time?.iso || time.source === 'sms') return undefined;
  const at = Date.parse(time.iso);
  if (Number.isNaN(at)) return undefined;
  const min = Math.floor((now.getTime() - at) / 60_000);
  // a time in the future is a parsing guess gone wrong: show nothing rather than a wrong count
  if (min < -5) return undefined;
  if (min < 2) return { kind: 'now' };
  if (min < GOLDEN_MINUTES) return { kind: 'min', n: min };
  if (min < 24 * 60) return { kind: 'hours', n: Math.max(1, Math.round(min / 60)) };
  return { kind: 'late' };
}

export const inGoldenHour = (g: Golden | undefined): boolean => g?.kind === 'now' || g?.kind === 'min';
