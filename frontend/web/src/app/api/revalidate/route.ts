import { SIGNATURE_HEADER, verifyBody, type RevalidateRequest } from '@adstia/sdk';
import { revalidatePath, revalidateTag } from 'next/cache';
import type { NextRequest } from 'next/server';
import { z } from 'zod';

import { getEnv } from '@/env';
import { forgetTag } from '@/lib/memo';

/**
 * Cache revalidation, called by the CMS's outbox delivery after content changes (design §8.1). Only
 * HMAC-signed requests younger than five minutes are accepted (§10).
 */
const bodySchema = z.object({
  tags: z.array(z.string().min(1).max(200)).max(200),
  paths: z.array(z.string().startsWith('/').max(2000)).max(200).optional(),
}) satisfies z.ZodType<RevalidateRequest>;

export async function POST(request: NextRequest) {
  const secret = getEnv().REVALIDATE_SECRET;
  if (!secret) return Response.json({ error: 'Revalidation is not configured' }, { status: 503 });

  const raw = await request.text();
  const verified = await verifyBody(secret, raw, request.headers.get(SIGNATURE_HEADER));
  if (!verified.ok) return Response.json({ error: verified.reason }, { status: 401 });

  let body: RevalidateRequest;
  try {
    body = bodySchema.parse(JSON.parse(raw));
  } catch {
    return Response.json({ error: 'Invalid body' }, { status: 400 });
  }

  for (const tag of body.tags) {
    // Expire now: the next request reads fresh content instead of a stale copy.
    revalidateTag(tag, { expire: 0 });
    forgetTag(tag);
  }
  for (const path of body.paths ?? []) revalidatePath(path);

  return Response.json({
    revalidated: body.tags.length + (body.paths?.length ?? 0),
    now: Date.now(),
  });
}
