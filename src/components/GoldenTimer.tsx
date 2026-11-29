import { useEffect, useState } from 'react';
import { goldenStatus, inGoldenHour, type Golden } from '../lib/golden';
import { t } from '../lib/i18n';
import type { Lang, TimeInfo } from '../lib/types';
import { ClockIcon } from './Icons';

function message(lang: Lang, g: Golden): string {
  switch (g.kind) {
    case 'now':
      return t(lang, 'golden.now');
    case 'min':
      return t(lang, 'golden.min', { n: g.n });
    case 'hours':
      return t(lang, 'golden.hours', { n: g.n });
    default:
      return t(lang, 'golden.late');
  }
}

/** "Money was taken about 12 min ago": shows on the result screen why the call should happen now. Re-counts every 30 s. */
export function GoldenTimer({ lang, time }: { lang: Lang; time?: TimeInfo }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const g = goldenStatus(time, now);
  if (!g) return null;
  const hot = inGoldenHour(g);
  return (
    <p
      className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-[15px] font-semibold leading-snug ${
        hot ? 'border-amber-300/40 bg-amber-400/15 text-amber-100' : 'border-white/15 bg-white/10 text-brand-100'
      }`}
      data-testid="golden-timer"
      data-kind={g.kind}
    >
      <span className="sr-only">{t(lang, 'golden.label')}: </span>
      {hot ? (
        <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0" aria-hidden>
          <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-70 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-400" />
        </span>
      ) : (
        <ClockIcon size={18} className="mt-0.5 shrink-0" />
      )}
      <span className="min-w-0">{message(lang, g)}</span>
    </p>
  );
}
