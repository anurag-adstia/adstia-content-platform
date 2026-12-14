'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { createSite } from '@/studio/actions';
import { FormError, FormField, Modal, PRIMARY_BUTTON } from '@/studio/components/shell/Modal';
import { FIELD } from '@/studio/components/ui';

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
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [domain, setDomain] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ message: string; fields: Record<string, string> } | null>(
    null,
  );

  const submit = async (_event: FormEvent) => {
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

  const fieldError = (name: string) => error?.fields[name];

  return (
    <Modal
      title="Add site"
      onClose={onClose}
      onSubmit={(event) => void submit(event)}
      actions={
        <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
          {pending ? 'Adding…' : 'Add site'}
        </button>
      }
    >
      <FormField label="Name" error={fieldError('name')}>
        <input
          required
          autoFocus
          className={FIELD}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (!slugEdited) setSlug(slugify(event.target.value));
          }}
        />
      </FormField>
      <FormField
        label="Slug"
        help="Used in addresses and code. Cannot change later."
        error={fieldError('slug')}
      >
        <input
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          className={FIELD}
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(event.target.value);
          }}
        />
      </FormField>
      <FormField
        label="Domain"
        help="More domains can be added later."
        error={fieldError('domains')}
      >
        <input
          required
          placeholder="example.com"
          className={FIELD}
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
        />
      </FormField>
      <FormError message={error && Object.keys(error.fields).length === 0 ? error.message : null} />
    </Modal>
  );
}
