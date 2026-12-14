'use client';

import { StudioLink as Link } from '@/studio/components/StudioLink';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ReactNode } from 'react';

import { FORM_INPUT, FormError, FormField, PRIMARY_BUTTON } from '@/studio/components/shell/Modal';
import { Icon } from '@/studio/components/shell/icons';
import { saveSiteRecord, type SiteSaveResult } from '@/studio/settings-actions';
import {
  SECTION_LABELS,
  SETTINGS_SECTIONS,
  settingsHref,
  type Member,
  type RedirectRow,
  type SettingsSection,
  type SiteRecord,
} from '@/studio/lib/settings';
import { ROLE_LABELS } from '@/studio/lib/sites';
import { cx, INPUT_BARE, INPUT_GROUP, PAGE, PageHeader } from '@/studio/components/ui';

/** Settings (studio-editor-in-content.md §8): its sections on the left, the section beside. */
export function SettingsView({
  siteSlug,
  section,
  hidden = [],
  children,
}: {
  siteSlug: string;
  section: SettingsSection;
  /** Sections not offered (AI knowledge while the studio's AI is off). */
  hidden?: SettingsSection[];
  children: ReactNode;
}) {
  return (
    <main className={PAGE}>
      <PageHeader title="Settings" />
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
        <nav aria-label="Settings" className="shrink-0 lg:w-52">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {SETTINGS_SECTIONS.filter((name) => !hidden.includes(name)).map((name) => (
              <li key={name}>
                <Link
                  href={settingsHref(siteSlug, name)}
                  aria-current={name === section ? 'page' : undefined}
                  className={cx(
                    'block rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                    name === section
                      ? 'bg-brand-soft text-brand-text'
                      : 'text-fg-muted hover:bg-slate-100 hover:text-fg',
                  )}
                >
                  {SECTION_LABELS[name]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label={SECTION_LABELS[section]} className="min-w-0 flex-1">
          {children}
        </section>
      </div>
    </main>
  );
}

const fieldError = (result: SiteSaveResult | null, path: string) =>
  result && !result.ok
    ? result.fieldErrors.find((error) => error.path === path || error.path.startsWith(`${path}.`))
        ?.message
    : undefined;

/** General: the site record. Only super-admins change the slug, status and domains. */
export function GeneralSettings({ site, superAdmin }: { site: SiteRecord; superAdmin: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(site.name);
  const [slug, setSlug] = useState(site.slug);
  const [status, setStatus] = useState(site.status);
  const [domains, setDomains] = useState(site.domains.join('\n'));
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<SiteSaveResult | null>(null);

  const save = async () => {
    setPending(true);
    setResult(null);
    const outcome = await saveSiteRecord(
      site.id,
      superAdmin ? { name, slug, status, domains } : { name },
    ).catch((): SiteSaveResult => ({
      ok: false,
      message: 'The CMS cannot be reached. Try again.',
      fieldErrors: [],
    }));
    setPending(false);
    setResult(outcome);
    if (!outcome.ok) return;
    // A new slug moves the studio's addresses too.
    if (superAdmin && slug !== site.slug) router.replace(settingsHref(slug));
    else router.refresh();
  };

  const locked = !superAdmin;
  return (
    <form
      className="max-w-xl space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h2 className="text-lg font-semibold text-fg">General</h2>
      <FormField label="Name" error={fieldError(result, 'name')}>
        <input
          required
          className={FORM_INPUT}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField
        label="Slug"
        error={fieldError(result, 'slug')}
        help="Used in code and the studio’s addresses. Only super-admins change it."
      >
        <input
          className={FORM_INPUT}
          value={slug}
          readOnly={locked}
          disabled={locked}
          onChange={(event) => setSlug(event.target.value)}
        />
      </FormField>
      <FormField label="Status" error={fieldError(result, 'status')}>
        <select
          className={FORM_INPUT}
          value={status}
          disabled={locked}
          onChange={(event) => setStatus(event.target.value as SiteRecord['status'])}
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive (hidden from the public)</option>
        </select>
      </FormField>
      <FormField
        label="Domains"
        error={fieldError(result, 'domains')}
        help="One per line, without https://. The first is the primary."
      >
        <textarea
          rows={3}
          className={FORM_INPUT}
          value={domains}
          readOnly={locked}
          disabled={locked}
          onChange={(event) => setDomains(event.target.value)}
        />
      </FormField>
      {locked && (
        <p className="text-xs text-fg-subtle">
          The slug, status and domains are changed by super-admins.
        </p>
      )}
      {result && !result.ok && result.fieldErrors.length === 0 && (
        <FormError message={result.message} />
      )}
      {result?.ok && (
        <p role="status" className="text-sm text-success-text">
          Saved.
        </p>
      )}
      <button type="submit" disabled={pending} className={PRIMARY_BUTTON}>
        {pending ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}

/** Members: who has a role on the site. Read-only: super-admins manage users in Payload. */
export function MembersSettings({
  members,
  superAdmin,
}: {
  members: Member[];
  superAdmin: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-fg">
          Members <span className="font-normal text-fg-subtle">· {members.length}</span>
        </h2>
        {superAdmin && (
          <Link
            href="/admin/collections/users"
            className="flex items-center gap-1 text-sm font-medium text-brand-text hover:underline"
          >
            Manage users in Payload <Icon name="external" width={14} height={14} />
          </Link>
        )}
      </div>
      <p className="mt-1 text-sm text-fg-subtle">Super-admins add people and change their roles.</p>
      <table className="mt-4 w-full text-sm">
        <thead className="border-b border-line text-left text-xs font-semibold text-fg-subtle">
          <tr>
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Role</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {members.map((member) => (
            <tr key={member.id}>
              <td className="py-2.5 font-medium text-fg">{member.name ?? '—'}</td>
              <td className="py-2.5 text-fg-muted">{member.email}</td>
              <td className="py-2.5">
                <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-medium text-success-text">
                  {ROLE_LABELS[member.role]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SOURCE_LABELS: Record<string, string> = {
  manual: 'Manual',
  auto: 'Page moved',
  migration: 'Migration',
};

/** Redirects: searchable, read-only; changes are made in Payload's Redirects. */
export function RedirectsSettings({ redirects }: { redirects: RedirectRow[] }) {
  const [search, setSearch] = useState('');
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? redirects.filter(
          (row) => row.from.toLowerCase().includes(q) || row.to.toLowerCase().includes(q),
        )
      : redirects;
  }, [redirects, search]);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-fg">
          Redirects <span className="font-normal text-fg-subtle">· {redirects.length}</span>
        </h2>
        <Link
          href="/admin/collections/redirects"
          className="flex items-center gap-1 text-sm font-medium text-brand-text hover:underline"
        >
          Change in Payload <Icon name="external" width={14} height={14} />
        </Link>
      </div>
      <p className="mt-1 text-sm text-fg-subtle">
        Moving or renaming a published page adds its redirect by itself.
      </p>
      <label className={cx(INPUT_GROUP, 'mt-4 min-w-56 flex-1 basis-64')}>
        <Icon name="search" width={16} height={16} className="shrink-0 text-fg-subtle" />
        <input
          type="search"
          aria-label="Search redirects"
          placeholder="Search by address…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={INPUT_BARE}
        />
      </label>
      <table className="mt-4 w-full text-sm">
        <thead className="border-b border-line text-left text-xs font-semibold text-fg-subtle">
          <tr>
            <th className="py-2">From</th>
            <th className="py-2">To</th>
            <th className="py-2">Type</th>
            <th className="py-2">Made by</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {shown.map((row) => (
            <tr key={row.id}>
              <td className="py-2.5 font-mono text-xs text-fg">{row.from}</td>
              <td className="py-2.5 font-mono text-xs text-fg-muted">{row.to}</td>
              <td className="py-2.5 text-fg-muted">{row.type}</td>
              <td className="py-2.5 text-fg-subtle">
                {SOURCE_LABELS[row.source ?? 'manual'] ?? row.source}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && (
        <p className="py-8 text-center text-sm text-fg-subtle">
          {redirects.length ? 'Nothing matches.' : 'No redirects yet.'}
        </p>
      )}
    </div>
  );
}
