/**
 * Storyblok → Payload content migration (design doc §8).
 *
 *   npm run migrate:storyblok -- extract          download all stories into .migration/snapshot.json
 *   npm run migrate:storyblok -- dry-run          transform the snapshot, write nothing, report
 *   npm run migrate:storyblok -- load             write the snapshot into the Payload database
 *   npm run migrate:storyblok -- load --only=car-insurance/gap
 *
 * Reports go to .migration/report.md. The load refuses to write to a database that is not on
 * this machine (localhost), so it cannot touch a shared or production database by mistake.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import config from "@payload-config";
import { getPayload, type Block, type CollectionSlug } from "payload";

import { extract } from "./extract";
import { collectAssets, load, pathResolver } from "./load";
import { CONTENT_TYPE_TARGETS, sharedUids, transformGlobal, transformStory } from "./transform";
import type { Snapshot, Warning } from "./types";

const DIR = path.resolve(process.cwd(), ".migration");
const SNAPSHOT = path.join(DIR, "snapshot.json");
const REPORT = path.join(DIR, "report.md");

const args = process.argv.slice(2);
const command = args.find((arg) => ["extract", "dry-run", "load"].includes(arg));
const only = args.find((arg) => arg.startsWith("--only="))?.slice("--only=".length);

const readSnapshot = async (): Promise<Snapshot> =>
  JSON.parse(await readFile(SNAPSHOT, "utf8")) as Snapshot;

/** The target database, without credentials, and whether it is on this machine. */
const targetDatabase = () => {
  const url = new URL(process.env.PAYLOAD_DATABASE_URL ?? "");
  return {
    label: `${url.hostname}:${url.port || 5432}${url.pathname}`,
    local: ["localhost", "127.0.0.1", "::1"].includes(url.hostname),
  };
};

const grouped = (items: Warning[]) => {
  const byMessage = new Map<string, string[]>();
  for (const { where, message } of items) {
    // Group by message, with quoted values generalised, so similar warnings list together.
    const key = message.replace(/"[^"]*"|\([^)]*\)/g, (m) => (m.startsWith('"') ? '"…"' : "(…)"));
    byMessage.set(key, [...(byMessage.get(key) ?? []), `${where}: ${message}`]);
  }
  return [...byMessage.entries()].sort((a, b) => b[1].length - a[1].length);
};

async function writeReport(
  title: string,
  summary: string[],
  warnings: Warning[],
  errors: Warning[],
  snapshot: Snapshot
) {
  const neverPublished = snapshot.stories.filter((s) => !snapshot.publishedUuids.includes(s.uuid));
  const lines = [
    `# ${title}`,
    "",
    `Snapshot: ${snapshot.extractedAt}, ${snapshot.stories.length} stories.`,
    "",
    ...summary.map((line) => `- ${line}`),
    "",
    `## Errors (${errors.length})`,
    "",
    ...(errors.length ? errors.map((e) => `- ${e.where}: ${e.message}`) : ["None."]),
    "",
    `## Never published in Storyblok (${neverPublished.length})`,
    "",
    "The site shows Storyblok's draft content, so these were reachable on the live site. They are migrated as drafts: publish the ones that should stay.",
    "",
    ...neverPublished.map((s) => `- ${s.full_slug} (${s.content?.component})`),
    "",
    `## Warnings (${warnings.length})`,
    "",
  ];
  for (const [kind, items] of grouped(warnings)) {
    lines.push(`### ${kind} (${items.length})`, "", ...items.map((i) => `- ${i}`), "");
  }
  await writeFile(REPORT, lines.join("\n"));
}

async function main() {
  if (command === "extract") {
    const token = process.env.NEXT_PUBLIC_STORYBLOK_CONTENT_API_ACCESS_TOKEN;
    if (!token) throw new Error("NEXT_PUBLIC_STORYBLOK_CONTENT_API_ACCESS_TOKEN is not set.");
    const snapshot = await extract(token, DIR);
    console.log(
      `Extracted ${snapshot.stories.length} stories to ${path.relative(process.cwd(), SNAPSHOT)}`
    );
    return;
  }

  if (command === "dry-run") {
    const snapshot = await readSnapshot();
    const payload = await getPayload({ config });
    const warnings: Warning[] = [];
    const errors: Warning[] = [];
    // Every story and asset resolves to a placeholder id: only the content is checked.
    const ids = new Map(snapshot.stories.map((s, i) => [s.uuid, i + 1]));
    const story = (uuid: string) => {
      const found = snapshot.stories.find((s) => s.uuid === uuid);
      const target = found && CONTENT_TYPE_TARGETS[found.content?.component];
      return target && "collection" in target
        ? { collection: target.collection, id: ids.get(uuid)! }
        : undefined;
    };
    const resolvers = { media: () => 1, story, path: pathResolver(snapshot.stories, story) };
    const shared = sharedUids(snapshot.stories);
    for (const story of snapshot.stories) {
      const target = CONTENT_TYPE_TARGETS[story.content?.component];
      const context = {
        blocks: payload.config.blocks as Block[],
        resolvers,
        warn: (where: string, message: string) => warnings.push({ where, message }),
        sharedUids: shared,
      };
      try {
        if (!target)
          errors.push({
            where: story.full_slug,
            message: `unknown content type ${story.content?.component}`,
          });
        else if ("collection" in target) {
          transformStory(
            story,
            payload.collections[target.collection as CollectionSlug].config.fields,
            context
          );
        } else {
          const global = payload.config.globals.find((g) => g.slug === target.global);
          if (global) transformGlobal(story, global.fields, context);
        }
      } catch (error) {
        errors.push({ where: story.full_slug, message: String(error) });
      }
    }
    await writeReport(
      "Storyblok migration: dry run",
      [`${collectAssets(snapshot).length} assets would be migrated`, "Nothing was written."],
      warnings,
      errors,
      snapshot
    );
    console.log(
      `Dry run: ${errors.length} errors, ${warnings.length} warnings. Report: ${path.relative(process.cwd(), REPORT)}`
    );
    return;
  }

  if (command === "load") {
    const target = targetDatabase();
    if (!target.local) {
      throw new Error(
        `Refusing to write to ${target.label}: only a database on this machine is allowed.`
      );
    }
    console.log(`Loading into ${target.label}${only ? ` (only ${only})` : ""}…`);
    const snapshot = await readSnapshot();
    const payload = await getPayload({ config });
    const result = await load(payload, snapshot, { only });
    await writeReport(
      "Storyblok migration: load",
      [
        `Database: ${target.label}`,
        `Media: ${result.media.created} uploaded, ${result.media.reused} already there`,
        `Documents: ${result.docs.created} created, ${result.docs.updated} saved with full content`,
        `Globals: ${result.globals} saved`,
      ],
      result.warnings,
      result.errors,
      snapshot
    );
    console.log(
      `Loaded: media ${result.media.created}+${result.media.reused}, docs ${result.docs.created} created / ${result.docs.updated} saved, globals ${result.globals}; ${result.errors.length} errors, ${result.warnings.length} warnings. Report: ${path.relative(process.cwd(), REPORT)}`
    );
    return;
  }

  console.log("Usage: npm run migrate:storyblok -- extract | dry-run | load [--only=<full slug>]");
}

// `payload run` exits once the module has loaded, so the work happens at the top level.
try {
  await main();
  process.exit(0);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
