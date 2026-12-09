import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

import { contentSizeOf } from '../lib/contentSize';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages" ADD COLUMN "content_size" numeric;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_content_size" numeric;`);

  // Backfill, as setContentSize would have stored it: the page row from the page as it is,
  // its latest version from the latest version (a draft may be bigger or smaller).
  // A new database has no pages to backfill. Skip it there: the Local API reads with today's
  // schema, which can have columns that later migrations have not added yet.
  const { rows } = await db.execute(sql`select exists (select 1 from "payload"."pages") as any`);
  if (!(rows[0] as { any?: boolean } | undefined)?.any) {
    payload.logger.info('content_size: no pages to backfill');
    return;
  }
  const read = {
    collection: 'pages',
    depth: 0,
    pagination: false,
    overrideAccess: true,
    req,
  } as const;
  const [live, latest] = await Promise.all([
    payload.find({ ...read, draft: false }),
    payload.find({ ...read, draft: true }),
  ]);
  for (const doc of live.docs) {
    const size = contentSizeOf(doc as unknown as Record<string, unknown>);
    await db.execute(sql`update "payload"."pages" set content_size = ${size} where id = ${doc.id}`);
  }
  for (const doc of latest.docs) {
    const size = contentSizeOf(doc as unknown as Record<string, unknown>);
    await db.execute(sql`
      update "payload"."_pages_v" set version_content_size = ${size}
       where parent_id = ${doc.id} and latest = true`);
  }
  payload.logger.info(`content_size: backfilled ${live.docs.length} pages`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages" DROP COLUMN "content_size";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_content_size";`);
}
