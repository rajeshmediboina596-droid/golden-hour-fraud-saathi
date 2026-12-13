import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { LockIcon } from './Icons';

/** Always on, full width under the site bar. `scale` undoes the text-size zoom so it stays one compact strip. */
export function TrustBanner({ lang, scale = 1 }: { lang: Lang; scale?: number }) {
  return (
    <div role="note" className="border-b border-slate-200 bg-slate-100 text-slate-700" data-testid="trust-banner" style={scale !== 1 ? { zoom: 1 / scale } : undefined}>
      <div className="mx-auto flex w-full max-w-[1280px] items-start gap-2 px-4 py-2 text-sm leading-snug lg:items-center lg:px-8">
        <LockIcon size={18} className="mt-0.5 shrink-0 text-slate-600 lg:mt-0" />
        <p>{t(lang, 'trust.banner')}</p>
      </div>
    </div>
  );
}
