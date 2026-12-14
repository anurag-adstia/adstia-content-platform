'use client';

import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';
import { button, ERROR_TEXT, FIELD, HELP, LABEL } from '@/studio/components/ui';

/** The design system's control and buttons (components/ui), under the names dialogs import. */
export const FORM_INPUT = FIELD;
export const PRIMARY_BUTTON = button({ variant: 'primary' });
export const DANGER_BUTTON = button({ variant: 'danger' });

/**
 * A modal form on the native <dialog>: focus stays inside, Escape and Cancel close it, and the
 * page behind cannot be used meanwhile.
 */
export function Modal({
  title,
  onClose,
  onSubmit,
  children,
  actions,
  cancelLabel = 'Cancel',
  size = 'md',
}: {
  title: string;
  onClose: () => void;
  onSubmit: (event: FormEvent) => void;
  children: ReactNode;
  /** The submit button(s); Cancel is added. */
  actions: ReactNode;
  cancelLabel?: string;
  /** md: a short form; lg: a form with a list to review (New page with AI's plan). */
  size?: 'md' | 'lg';
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      // Closing on unmount (and React's mount-unmount-mount in development) queues a close
      // event that can arrive after the dialog is open again: only a closed dialog was closed.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      aria-labelledby={titleId}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl p-0 shadow-xl backdrop:bg-scrim/50 backdrop:backdrop-blur-[2px] ${size === 'lg' ? 'max-w-2xl' : 'max-w-md'}`}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
        className="space-y-5 p-6"
      >
        <h2 id={titleId} className="text-lg font-semibold text-ink">
          {title}
        </h2>
        {children}
        <div className="-mx-6 -mb-6 flex flex-wrap justify-end gap-2 border-t border-line bg-sunken/60 px-6 py-4">
          <button type="button" onClick={onClose} className={button({ variant: 'secondary' })}>
            {cancelLabel}
          </button>
          {actions}
        </div>
      </form>
    </dialog>
  );
}

/** A labelled field of a modal form, with its error. */
export function FormField({
  label,
  error,
  help,
  children,
}: {
  label: string;
  error?: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className={LABEL}>{label}</span>
      {children}
      {help && <p className={HELP}>{help}</p>}
      {error && <p className={ERROR_TEXT}>{error}</p>}
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger-text"
    >
      {message}
    </p>
  );
}
