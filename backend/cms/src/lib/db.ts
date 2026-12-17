import type { PostgresAdapter } from '@payloadcms/db-postgres';
import type { PayloadRequest } from 'payload';

/**
 * The Drizzle instance for raw SQL: the request's open transaction if there is one, so raw
 * statements commit or roll back together with the Local API calls around them.
 * (Mirrors @payloadcms/drizzle's getTransaction, which isn't exported.)
 */
export async function drizzleFor(req: PayloadRequest) {
  const adapter = req.payload.db as unknown as PostgresAdapter;
  const transactionID = req.transactionID ? await req.transactionID : undefined;
  return (transactionID && adapter.sessions?.[transactionID]?.db) || adapter.drizzle;
}
