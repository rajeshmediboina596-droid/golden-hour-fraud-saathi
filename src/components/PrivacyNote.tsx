import { useState } from 'react';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { LockIcon, TrashIcon } from './Icons';

export function PrivacyNote({ lang, onDelete, aiOn = false, sarvamOn = false }: { lang: Lang; onDelete: () => void; aiOn?: boolean; sarvamOn?: boolean }) {
  const [deleted, setDeleted] = useState(false);
  return (
    <section className="flex gap-3 rounded-2xl border border-ok-600/20 bg-ok-50/60 p-4 text-[15px] leading-snug text-slate-700" aria-labelledby="privacy-title" data-testid="privacy-note">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ok-600 text-white" aria-hidden>
        <LockIcon size={18} />
      </span>
      <div className="min-w-0">
      <h2 id="privacy-title" className="mb-0.5 text-[16px] font-semibold text-navy-900">
        {t(lang, 'privacy.title')}
      </h2>
      <p>{t(lang, 'privacy.body')}</p>
      {aiOn && <p className="mt-1" data-testid="privacy-ai">{t(lang, 'privacy.ai')}</p>}
      {sarvamOn && <p className="mt-1" data-testid="privacy-sarvam">{t(lang, 'privacy.sarvam')}</p>}
      <button
        type="button"
        onClick={() => {
          onDelete();
          setDeleted(true);
        }}
        className="-ml-2 mt-1 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 text-[15px] font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <TrashIcon size={18} />
        {deleted ? t(lang, 'privacy.deleted') : t(lang, 'privacy.delete')}
      </button>
      </div>
    </section>
  );
}
