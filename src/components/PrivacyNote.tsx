import { useState } from 'react';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { LockIcon, TrashIcon } from './Icons';

export function PrivacyNote({ lang, onDelete }: { lang: Lang; onDelete: () => void }) {
  const [deleted, setDeleted] = useState(false);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 text-[15px] text-slate-700" aria-labelledby="privacy-title" data-testid="privacy-note">
      <h2 id="privacy-title" className="mb-1 flex items-center gap-2 text-base font-bold text-navy-900">
        <LockIcon size={18} className="text-ok-700" />
        {t(lang, 'privacy.title')}
      </h2>
      <p>{t(lang, 'privacy.body')}</p>
      <button
        type="button"
        onClick={() => {
          onDelete();
          setDeleted(true);
        }}
        className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <TrashIcon size={18} />
        {deleted ? t(lang, 'privacy.deleted') : t(lang, 'privacy.delete')}
      </button>
    </section>
  );
}
