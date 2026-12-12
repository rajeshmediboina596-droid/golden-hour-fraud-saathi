import { useEffect, useId, useRef, type ReactNode } from "react";
import { RestartIcon } from "./Icons";

/**
 * Splits "Start a new chat? This chat will be deleted." into a short question (the title)
 * and the consequence (the description), so one translated string gives both lines.
 * Strings without a question mark become a title only.
 */
export function splitQuestion(text: string): { title: string; body: string } {
  const at = text.search(/[?？]/);
  if (at < 0 || at >= text.trim().length - 1)
    return { title: text.trim(), body: "" };
  return {
    title: text.slice(0, at + 1).trim(),
    body: text.slice(at + 1).trim(),
  };
}

type Props = {
  open: boolean;
  /** The full question, e.g. "Start a new conversation? This chat will be deleted from this phone." */
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  icon?: ReactNode;
  testId?: string;
};

/**
 * In-app replacement for window.confirm: the browser popup shows the site's address,
 * cannot be styled or translated, and looks like a warning to a frightened person.
 *
 * Built on the native <dialog> element with showModal(), so the page behind it is inert,
 * focus stays inside, Escape cancels and it sits above the sticky header.
 * Phones get a bottom sheet within thumb reach; wider screens a centred card.
 * The safe choice (Cancel) has focus first, so a stray Enter never deletes anything.
 */
export function ConfirmDialog({
  open,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  icon,
  testId = "confirm-dialog",
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const bodyId = useId();
  const { title, body } = splitQuestion(message);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement as HTMLElement | null;
      if (typeof d.showModal === "function") d.showModal();
      else d.setAttribute("open", "");
      cancelBtn.current?.focus();
    } else if (!open && d.open) {
      if (typeof d.close === "function") d.close();
      else d.removeAttribute("open");
      // give focus back to the button that opened the dialog
      opener.current?.focus?.();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={body ? bodyId : undefined}
      data-testid={testId}
      // Escape: the browser fires "cancel"; route it through our state instead of letting it close itself
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      // a tap on the dimmed area (outside the card) cancels
      onClick={(e) => {
        if (
          e.target === e.currentTarget ||
          e.target === e.currentTarget.firstElementChild
        )
          onCancel();
      }}
      // The dialog itself is the full-screen dim layer (::backdrop paints inconsistently across
      // browsers and screenshots). open:flex only: a closed <dialog> must stay display:none.
      className="confirm-dialog fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-[rgba(24,25,26,0.55)] p-0 text-slate-700 backdrop:bg-transparent open:flex"
    >
      <div className="flex w-full items-end justify-center sm:items-center sm:px-4">
        <div className="w-full sm:max-w-md rounded-t-3xl border border-slate-200 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_40px_rgba(24,25,26,0.18)] motion-safe:animate-rise sm:rounded-3xl sm:px-6 sm:pb-6 sm:pt-6 sm:shadow-[0_24px_60px_rgba(24,25,26,0.25)]">
          {/* grab handle: says "sheet" on phones */}
          <div
            className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden"
            aria-hidden
          />
          <div className="flex items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700"
              aria-hidden
            >
              {icon ?? <RestartIcon size={22} />}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <h2
                id={titleId}
                className="text-[19px] leading-snug text-ink-900 [text-wrap:balance]"
              >
                {title}
              </h2>
              {body && (
                <p
                  id={bodyId}
                  className="mt-1.5 text-[16px] leading-relaxed text-slate-700"
                >
                  {body}
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              ref={cancelBtn}
              type="button"
              onClick={onCancel}
              data-testid={`${testId}-cancel`}
              className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 text-[16px] font-semibold text-ink-900 transition hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-600/40"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              data-testid={`${testId}-confirm`}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 text-[16px] font-semibold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-600/40"
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
