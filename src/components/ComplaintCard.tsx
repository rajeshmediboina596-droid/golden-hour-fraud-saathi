import { useState } from 'react';
import { bankName, extract, formatINR, formatPhone, isValidUpi, maskSensitive } from '../lib/extract';
import type { Complaint } from '../lib/generate/complaint';
import { fraudLabel, localizeTime, t, type StrKey } from '../lib/i18n';
import { FRAUD_TYPES, type Fields, type FraudType, type Lang } from '../lib/types';
import { CopyButton } from './CopyButton';
import { DocIcon, EditIcon } from './Icons';
import { ReadAloudButton } from './ReadAloudButton';
import { TranslateToggle } from './TranslateToggle';

type EditKey = 'amount' | 'bank' | 'time' | 'fraudType' | 'fraudsterPhone' | 'fraudsterUpi' | 'utr' | 'accountLast4';

const ROWS: Array<{ key: EditKey; label: StrKey }> = [
  { key: 'amount', label: 'fields.amount' },
  { key: 'bank', label: 'fields.bank' },
  { key: 'accountLast4', label: 'fields.account' },
  { key: 'time', label: 'fields.time' },
  { key: 'fraudType', label: 'fields.fraudType' },
  { key: 'fraudsterPhone', label: 'fields.phone' },
  { key: 'fraudsterUpi', label: 'fields.upi' },
  { key: 'utr', label: 'fields.utr' },
];

function display(key: EditKey, f: Fields, lang: Lang): string | undefined {
  switch (key) {
    case 'amount':
      return f.amount ? formatINR(f.amount) : undefined;
    case 'bank':
      return f.bank ? bankName(f.bank) : undefined;
    case 'time':
      return f.time ? localizeTime(f.time.label, lang) : undefined;
    case 'fraudType':
      return f.fraudType ? fraudLabel(lang, f.fraudType) : undefined;
    case 'fraudsterPhone':
      return f.fraudsterPhone ? formatPhone(f.fraudsterPhone) : undefined;
    default:
      return f[key] || undefined;
  }
}

const REQUIRED_EDIT: EditKey[] = ['amount', 'bank', 'time'];

export type EditResult = { patch: Partial<Fields> } | { error: 'edit.invalid' | 'edit.secret' | 'edit.required' };

/** Turn a typed correction into a field value (same parser as voice), or say why it can't be used. */
export function parseEdit(key: EditKey, raw: string): EditResult {
  const v = raw.trim();
  if (!v) return REQUIRED_EDIT.includes(key) ? { error: 'edit.required' } : { patch: { [key]: null } as unknown as Partial<Fields> };
  // never accept an OTP / card number (a UTR or phone is long enough not to look like one)
  if (key !== 'utr' && key !== 'fraudsterPhone' && maskSensitive(v).count > 0) return { error: 'edit.secret' };
  if ((key === 'utr' || key === 'fraudsterPhone') && /^\s*\d{4,7}\s*$/.test(v)) return { error: 'edit.secret' };
  const patch = parseValue(key, v);
  return patch ? { patch } : { error: 'edit.invalid' };
}

function parseValue(key: EditKey, v: string): Partial<Fields> | null {
  switch (key) {
    case 'amount': {
      const a = extract(v, { expect: 'amount' }).fields.amount ?? Number(v.replace(/[^\d.]/g, ''));
      return a > 0 ? { amount: a } : null;
    }
    case 'bank':
      return { bank: extract(v, { expect: 'bank' }).fields.bank ?? v };
    case 'time':
      return { time: extract(v, { expect: 'time' }).fields.time ?? { label: v } };
    case 'fraudType':
      return FRAUD_TYPES.includes(v as FraudType) ? { fraudType: v as FraudType, fraudTags: [v as FraudType] } : null;
    case 'fraudsterPhone': {
      const d = v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
      return d.length >= 8 && d.length <= 13 ? { fraudsterPhone: d } : null;
    }
    case 'fraudsterUpi':
      return isValidUpi(v) ? { fraudsterUpi: v.toLowerCase() } : null;
    case 'utr': {
      const u = v.replace(/[\s-]+/g, '').toUpperCase();
      // a UTR is 12 digits, or a 9-22 character reference; never a 16-digit card that passes the checksum
      if (!/^[A-Z0-9]{9,22}$/.test(u) || (/^\d{13,19}$/.test(u) && maskSensitive(u).count > 0)) return null;
      return { utr: u };
    }
    case 'accountLast4': {
      const d = v.replace(/\D/g, '');
      return d.length >= 3 ? { accountLast4: d.slice(-4) } : null;
    }
  }
}

