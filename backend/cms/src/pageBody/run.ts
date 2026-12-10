/**
 * Moves every page onto a body (dynamic-pages.md §6).
 *
 *   pnpm --filter @adstia/cms pages:to-body               report what would move, write nothing
 *   pnpm --filter @adstia/cms pages:to-body write         move them
 *   pnpm --filter @adstia/cms pages:to-body undo [write]  empty the bodies: the template pages
 *                                                         come back
 *
 * Options, as plain words (`payload run` drops arguments starting with --): only=<page id>,
 * all (every version, not only the latest ones: needed before Phase 4b drops the old fields),
 * allow-remote-database (writing refuses a database not on this machine without it).
 *
 * It writes through the database adapter, not Payload's update: an update would stamp every
 * page as saved now (legal pages and articles show that date), run the publish hooks, and
 * publish any unpublished draft. Each page's main document, its latest version and its latest
 * published version get a body, each from its own content, with their dates as they were.
 * With `all`, every older version gets one too. Documents with a body already are left as they
 * are, so it can run again. Undo empties the main document and latest versions the same way
 * (never with `all`: it would empty versions saved with sections).
 */
import config from '@payload-config';
import { getPayload, type Payload, type PayloadRequest, type TypeWithVersion } from 'payload';

import { fromBody, toBody } from './toBody';

const args = process.argv.slice(2);
const write = args.includes('write');
const undo = args.includes('undo');
const change = undo ? fromBody : toBody;
const verb = undo
  ? { now: 'empty', past: 'Emptied', would: 'Would empty' }
  : { now: 'move', past: 'Moved', would: 'Would move' };
const only = args.find((arg) => arg.startsWith('only='))?.slice('only='.length);
const all = args.includes('all');

type Data = Record<string, unknown>;

const targetDatabase = () => {
  const url = new URL(process.env.DATABASE_URL ?? '');
  return {
    label: `${url.hostname}:${url.port || 5432}${url.pathname}`,
    local: ['localhost', '127.0.0.1', '::1'].includes(url.hostname),
  };
};

/**
 * The versions to give a body: the latest, and the latest published when that is another; with
 * `all`, every version.
 */
async function versionsToMove(payload: Payload, id: number | string, req: Partial<PayloadRequest>) {
  if (all) {
    return (
      await payload.db.findVersions<Data>({
        collection: 'pages',
        limit: 0,
        pagination: false,
        sort: 'createdAt',
        req,
        where: { parent: { equals: id } },
      })
    ).docs as TypeWithVersion<Data>[];
  }
  const find = async (status?: 'published') =>
    (
      await payload.db.findVersions<Data>({
        collection: 'pages',
        limit: 1,
        pagination: false,
        sort: '-updatedAt',
        req,
        where: {
          and: [
            { parent: { equals: id } },
            status ? { 'version._status': { equals: status } } : { latest: { equals: true } },
          ],
        },
      })
    ).docs[0] as TypeWithVersion<Data> | undefined;
  const latest = await find();
  const published = await find('published');
  return [latest, published?.id === latest?.id ? undefined : published].filter(
    (version): version is TypeWithVersion<Data> => Boolean(version),
  );
}

async function run() {
  const database = targetDatabase();
  if (write && !database.local && !args.includes('allow-remote-database')) {
    throw new Error(
      `Refusing to write to ${database.label}: add allow-remote-database to write to a database that is not on this machine.`,
    );
  }
  if (undo && all) throw new Error('undo cannot be used with all: see the comment at the top.');
  const payload = await getPayload({ config });
  const { docs: pages } = await payload.db.find<Data>({
    collection: 'pages',
    limit: 0,
    pagination: false,
    sort: 'id',
    ...(only && { where: { id: { equals: only } } }),
  });

  const counts = { moved: 0, versions: 0, skipped: 0 };
  const byTemplate = new Map<string, number>();
  for (const page of pages) {
    const id = page.id as number;
    const template = String(page.template);
    const update = change(page);

    // Reading first, in the transaction a write uses, so the report and the write agree.
    const transactionID = write ? ((await payload.db.beginTransaction()) ?? undefined) : undefined;
    const req = { transactionID } as Partial<PayloadRequest>;
    try {
      const versions = (await versionsToMove(payload, id, req))
        .map((version) => ({ version, versionUpdate: change(version.version) }))
        .filter((item) => item.versionUpdate);
      if (!update && !versions.length) {
        if (transactionID) await payload.db.rollbackTransaction(transactionID);
        counts.skipped += 1;
        const why = undo ? 'no body' : 'has a body, or unknown template';
        console.log(`skip  ${id} ${String(page.path)} (${template}: ${why})`);
        continue;
      }
      byTemplate.set(template, (byTemplate.get(template) ?? 0) + 1);
      counts.moved += 1;
      counts.versions += versions.length;
      const what = `${update ? 'page' : 'page has a body'}, ${versions.length} versions`;
      if (!write) {
        console.log(`${verb.now} ${id} ${String(page.path)} (${template}: ${what})`);
        continue;
      }

      // updatedAt is passed back as it was, so the adapter keeps it.
      if (update) {
        await payload.db.updateOne({ collection: 'pages', id, data: { ...page, ...update }, req });
      }
      for (const { version, versionUpdate } of versions) {
        await payload.db.updateVersion({
          collection: 'pages',
          id: version.id,
          versionData: { ...version, version: { ...version.version, ...versionUpdate } },
          req,
        });
      }
      if (transactionID) await payload.db.commitTransaction(transactionID);
      console.log(`done  ${id} ${String(page.path)} (${template}: ${what})`);
    } catch (error) {
      if (transactionID) await payload.db.rollbackTransaction(transactionID);
      throw error;
    }
  }

  console.log(
    `\n${write ? verb.past : verb.would} ${counts.moved} pages (${[...byTemplate].map(([t, n]) => `${t} ${n}`).join(', ')})` +
      `, ${counts.versions} versions; skipped ${counts.skipped}. Database: ${database.label}.`,
  );
  if (!write) console.log(`Nothing written. Add write to ${verb.now} them.`);
}

// `payload run` exits once the module has loaded, so the work happens at the top level.
try {
  await run();
  process.exit(0);
} catch (error) {
  console.error(error);
  process.exit(1);
}
