import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_b_page_sec_card_grid" AS ENUM('auto', '1', '2', '3', '4');
  CREATE TYPE "payload"."enum_pages_b_page_sec_gap" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "payload"."enum_pages_b_page_sec_items_align" AS ENUM('left', 'center', 'right');
  CREATE TYPE "payload"."enum___pages_v_b_page_sec_v_card_grid" AS ENUM('auto', '1', '2', '3', '4');
  CREATE TYPE "payload"."enum___pages_v_b_page_sec_v_gap" AS ENUM('small', 'medium', 'large');
  CREATE TYPE "payload"."enum___pages_v_b_page_sec_v_items_align" AS ENUM('left', 'center', 'right');
  ALTER TABLE "payload"."pages_b_page_sec" ADD COLUMN "card_grid" "payload"."enum_pages_b_page_sec_card_grid";
  ALTER TABLE "payload"."pages_b_page_sec" ADD COLUMN "gap" "payload"."enum_pages_b_page_sec_gap";
  ALTER TABLE "payload"."pages_b_page_sec" ADD COLUMN "items_align" "payload"."enum_pages_b_page_sec_items_align";
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" ADD COLUMN "card_grid" "payload"."enum___pages_v_b_page_sec_v_card_grid";
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" ADD COLUMN "gap" "payload"."enum___pages_v_b_page_sec_v_gap";
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" ADD COLUMN "items_align" "payload"."enum___pages_v_b_page_sec_v_items_align";`)
  await clearImportedDefaultTabs(db)
}

/**
 * The Tabs block's default tab was imported from Storyblok (2, 3 or 4), where the site never read
 * it: the first tab always opened. The site now honours it (studio-admin.md §28), so the imported
 * values are cleared and every page keeps opening its first tab. In block tables and in Tabs
 * blocks inside rich text (JSON), for pages, versions and saved sections. Not undone by down().
 */
async function clearImportedDefaultTabs(db: MigrateUpArgs['db']): Promise<void> {
  const tables = await db.execute(sql`
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'payload' AND column_name = 'default_tab'`)
  for (const { table_name } of tables.rows as { table_name: string }[]) {
    await db.execute(sql.raw(`UPDATE "payload"."${table_name}" SET "default_tab" = NULL`))
  }

  const columns = await db.execute(sql`
    SELECT c.table_name, c.column_name FROM information_schema.columns c
    JOIN information_schema.columns k
      ON k.table_schema = c.table_schema AND k.table_name = c.table_name AND k.column_name = 'id'
    WHERE c.table_schema = 'payload' AND c.data_type = 'jsonb'`)
  for (const { table_name, column_name } of columns.rows as {
    table_name: string
    column_name: string
  }[]) {
    const rows = await db.execute(
      sql.raw(
        `SELECT "id", "${column_name}" AS value FROM "payload"."${table_name}"
         WHERE "${column_name}"::text LIKE '%"blockType": "tabs"%'`,
      ),
    )
    for (const row of rows.rows as { id: unknown; value: unknown }[]) {
      let changed = false
      const visit = (node: unknown): void => {
        if (Array.isArray(node)) return node.forEach(visit)
        if (!node || typeof node !== 'object') return
        const record = node as Record<string, unknown>
        if (record.blockType === 'tabs' && record.defaultTab != null) {
          record.defaultTab = null
          changed = true
        }
        Object.values(record).forEach(visit)
      }
      visit(row.value)
      if (changed) {
        await db.execute(
          sql`UPDATE ${sql.identifier('payload')}.${sql.identifier(table_name)}
              SET ${sql.identifier(column_name)} = ${JSON.stringify(row.value)}::jsonb
              WHERE "id" = ${row.id}`,
        )
      }
    }
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_b_page_sec" DROP COLUMN "card_grid";
  ALTER TABLE "payload"."pages_b_page_sec" DROP COLUMN "gap";
  ALTER TABLE "payload"."pages_b_page_sec" DROP COLUMN "items_align";
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" DROP COLUMN "card_grid";
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" DROP COLUMN "gap";
  ALTER TABLE "payload"."__pages_v_b_page_sec_v" DROP COLUMN "items_align";
  DROP TYPE "payload"."enum_pages_b_page_sec_card_grid";
  DROP TYPE "payload"."enum_pages_b_page_sec_gap";
  DROP TYPE "payload"."enum_pages_b_page_sec_items_align";
  DROP TYPE "payload"."enum___pages_v_b_page_sec_v_card_grid";
  DROP TYPE "payload"."enum___pages_v_b_page_sec_v_gap";
  DROP TYPE "payload"."enum___pages_v_b_page_sec_v_items_align";`)
}
