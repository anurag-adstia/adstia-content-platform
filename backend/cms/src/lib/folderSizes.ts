import { sql } from '@payloadcms/db-postgres';
import type { PostgresAdapter } from '@payloadcms/db-postgres';

type Drizzle = PostgresAdapter['drizzle'];

/**
 * Each folder's content size: the total `contentSize` of every page in it or in its subfolders,
 * each page as its latest version has it (a draft may have moved or grown it). One query for
 * all the given folders of a site; folders without pages get 0.
 */
export async function folderContentSizes(
  db: Drizzle,
  site: number,
  folderIds?: readonly number[],
): Promise<Map<number, number>> {
  if (folderIds && folderIds.length === 0) return new Map();
  const roots = folderIds
    ? sql`and id in (${sql.join(
        folderIds.map((id) => sql`${id}`),
        sql`, `,
      )})`
    : sql``;
  const result = await db.execute<{ id: unknown; size: unknown }>(sql`
    with recursive tree(root, id) as (
      select id, id from "payload"."folders" where site_id = ${site} ${roots}
      -- union, not union all: a parent loop cannot make the walk endless.
      union
      select t.root, f.id from "payload"."folders" f join tree t on f.parent_id = t.id
    ),
    latest as (
      select case when v.id is null then p.folder_id else v.version_folder_id end as folder_id,
             case when v.id is null then p.content_size else v.version_content_size end as size
        from "payload"."pages" p
        left join lateral (
          select id, version_folder_id, version_content_size
            from "payload"."_pages_v"
           where parent_id = p.id and latest = true
           order by updated_at desc limit 1
        ) v on true
       where p.site_id = ${site}
    )
    select t.root as id, coalesce(sum(l.size), 0) as size
      from tree t left join latest l on l.folder_id = t.id
     group by t.root`);
  return new Map(result.rows.map((row) => [Number(row.id), Number(row.size)]));
}
