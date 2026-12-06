import { editorHref } from '@/studio/lib/content';
import type { ActivityEntry } from '@adstia/sdk';

/** How the dashboard words each action: "Nikhil published Car Insurance". */
const VERBS: Record<ActivityEntry['action'], string> = {
  created: 'created',
  updated: 'edited',
  published: 'published',
  unpublished: 'unpublished',
  moved: 'moved',
  deleted: 'deleted',
};

/** What is not a page says so: "created the folder Guides". */
const KINDS: Record<ActivityEntry['docCollection'], string> = {
  pages: '',
  folders: 'the folder ',
  authors: 'the author ',
};

export interface ActivityLine {
  id: number;
  action: ActivityEntry['action'];
  /** The user's name at the time, or "System" (scheduled publishing). */
  who: string;
  /** "published", or "created the folder" */
  did: string;
  target: string;
  path: string | null;
  /** Where the entry opens: the page or author in the editor, unless deleted or a folder. */
  href: string | null;
  at: string;
}

/** One activity entry as the dashboard shows it (studio-admin.md §4). */
export function activityLine(entry: ActivityEntry, siteSlug: string): ActivityLine {
  const opens = entry.docCollection !== 'folders' && entry.action !== 'deleted';
  return {
    id: entry.id,
    action: entry.action,
    who: entry.userName || (entry.user == null ? 'System' : 'Someone'),
    did: `${VERBS[entry.action]} ${KINDS[entry.docCollection]}`.trim(),
    target: entry.docName || `#${entry.docId}`,
    path: entry.docPath ?? null,
    href: opens
      ? editorHref(
          siteSlug,
          entry.docId,
          entry.docPath,
          entry.docCollection === 'authors' ? 'authors' : 'pages',
        )
      : null,
    at: entry.updatedAt,
  };
}

/** "6 Dec 2026, 14:25 UTC": the server renders it, so it is given in UTC, saying so. */
export function utcDateTime(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const time = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
  return `${day}, ${time} UTC`;
}
