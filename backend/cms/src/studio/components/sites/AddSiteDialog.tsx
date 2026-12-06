'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import { createSite } from '@/studio/actions';

/** "Volt Electricians" → "volt-electricians" */
const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Add a site (super-admins): name, slug and first domain, checked by the CMS. */
export function AddSiteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [domain, setDomain] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; fields: Record<string, string> } | null>(
    null,
  );

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await createSite({ name, slug, domain }).catch(() => ({
      ok: false as const,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    setPending(false);
    if (result.ok) {
      router.push(`/admin/studio/sites/${result.slug}`);
      return;
    }
    setError({
      message: result.message,
      fields: Object.fromEntries(
        result.fieldErrors.map((field) => [field.path.split('.')[0]!, field.message]),
      ),
    });
  };

  const input =
    'w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600';
  const fieldError = (name: string) =>
    error?.fields[name] && <p className="mt-1 text-xs text-red-600">{error.fields[name]}</p>;

  return (
    <dialog
      ref={dialog}
      // Closing on unmount (and React's mount-unmount-mount in development) queues a close
      // event that can arrive after the dialog is open again: only a closed dialog was closed.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      aria-labelledby="add-site-title"
      className="m-auto w-full max-w-md rounded-xl p-0 backdrop:bg-slate-900/40"
    >
      <form onSubmit={submit} className="space-y-4 p-6">
        <h2 id="add-site-title" className="text-lg font-semibold text-[#1b2440]">
          Add site
        </h2>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">Name</span>
          <input
            required
            autoFocus
            className={input}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!slugEdited) setSlug(slugify(event.target.value));
            }}
          />
          {fieldError('name')}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">Slug</span>
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            className={input}
            value={slug}
            onChange={(event) => {
              setSlugEdited(true);
              setSlug(event.target.value);
            }}
          />
          <p className="mt-1 text-xs text-slate-500">
            Used in addresses and code. Cannot change later.
          </p>
          {fieldError('slug')}
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">Domain</span>
          <input
            required
            placeholder="example.com"
            className={input}
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
          />
          <p className="mt-1 text-xs text-slate-500">More domains can be added later.</p>
          {fieldError('domains')}
        </label>
        {error && Object.keys(error.fields).length === 0 && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error.message}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {pending ? 'Adding…' : 'Add site'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
