import { useMemo } from 'react';
import { bankEmailUrl, portalFields, portalText } from '../lib/ncrp';
import { t } from '../lib/i18n';
import type { Fields, Lang } from '../lib/types';
import { CopyButton } from './CopyButton';
import { DocIcon, ExternalIcon, SendIcon } from './Icons';
import { ShareButton } from './ShareButton';

interface Props {
  lang: Lang;
  fields: Fields;
  /** the prepared incident narrative (English, like the portal) */
  description: string;
  /** the bank block-request letter */
  letter: string;
  /** what "send to family" shares */
  share: string;
  portalUrl: string;
}

const EMAIL_SUBJECT = 'Urgent: please block my account / UPI after a fraud transaction';

/**
 * Everything ready to send, one tap each: the portal form field by field (the person or a family
 * member pastes it in on cybercrime.gov.in, which needs their own OTP login), the bank letter
 * in their own email app, and the whole package to family on WhatsApp.
 * Nothing is sent by Saathi itself.
 */
export function SendKit({ lang, fields, description, letter, share, portalUrl }: Props) {
  const rows = useMemo(() => portalFields(fields, description), [fields, description]);
  const all = useMemo(() => portalText(rows), [rows]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card" aria-labelledby="sendkit-title" data-testid="send-kit">
      <h2 id="sendkit-title" className="flex items-center gap-2 text-[20px]">
        <SendIcon size={20} className="text-brand-700" /> {t(lang, 'sendkit.title')}
      </h2>
      <p className="mt-1 text-[15px] text-slate-700">{t(lang, 'sendkit.intro')}</p>

      <div className="mt-4 rounded-xl border border-slate-200 p-3">
        <h3 className="flex items-center gap-2 text-[17px]">
          <DocIcon size={18} className="text-brand-700" /> {t(lang, 'sendkit.portal')}
        </h3>
        <p className="mt-1 text-[14px] text-slate-700">{t(lang, 'sendkit.portalHint')}</p>
        {/* the portal is in English, so are its field names and values */}
        <dl className="mt-3 divide-y divide-slate-200" lang="en" data-testid="portal-fields">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <dt className="text-[13px] font-semibold text-slate-700">
                  {r.label}
                  {r.suggested && (
                    <span className="ml-2 rounded-full bg-warn-50 px-2 py-0.5 text-[12px] font-semibold text-warn-700" lang={lang}>
                      {t(lang, 'sendkit.suggested')}
                    </span>
                  )}
                </dt>
                <dd className={`mt-0.5 break-words text-[15px] ${r.value ? 'nums font-semibold text-ink-900' : 'italic text-slate-500'} ${r.label.startsWith('Incident') ? 'line-clamp-3' : ''}`}>
                  {r.value || <span lang={lang}>{t(lang, 'sendkit.notAvailable')}</span>}
                </dd>
              </div>
              {r.value && <CopyButton lang={lang} text={r.value} label={t(lang, 'btn.copy')} className="shrink-0 !px-3" testId="portal-copy" />}
            </div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton lang={lang} text={all} label={t(lang, 'sendkit.copyAll')} testId="portal-copy-all" />
          <a
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl border border-brand-600 px-4 py-2 text-left text-[15px] font-semibold text-brand-700 transition-colors [overflow-wrap:anywhere] hover:bg-brand-50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
          >
            <span className="min-w-0">{t(lang, 'btn.openPortal')}</span> <ExternalIcon size={16} className="shrink-0" />
          </a>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-slate-200 p-3">
        <h3 className="text-[17px]">{t(lang, 'sendkit.email')}</h3>
        <p className="mt-1 text-[14px] text-slate-700">{t(lang, 'sendkit.emailHint')}</p>
        <a
          href={bankEmailUrl(EMAIL_SUBJECT, letter)}
          data-testid="bank-email"
          className="mt-3 inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-left text-[15px] [overflow-wrap:anywhere] font-semibold text-white shadow-card transition hover:bg-brand-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-600/40"
        >
          <SendIcon size={18} /> {t(lang, 'sendkit.emailBtn')}
        </a>
      </div>

      <div className="mt-3 rounded-xl border border-slate-200 p-3">
        <h3 className="mb-3 text-[17px]">{t(lang, 'sendkit.family')}</h3>
        <ShareButton lang={lang} text={share} testId="sendkit-share" />
      </div>
    </section>
  );
}
