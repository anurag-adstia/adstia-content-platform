'use server';

import type { FieldError } from '@adstia/sdk';

import { actionEditor } from '@/studio/lib/cms';
import { domainsOf } from '@/studio/lib/settings';

/** Settings → General (studio-editor-in-content.md §8). Payload's access decides the rest. */

export type SiteSaveResult =
  { ok: true } | { ok: false; message: string; fieldErrors: FieldError[] };

const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/**
 * Saves the site record. Site admins send the name; super-admins also the slug, status and
 * domains (any other user's change to those is refused by Payload's field access).
 */
export async function saveSiteRecord(
  siteId: number,
  input: { name: string; slug?: string; status?: string; domains?: string },
): Promise<SiteSaveResult> {
  if (!positive(siteId)) return { ok: false, message: 'Bad request.', fieldErrors: [] };
  const name = String(input?.name ?? '').trim();
  if (!name) {
    return {
      ok: false,
      message: 'Give the site a name.',
      fieldErrors: [{ path: 'name', message: 'Give the site a name.' }],
    };
  }
  const cms = await actionEditor();
  if (!cms)
    return { ok: false, message: 'Your session has ended. Sign in again.', fieldErrors: [] };
  const data: Parameters<typeof cms.updateSite>[1] = { name };
  if (typeof input.slug === 'string') data.slug = input.slug.trim();
  if (input.status === 'active' || input.status === 'inactive') data.status = input.status;
  if (typeof input.domains === 'string') data.domains = domainsOf(input.domains);
  try {
    const result = await cms.updateSite(siteId, data);
    if (result.ok) return { ok: true };
    return {
      ok: false,
      message: result.status === 403 ? 'You may not change this site.' : result.message,
      fieldErrors: result.fieldErrors,
    };
  } catch {
    return { ok: false, message: 'The CMS cannot be reached. Try again.', fieldErrors: [] };
  }
}
