import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { LockIcon } from './Icons';

/** Always on, full width under the site bar. `scale` undoes the text-size zoom so it stays one compact strip. */
export function TrustBanner({ lang, scale = 1 }: { lang: Lang; scale?: number }) {
  return (
    <div role="note" className="border-b border-brand-100 bg-brand-50 text-ink-900" data-testid="trust-banner" style={scale !== 1 ? { zoom: 1 / scale } : undefined}>
      <div className="mx-auto flex w-full max-w-[1280px] items-start gap-2 px-4 py-2.5 text-sm leading-snug lg:items-center lg:px-8">
        <LockIcon size={18} className="mt-0.5 shrink-0 text-brand-700 lg:mt-0" />
        <p>{t(lang, 'trust.banner')}</p>
      </div>
    </div>
  );
}
