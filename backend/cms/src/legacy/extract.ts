/**
 * Extract: downloads every Storyblok story into a snapshot on disk, so the transform and the
 * load work from a fixed copy and never call Storyblok again.
 *
 * The live site reads Storyblok's draft version (STORYBLOK_VERSION = "draft"), so that is the
 * content migrated. The published version is only used to record which stories were ever
 * published (for the report).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Snapshot, SnapshotStory } from './types';

const API = 'https://api.storyblok.com/v2/cdn'; // the space is in the EU region (default host)

async function fetchAll(token: string, version: 'draft' | 'published'): Promise<SnapshotStory[]> {
  const stories: SnapshotStory[] = [];
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({
      token,
      version,
      per_page: '100',
      page: String(page),
      cv: String(Date.now()),
    });
    const response = await fetch(`${API}/stories?${params}`);
    if (!response.ok) {
      throw new Error(`Storyblok ${version} stories, page ${page}: HTTP ${response.status}`);
    }
    const body = (await response.json()) as { stories: SnapshotStory[] };
    stories.push(...body.stories);
    const total = Number(response.headers.get('total') ?? 0);
    if (body.stories.length === 0 || stories.length >= total) return stories;
  }
}

export async function extract(token: string, dir: string): Promise<Snapshot> {
  const [draft, published] = await Promise.all([
    fetchAll(token, 'draft'),
    fetchAll(token, 'published').catch(() => [] as SnapshotStory[]),
  ]);
  const snapshot: Snapshot = {
    extractedAt: new Date().toISOString(),
    stories: draft,
    publishedUuids: published.map((story) => story.uuid),
  };
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'snapshot.json'), JSON.stringify(snapshot, null, 1));
  return snapshot;
}
