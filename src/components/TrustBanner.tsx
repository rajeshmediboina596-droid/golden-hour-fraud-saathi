import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { LockIcon } from './Icons';

/** `scale` undoes the text-size zoom: this always-on strip stays compact so the actions below it stay on screen. */
export function TrustBanner({ lang, scale = 1 }: { lang: Lang; scale?: number }) {
  return (
    <div role="note" className="flex items-start gap-2 border-b border-brand-100 bg-brand-50 px-4 py-2.5 text-[15px] leading-snug text-ink-900 md:mx-4 md:mt-3 md:rounded-2xl md:border lg:mt-0" data-testid="trust-banner" style={scale !== 1 ? { zoom: 1 / scale } : undefined}>
      <LockIcon size={18} className="mt-0.5 shrink-0 text-brand-700" />
      <p>{t(lang, 'trust.banner')}</p>
    </div>
  );
}
