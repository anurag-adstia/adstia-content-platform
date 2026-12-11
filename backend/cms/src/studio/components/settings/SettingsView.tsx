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
    <main className="mx-auto flex max-w-7xl gap-10 px-10 py-12">
      <nav aria-label="Settings" className="w-52 shrink-0">
        <h1 className="mb-4 text-3xl font-bold tracking-tight text-[#1b2440]">Settings</h1>
        <ul className="space-y-1">
          {SETTINGS_SECTIONS.filter((name) => !hidden.includes(name)).map((name) => (
            <li key={name}>
              <Link
                href={settingsHref(siteSlug, name)}
                aria-current={name === section ? 'page' : undefined}
                className={`block rounded-md px-3 py-2 text-sm font-medium ${
                  name === section
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {SECTION_LABELS[name]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <section aria-label={SECTION_LABELS[section]} className="min-w-0 flex-1 pt-14">
        {children}
      </section>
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
      <h2 className="text-lg font-semibold text-slate-900">General</h2>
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
        <p className="text-xs text-slate-500">
          The slug, status and domains are changed by super-admins.
        </p>
      )}
      {result && !result.ok && result.fieldErrors.length === 0 && (
        <FormError message={result.message} />
      )}
      {result?.ok && (
        <p role="status" className="text-sm text-emerald-700">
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
        <h2 className="text-lg font-semibold text-slate-900">
          Members <span className="font-normal text-slate-500">· {members.length}</span>
        </h2>
        {superAdmin && (
          <Link
            href="/admin/collections/users"
            className="flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline"
          >
            Manage users in Payload <Icon name="external" width={14} height={14} />
          </Link>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-500">Super-admins add people and change their roles.</p>
      <table className="mt-4 w-full text-sm">
        <thead className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
          <tr>
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Role</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {members.map((member) => (
            <tr key={member.id}>
              <td className="py-2.5 font-medium text-slate-800">{member.name ?? '—'}</td>
              <td className="py-2.5 text-slate-600">{member.email}</td>
              <td className="py-2.5">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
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
        <h2 className="text-lg font-semibold text-slate-900">
          Redirects <span className="font-normal text-slate-500">· {redirects.length}</span>
        </h2>
        <Link
          href="/admin/collections/redirects"
          className="flex items-center gap-1 text-sm font-medium text-teal-800 hover:underline"
        >
          Change in Payload <Icon name="external" width={14} height={14} />
        </Link>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Moving or renaming a published page adds its redirect by itself.
      </p>
      <label className="mt-4 flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 focus-within:border-teal-600">
        <Icon name="search" width={18} height={18} className="text-slate-400" />
        <input
          type="search"
          aria-label="Search redirects"
          placeholder="Search by address…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full py-2 text-sm outline-none"
        />
      </label>
      <table className="mt-4 w-full text-sm">
        <thead className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500">
          <tr>
            <th className="py-2">From</th>
            <th className="py-2">To</th>
            <th className="py-2">Type</th>
            <th className="py-2">Made by</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {shown.map((row) => (
            <tr key={row.id}>
              <td className="py-2.5 font-mono text-xs text-slate-800">{row.from}</td>
              <td className="py-2.5 font-mono text-xs text-slate-600">{row.to}</td>
              <td className="py-2.5 text-slate-600">{row.type}</td>
              <td className="py-2.5 text-slate-500">
                {SOURCE_LABELS[row.source ?? 'manual'] ?? row.source}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {shown.length === 0 && (
        <p className="py-8 text-center text-sm text-slate-500">
          {redirects.length ? 'Nothing matches.' : 'No redirects yet.'}
        </p>
      )}
    </div>
  );
}
