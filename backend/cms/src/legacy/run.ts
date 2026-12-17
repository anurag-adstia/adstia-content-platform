/**
 * Storyblok → platform content migration (design §11). The live affordableplans.net reads its
 * content from Storyblok, so that is the source (the legacy Payload database was never filled).
 *
 *   pnpm --filter @adstia/cms migrate:legacy extract   download every story into .migration/snapshot.json
 *   pnpm --filter @adstia/cms migrate:legacy dry-run   transform the snapshot, write nothing, report
 *   pnpm --filter @adstia/cms migrate:legacy load      write the snapshot into the site
 *
 * Options: --site=<slug> (default affordableplans), --only=<full slug> (load one story),
 * --snapshot=<file>, --allow-remote-database (load refuses a non-local database without it).
 * Reports go to .migration/report.md. Extract needs STORYBLOK_CONTENT_TOKEN (read-only token).
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import config from '@payload-config';
import { getPayload, type Block } from 'payload';

import { extract } from './extract';
import { LEGACY_REDIRECTS } from './redirects';
import { collectAssets, errorText, folderPaths, load, pathResolver } from './load';
import { sharedUids, targetOf, transformSettings, transformStory } from './transform';
import type { Snapshot, Warning } from './types';

const DIR = path.resolve(process.cwd(), '.migration');
const REPORT = path.join(DIR, 'report.md');

const args = process.argv.slice(2);
const option = (name: string) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const command = args.find((arg) => ['extract', 'dry-run', 'load'].includes(arg));
const only = option('only');
const siteSlug = option('site') ?? 'affordableplans';
const SNAPSHOT = path.resolve(option('snapshot') ?? path.join(DIR, 'snapshot.json'));

const readSnapshot = async (): Promise<Snapshot> =>
  JSON.parse(await readFile(SNAPSHOT, 'utf8')) as Snapshot;

/** The target database, without credentials, and whether it is on this machine. */
const targetDatabase = () => {
  const url = new URL(process.env.DATABASE_URL ?? '');
  return {
    label: `${url.hostname}:${url.port || 5432}${url.pathname}`,
    local: ['localhost', '127.0.0.1', '::1'].includes(url.hostname),
  };
};

const grouped = (items: Warning[]) => {
  const byMessage = new Map<string, string[]>();
  for (const { where, message } of items) {
    // Group by message, with quoted values generalised, so similar warnings list together.
    const key = message.replace(/"[^"]*"|\([^)]*\)/g, (m) => (m.startsWith('"') ? '"…"' : '(…)'));
    byMessage.set(key, [...(byMessage.get(key) ?? []), `${where}: ${message}`]);
  }
  return [...byMessage.entries()].sort((a, b) => b[1].length - a[1].length);
};

async function writeReport(
  title: string,
  summary: string[],
  warnings: Warning[],
  errors: Warning[],
  snapshot: Snapshot,
) {
  const neverPublished = snapshot.stories.filter((s) => !snapshot.publishedUuids.includes(s.uuid));
  const lines = [
    `# ${title}`,
    '',
    `Snapshot: ${snapshot.extractedAt}, ${snapshot.stories.length} stories.`,
    '',
    ...summary.map((line) => `- ${line}`),
    '',
    `## Errors (${errors.length})`,
    '',
    ...(errors.length ? errors.map((e) => `- ${e.where}: ${e.message}`) : ['None.']),
    '',
    `## Never published in Storyblok (${neverPublished.length})`,
    '',
    'The live site shows Storyblok drafts, so these were reachable there. They are migrated as drafts: publish the ones that should stay.',
    '',
    ...neverPublished.map((s) => `- ${s.full_slug} (${s.content?.component})`),
    '',
    `## Warnings (${warnings.length})`,
    '',
  ];
  for (const [kind, items] of grouped(warnings)) {
    lines.push(`### ${kind} (${items.length})`, '', ...items.map((i) => `- ${i}`), '');
  }
  await writeFile(REPORT, lines.join('\n'));
}

