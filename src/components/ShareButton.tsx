import { useState } from 'react';
import { whatsappUrl } from '../lib/coach';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { CheckIcon, ShareIcon } from './Icons';

type ShareNav = Navigator & { share?: (data: ShareData) => Promise<void> };

/**
 * "Send to family": a son or daughter can make the 1930 call for an elderly victim.
 * Uses the phone's share sheet; without one (most desktops) it opens WhatsApp with the text.
 * Nothing is sent unless the person picks who gets it.
 */
export function ShareButton({ lang, text, testId = 'share-family' }: { lang: Lang; text: string; testId?: string }) {
  const [done, setDone] = useState(false);
  const flash = () => {
    setDone(true);
    window.setTimeout(() => setDone(false), 2200);
  };
  const openWhatsApp = () => window.open(whatsappUrl(text), '_blank', 'noopener,noreferrer');
  const onClick = async () => {
    const nav = navigator as ShareNav;
    if (typeof nav.share !== 'function') {
      openWhatsApp();
      return;
    }
    try {
      await nav.share({ title: t(lang, 'share.title'), text });
      flash();
    } catch (e) {
      // the person closed the share sheet: do nothing; any other failure falls back to WhatsApp
      if ((e as { name?: string })?.name !== 'AbortError') openWhatsApp();
    }
  };
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      data-testid={testId}
      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-[15px] font-semibold text-ink-900 transition hover:border-brand-600 hover:bg-brand-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
    >
      {done ? <CheckIcon size={18} className="shrink-0" /> : <ShareIcon size={18} className="shrink-0" />}
      <span aria-live="polite" className="min-w-0 [overflow-wrap:anywhere]">{done ? t(lang, 'share.done') : t(lang, 'share.btn')}</span>
    </button>
  );
}
