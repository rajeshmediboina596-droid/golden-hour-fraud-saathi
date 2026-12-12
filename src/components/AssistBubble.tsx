import type { AssistMessage, AssistReply } from '../lib/assist/state';
import { t } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { AlertIcon, DocIcon, ShieldIcon, SparkIcon, SpeakerIcon } from './Icons';

/** What gets spoken aloud: the guidance, not the footer (channels / verify note are on screen). */
export function spokenText(r: AssistReply): string {
  if (r.source === 'ai') return r.text;
  return [...r.intro, ...r.steps.map((s, i) => `${i + 1}. ${s}`), r.question].filter(Boolean).join(' ');
}

interface Props {
  message: AssistMessage;
  lang: Lang;
  onReplay?: (text: string, lang: Lang) => void;
  onPrepare?: () => void;
  /** show the "Prepare my complaint" button on this reply */
  showPrepare?: boolean;
  /** text still streaming in from the AI */
  streaming?: boolean;
}

function Avatar({ ai }: { ai?: boolean }) {
  return (
    <span className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm" aria-hidden>
      {ai ? <SparkIcon size={16} /> : <ShieldIcon size={16} />}
    </span>
  );
}

export function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end motion-safe:animate-rise" data-testid="assist-user">
      <p className="min-w-0 max-w-[85%] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-2xl rounded-br-md bg-gradient-to-br from-brand-600 to-brand-700 px-4 py-2.5 text-[17px] leading-relaxed text-white shadow-sm">{text}</p>
    </div>
  );
}

export function AssistBubble({ message, lang, onReplay, onPrepare, showPrepare, streaming }: Props) {
  if (message.role === 'user') return <UserBubble text={message.text} />;
  const r = message.reply;
  const ai = r?.source === 'ai';
  return (
    <div
      className="flex items-end gap-2 motion-safe:animate-rise"
      data-testid="assist-reply"
      data-source={r?.source}
      data-playbooks={r?.playbooks.join(' ')}
      lang={r?.lang}
    >
      <Avatar ai={ai} />
      <div className={`min-w-0 max-w-[90%] rounded-2xl rounded-bl-md border bg-white px-4 py-3 text-[17px] leading-relaxed text-ink-900 shadow-sm ${r?.danger ? 'border-danger-600/40' : 'border-slate-200'}`}>
        {!r || ai ? (
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]" data-testid="assist-text">
            {message.text}
            {streaming && <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-brand-600 align-baseline" aria-hidden />}
          </p>
        ) : (
          <div className="space-y-1.5" data-testid="assist-text">
            {r.intro.map((line, i) => (
              <p key={i} className={`[overflow-wrap:anywhere] ${r.danger && i === 0 ? 'flex items-start gap-1.5 font-semibold text-danger-700' : ''}`}>
                {r.danger && i === 0 && <AlertIcon size={18} className="mt-1 shrink-0" />}
                {line}
              </p>
            ))}
            {r.steps.length > 0 && (
              <ol className="mt-1 space-y-1.5" data-testid="assist-steps">
                {r.steps.map((s, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[13px] font-bold text-brand-700 ring-1 ring-brand-100">{i + 1}</span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{s}</span>
                  </li>
                ))}
              </ol>
            )}
            {r.question && (
              <p className="mt-1 rounded-xl bg-amber-50 px-3 py-2 font-semibold text-ink-900 ring-1 ring-amber-200" data-testid="assist-question">
                {r.question}
              </p>
            )}
            {r.channels && <p className="pt-1 text-[14px] font-semibold text-slate-700">{r.channels}</p>}
          </div>
        )}
        {!streaming && (
          <p className="mt-1.5 flex items-center gap-1 text-[12.5px] leading-snug text-slate-600" data-testid="assist-verify">
            <AlertIcon size={13} className="shrink-0" />
            {ai ? `${t(lang, 'assist.aiWrote')}. ` : ''}
            {t(lang, 'assist.verify')}
          </p>
        )}
        {!streaming && (showPrepare || onReplay) && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {showPrepare && onPrepare && (
              <button
                type="button"
                onClick={onPrepare}
                data-testid="assist-prepare"
                className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-left text-[15px] font-semibold text-white shadow-sm [overflow-wrap:anywhere] transition hover:bg-brand-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
              >
                <DocIcon size={18} className="shrink-0" /> <span className="min-w-0">{t(lang, 'assist.prepare')}</span>
              </button>
            )}
            {onReplay && r && (
              <button
                type="button"
                onClick={() => onReplay(spokenText(r), r.lang)}
                aria-label={t(lang, 'btn.readAloud')}
                className="flex h-11 w-11 items-center justify-center rounded-full text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                <SpeakerIcon size={18} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** "AI mode" / "Offline mode", plus "AI key not set" when the server has no key. */
export function ModeBadge({ lang, aiAvailable, aiOn, reason = 'no-key' }: { lang: Lang; aiAvailable: boolean | null; aiOn: boolean; reason?: string }) {
  if (aiAvailable === null) return null;
  const ai = aiAvailable && aiOn;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5" data-testid="mode-badge" data-mode={ai ? 'ai' : 'offline'}>
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold ring-1 ${
          ai ? 'bg-ok-50 text-ok-700 ring-ok-600/30' : 'bg-slate-100 text-slate-700 ring-slate-300'
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${ai ? 'bg-ok-600' : 'bg-slate-500'}`} aria-hidden />
        {ai ? t(lang, 'mode.ai') : t(lang, 'mode.offline')}
      </span>
      {!aiAvailable && (
        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-[12.5px] font-semibold text-amber-800 ring-1 ring-amber-200" data-testid="key-not-set">
          {/* say why: a key that is set but out of credits is not "key not set" */}
          {t(lang, reason === 'no-credits' ? 'mode.noCredits' : reason === 'bad-key' ? 'mode.badKey' : 'mode.keyNotSet')}
        </span>
      )}
    </div>
  );
}
