import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

import { downgradeTablesIn, upgradeTablesIn } from '../blocks/tableContent';

/**
 * Table blocks' cells and the footnotes of tables and charts become rich text
 * (blocks/tableContent.ts). These blocks only live inside rich text, which is stored as JSON,
 * so no column changes: every JSON value holding one is rewritten, in the documents and in
 * their saved versions.
 */

const BLOCK_TYPES = ['simpleTable', 'chartBarGrouped', 'chartBarHorizontal', 'chartCircle'];

type Db = MigrateUpArgs['db'];

async function rewrite(db: Db, convert: (value: unknown) => boolean): Promise<number> {
  const columns = await db.execute(sql`
    select c.table_name, c.column_name
    from information_schema.columns c
    join information_schema.columns i
      on i.table_schema = c.table_schema and i.table_name = c.table_name and i.column_name = 'id'
    where c.table_schema = 'payload' and c.data_type = 'jsonb'
  `);
  const filter = sql.join(
    BLOCK_TYPES.map((type) => sql`value::text like ${`%"${type}"%`}`),
    sql` or `,
  );
  let changed = 0;
  for (const { table_name, column_name } of columns.rows as {
    table_name: string;
    column_name: string;
  }[]) {
    const table = sql.identifier(table_name);
    const column = sql.identifier(column_name);
    const rows = await db.execute(sql`
      select id, value from (select id, ${column} as value from "payload".${table}) t
      where ${filter}
    `);
    for (const row of rows.rows as { id: unknown; value: unknown }[]) {
      if (!convert(row.value)) continue;
      await db.execute(sql`
        update "payload".${table} set ${column} = ${JSON.stringify(row.value)}::jsonb
        where id = ${row.id}
      `);
      changed += 1;
    }
  }
  return changed;
}

export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const changed = await rewrite(db, upgradeTablesIn);
  payload.logger.info(`table_rich_cells: ${changed} rich-text values updated`);
}

export async function down({ db, payload }: MigrateDownArgs): Promise<void> {
  const changed = await rewrite(db, downgradeTablesIn);
  payload.logger.info(`table_rich_cells (down): ${changed} rich-text values restored`);
}
