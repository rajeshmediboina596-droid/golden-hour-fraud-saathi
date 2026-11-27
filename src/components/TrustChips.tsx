import { t, type StrKey } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CheckIcon } from './Icons';

const ITEMS: StrKey[] = ['trust.noOtp', 'trust.free', 'trust.private', 'trust.offline'];

export function TrustChips({ lang, tone = 'light' }: { lang: Lang; tone?: 'light' | 'dark' }) {
  return (
    <ul className="flex flex-wrap justify-center gap-2" aria-label={t(lang, 'privacy.title')} data-testid="trust-chips">
      {ITEMS.map((k) => (
        <li key={k} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[14px] ${tone === 'dark' ? 'border-white/15 bg-white/10 text-white' : 'border-ok-600/25 bg-white text-navy-900 shadow-sm'}`}>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-ok-600 text-white" aria-hidden>
            <CheckIcon size={10} />
          </span>
          {t(lang, k)}
        </li>
      ))}
    </ul>
  );
}
