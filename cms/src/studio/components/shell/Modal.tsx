'use client';

import { useEffect, useId, useRef, type FormEvent, type ReactNode } from 'react';

export const FORM_INPUT =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';
export const PRIMARY_BUTTON =
  'rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60';
export const DANGER_BUTTON =
  'rounded-md bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60';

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
      className={`m-auto w-full rounded-xl p-0 backdrop:bg-slate-900/40 ${size === 'lg' ? 'max-w-2xl' : 'max-w-md'}`}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
        className="space-y-4 p-6"
      >
        <h2 id={titleId} className="text-lg font-semibold text-[#1b2440]">
          {title}
        </h2>
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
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
      <span className="mb-1 block text-xs font-semibold text-slate-700">{label}</span>
      {children}
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </label>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
      {message}
    </p>
  );
}
