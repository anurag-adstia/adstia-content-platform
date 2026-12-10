import type { Activity, Page } from '@adstia/types';

/**
 * Shapes the studio (inside backend/cms) shows: the dashboard's counts, activity entries, a
 * page's live row and the fields Payload refuses. The studio reads them in the CMS's own
 * process (backend/cms/src/studio/lib/local.ts); they live here with the studio's other types.
 */

/** The site dashboard's counts. */
export interface SiteSummary {
  pages: number;
  assets: number;
  blocks: number;
  folders: number;
  authors: number;
  users: number;
  redirects: number;
}

/** One activity log entry, as the dashboard shows it (studio-admin.md §7). */
export type ActivityEntry = Pick<
  Activity,
  | 'id'
  | 'user'
  | 'userName'
  | 'action'
  | 'docCollection'
  | 'docId'
  | 'docName'
  | 'docPath'
  | 'updatedAt'
>;

/** A page's live row, as the editor's status and Info panel read it. */
export type LivePage = Pick<
  Page,
  'id' | '_status' | 'path' | 'publishedAt' | 'firstPublishedAt' | 'createdAt' | 'updatedAt'
>;

/** A field Payload refused, by its path ("heroSection.heading", "pageSection.0.title"). */
export interface FieldError {
  path: string;
  message: string;
}