async function findSite(payload: Awaited<ReturnType<typeof getPayload>>) {
  const { docs } = await payload.find({
    collection: 'sites',
    where: { slug: { equals: siteSlug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (!docs[0])
    throw new Error(`No site "${siteSlug}". Create it first (pnpm --filter @adstia/cms seed).`);
  return docs[0];
}

async function main() {
  if (command === 'extract') {
    const token = process.env.STORYBLOK_CONTENT_TOKEN;
    if (!token) throw new Error('STORYBLOK_CONTENT_TOKEN is not set.');
    const snapshot = await extract(token, path.dirname(SNAPSHOT));
    console.log(
      `Extracted ${snapshot.stories.length} stories to ${path.relative(process.cwd(), SNAPSHOT)}`,
    );
    return;
  }

  if (command === 'dry-run') {
    const snapshot = await readSnapshot();
    const payload = await getPayload({ config });
    const warnings: Warning[] = [];
    const errors: Warning[] = [];
    // Every story, folder and asset resolves to a placeholder id: only the content is checked.
    const ids = new Map(snapshot.stories.map((s, i) => [s.uuid, i + 1]));
    const folders = new Map(folderPaths(snapshot.stories).map((p, i) => [p, i + 1]));
    const story = (uuid: string) => {
      const found = snapshot.stories.find((s) => s.uuid === uuid);
      const target = found && targetOf(found);
      return target && 'collection' in target
        ? { collection: target.collection, id: ids.get(uuid)! }
        : undefined;
    };

    const resolvers = {
      media: () => 1,
      story,
      path: pathResolver(snapshot.stories, story),
      folder: (p: string) => folders.get(p),
    };
    const shared = sharedUids(snapshot.stories);
    for (const item of snapshot.stories) {
      const target = targetOf(item);
      const context = {
        blocks: payload.config.blocks as Block[],
        resolvers,
        warn: (where: string, message: string) => warnings.push({ where, message }),
        sharedUids: shared,
      };
      try {
        if (!target)
          errors.push({
            where: item.full_slug,
            message: `unknown content type ${item.content?.component}`,
          });
        else if ('collection' in target)
          transformStory(item, payload.collections[target.collection].config.fields, context);
        else transformSettings(item, payload.collections['site-settings'].config.fields, context);
      } catch (error) {
        errors.push({ where: item.full_slug, message: errorText(error) ?? String(error) });
      }
    }
    await writeReport(
      'Storyblok migration: dry run',
      [
        `${collectAssets(snapshot).length} assets, ${folders.size} folders and ${LEGACY_REDIRECTS.length} redirects would be migrated`,
        'Nothing was written.',
      ],
      warnings,
      errors,
      snapshot,
    );
    console.log(
      `Dry run: ${errors.length} errors, ${warnings.length} warnings. Report: ${path.relative(process.cwd(), REPORT)}`,
    );
    return;
  }

  if (command === 'load') {
    const target = targetDatabase();
    if (!target.local && !args.includes('--allow-remote-database')) {
      throw new Error(
        `Refusing to write to ${target.label}: pass --allow-remote-database to load into a database on another machine.`,
      );
    }
    const snapshot = await readSnapshot();
    const payload = await getPayload({ config });
    const site = await findSite(payload);
    console.log(`Loading into ${target.label}, site ${site.slug}${only ? ` (only ${only})` : ''}…`);
    const result = await load(payload, snapshot, { site: site.id, only });
    await writeReport(
      'Storyblok migration: load',
      [
        `Database: ${target.label}, site: ${site.slug}`,
        `Media: ${result.media.created} uploaded, ${result.media.reused} already there`,
        `Folders: ${result.folders.created} created, ${result.folders.reused} updated`,
        `Documents: ${result.docs.created} created, ${result.docs.updated} saved with full content`,
        `Site settings: ${result.settings ? 'saved' : 'not saved'}`,
        `Redirects: ${result.redirects.created} created, ${result.redirects.updated} updated, ${result.redirects.kept} kept (made in the CMS)`,
      ],
      result.warnings,
      result.errors,
      snapshot,
    );
    console.log(
      `Loaded: media ${result.media.created}+${result.media.reused}, folders ${result.folders.created}+${result.folders.reused}, docs ${result.docs.created} created / ${result.docs.updated} saved; ${result.errors.length} errors, ${result.warnings.length} warnings. Report: ${path.relative(process.cwd(), REPORT)}`,
    );
    return;
  }

  console.log(
    'Usage: migrate:legacy extract | dry-run | load [--site=<slug>] [--only=<full slug>]',
  );
}

// `payload run` exits once the module has loaded, so the work happens at the top level.
try {
  await main();
  process.exit(0);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