interface Props {
  lang: Lang;
  fields: Fields;
  complaint: Complaint;
  onEdit: (patch: Partial<Fields>) => void;
  /** Sarvam translation is on: offer the description in the person's language */
  translate?: boolean;
}

export function ComplaintCard({ lang, fields, complaint, onEdit, translate = false }: Props) {
  const [editing, setEditing] = useState<EditKey | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<StrKey | null>(null);

  const save = () => {
    if (!editing) return;
    const r = parseEdit(editing, draft);
    if ('error' in r) {
      setError(r.error);
      return;
    }
    onEdit(r.patch);
    setEditing(null);
    setError(null);
  };

  return (
    <section aria-labelledby="complaint-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card" data-testid="complaint-card">
      <h2 id="complaint-title" className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-900">
        <DocIcon size={20} className="text-brand-700" />
        {t(lang, 'result.complaint')}
      </h2>
      <dl className="divide-y divide-slate-100">
        {ROWS.map(({ key, label }) => {
          const value = display(key, fields, lang);
          const isEditing = editing === key;
          // account last-4 is only shown when known; both fraudster rows always show so either can be added
          if (!value && !isEditing && key === 'accountLast4') return null;
          return (
            <div key={key} className="py-2" data-testid={`row-${key}`}>
              <dt className="text-sm font-semibold text-slate-700">{t(lang, label)}</dt>
              {isEditing ? (
                <dd className="mt-1">
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      save();
                    }}
                  >
                    {key === 'fraudType' ? (
                      <select
                        aria-label={t(lang, label)}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-2 text-base"
                      >
                        <option value="">—</option>
                        {FRAUD_TYPES.map((f) => (
                          <option key={f} value={f}>
                            {fraudLabel(lang, f)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        autoFocus
                        aria-label={t(lang, label)}
                        data-testid={`edit-${key}`}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        inputMode={key === 'amount' || key === 'fraudsterPhone' || key === 'accountLast4' ? 'numeric' : 'text'}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-base focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100"
                      />
                    )}
                    <button type="submit" data-testid={`save-${key}`} className="min-h-[44px] rounded-xl bg-brand-600 px-4 font-semibold text-white">
                      {t(lang, 'btn.save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null);
                        setError(null);
                      }}
                      className="min-h-[44px] rounded-xl px-3 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {t(lang, 'btn.cancel')}
                    </button>
                  </form>
                  {error && (
                    <p role="alert" className="mt-1 text-sm text-danger-700" data-testid="edit-error">
                      {t(lang, error)}
                    </p>
                  )}
                </dd>
              ) : (
                <dd className="flex items-center justify-between gap-2">
                  <span className={`min-w-0 text-base font-semibold [overflow-wrap:anywhere] ${value ? 'text-navy-900' : 'text-warn-700'}`}>{value ?? t(lang, 'result.notGiven')}</span>
                  <button
                    type="button"
                    data-testid={`edit-btn-${key}`}
                    onClick={() => {
                      setEditing(key);
                      setError(null);
                      setDraft(key === 'fraudType' ? (fields.fraudType ?? '') : key === 'amount' ? String(fields.amount ?? '') : key === 'time' ? (fields.time?.label ?? '') : key === 'bank' ? (fields.bank ? bankName(fields.bank) : '') : String(fields[key] ?? ''));
                    }}
                    aria-label={`${t(lang, 'btn.edit')}: ${t(lang, label)}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  >
                    <EditIcon size={18} />
                  </button>
                </dd>
              )}
            </div>
          );
        })}
      </dl>
      {complaint.lines.some((l) => l.missing) && <p className="mt-2 text-sm text-warn-700">{t(lang, 'result.missingWarn')}</p>}
      <details className="mt-3 rounded-xl bg-slate-50 p-3">
        <summary className="min-h-[44px] cursor-pointer py-2.5 text-[15px] font-semibold text-navy-900">{t(lang, 'result.complaintText')}</summary>
        <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-[15px] leading-relaxed text-slate-700" data-testid="complaint-text">
          {complaint.text}
        </pre>
      </details>
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton lang={lang} text={complaint.text} label={t(lang, 'btn.copyComplaint')} testId="copy-complaint" />
        <ReadAloudButton lang={lang} text={complaint.text} speechLang="en" label={lang === 'en' ? undefined : t(lang, 'btn.readAloudEn')} testId="read-complaint" />
      </div>
      {complaint.ownWords && (
        <p className="mt-2 text-sm text-ok-700" data-testid="own-words-note">
          {t(lang, 'tr.ownWords')}
        </p>
      )}
      {translate && <TranslateToggle lang={lang} text={complaint.description} testId="translate-complaint" />}
    </section>
  );
}
