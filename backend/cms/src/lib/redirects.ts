import type { PayloadRequest } from 'payload';

export interface RedirectRow {
  id: number | string;
  from: string;
  to: string;
}

export interface RedirectPlan {
  create: { from: string; to: string } | null;
  update: { id: RedirectRow['id']; to: string }[];
  remove: RedirectRow['id'][];
}

/**
 * What to change in a site's redirects when a published URL moves from `from` to `to`.
 * - Existing redirects that pointed at `from` now point at `to` (no redirect chains).
 * - A redirect away from `to` is removed: a real page lives there now.
 * - Redirects that would loop (from === to) are removed.
 * - Then `from` → `to` is created, or the existing redirect from `from` is updated.
 */
export function planMove(existing: readonly RedirectRow[], from: string, to: string): RedirectPlan {
  const plan: RedirectPlan = { create: null, update: [], remove: [] };
  if (from === to) return plan;

  let hasFrom = false;
  for (const row of existing) {
    if (row.from === to) {
      plan.remove.push(row.id);
    } else if (row.from === from) {
      hasFrom = true;
      if (row.to !== to) plan.update.push({ id: row.id, to });
    } else if (row.to === from) {
      plan.update.push({ id: row.id, to });
    }
  }
  if (!hasFrom) plan.create = { from, to };
  return plan;
}

/** Applies `planMove` for one site inside the request's transaction. */
export async function recordMove(
  req: PayloadRequest,
  site: number | string,
  from: string,
  to: string,
): Promise<void> {
  if (from === to) return;
  const { docs } = await req.payload.find({
    collection: 'redirects',
    where: {
      and: [
        { site: { equals: site } },
        { or: [{ from: { equals: from } }, { from: { equals: to } }, { to: { equals: from } }] },
      ],
    },
    depth: 0,
    limit: 0,
    pagination: false,
    overrideAccess: true,
    req,
  });
  const plan = planMove(docs as RedirectRow[], from, to);

  for (const id of plan.remove) {
    await req.payload.delete({ collection: 'redirects', id, overrideAccess: true, req });
  }
  for (const { id, to: target } of plan.update) {
    await req.payload.update({
      collection: 'redirects',
      id,
      data: { to: target },
      overrideAccess: true,
      req,
    });
  }
  if (plan.create) {
    await req.payload.create({
      collection: 'redirects',
      data: { site: Number(site), ...plan.create, type: '301', source: 'auto' },
      overrideAccess: true,
      req,
    });
  }
}

/** A page was published at `path`: a redirect away from it would hide the page. */
export async function clearRedirectsFrom(
  req: PayloadRequest,
  site: number | string,
  path: string,
): Promise<void> {
  await req.payload.delete({
    collection: 'redirects',
    where: { and: [{ site: { equals: site } }, { from: { equals: path } }] },
    overrideAccess: true,
    req,
  });
}
