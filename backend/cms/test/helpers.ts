import config from '@payload-config';
import { getPayload, type Payload, type PayloadRequest } from 'payload';

import { migrations } from '../src/migrations';

let instance: Payload | undefined;

/** One Payload instance per test file, migrated to the committed schema. */
export async function testPayload(): Promise<Payload> {
  if (instance) return instance;
  instance = await getPayload({ config });
  // Pass the bundled list: loading migration files from disk would go through Node's own
  // type stripping, which rejects the type-only imports Payload generates.
  await instance.db.migrate({
    migrations: migrations as unknown as NonNullable<
      Parameters<Payload['db']['migrate']>[0]
    >['migrations'],
  });
  return instance;
}

type SiteRole = 'site-admin' | 'editor' | 'reviewer';

/** Creates a user and returns it shaped like an authenticated request user. */
export async function makeUser(
  payload: Payload,
  email: string,
  role: 'super-admin' | 'member',
  sites: { site: number; role: SiteRole }[] = [],
): Promise<PayloadRequest['user']> {
  const user = await payload.create({
    collection: 'users',
    data: { email, password: 'test-password-123', role, sites },
    overrideAccess: true,
  });
  return { ...user, collection: 'users' } as PayloadRequest['user'];
}

export async function makeSite(payload: Payload, slug: string) {
  return payload.create({
    collection: 'sites',
    data: { name: slug, slug, status: 'active', domains: [{ domain: `${slug}.test` }] },
    overrideAccess: true,
  });
}

/**
 * Asserts a Payload ValidationError on `field` whose message matches `pattern`. The error's own
 * message is generic ("The following field is invalid: slug"); the detail is in data.errors.
 */
export async function expectValidationError(
  promise: Promise<unknown>,
  field: string,
  pattern: RegExp,
) {
  const error = await promise.then(
    () => {
      throw new Error(`Expected a validation error on "${field}", but the operation succeeded.`);
    },
    (caught: unknown) => caught as { data?: { errors?: { path?: string; message?: string }[] } },
  );
  const errors = error.data?.errors ?? [];
  const match = errors.find((e) => e.path === field);
  if (!match || !pattern.test(match.message ?? '')) {
    throw new Error(
      `Expected "${field}" to fail with ${pattern}, got: ${JSON.stringify(errors.length ? errors : String(error))}`,
    );
  }
}
