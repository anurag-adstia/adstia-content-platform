/* eslint-disable @typescript-eslint/no-explicit-any -- Storyblok JSON is untyped */

/** A story as the Storyblok CDN API returns it. */
export type SnapshotStory = {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  full_slug: string;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  first_published_at: string | null;
  tag_list: string[];
  is_folder?: boolean;
  content: Record<string, any>;
};

export type Snapshot = {
  extractedAt: string;
  /** Draft version of every story: what the live site shows. */
  stories: SnapshotStory[];
  /** Stories that have a published version. */
  publishedUuids: string[];
};

/** A Storyblok asset value. */
export type StoryblokAsset = {
  id?: number | null;
  filename?: string | null;
  alt?: string | null;
  title?: string | null;
};

/** Where a Storyblok story ended up in Payload. */
export type DocRef = { collection: string; id: number | string };

/** Lookups the transform needs from the load step. */
export type Resolvers = {
  /** Media id for a Storyblok asset (by asset id, else by URL), or undefined when missing. */
  media: (asset: StoryblokAsset) => number | string | undefined;
  /** Payload document for a Storyblok story UUID, or undefined when missing. */
  story: (uuid: string) => DocRef | undefined;
  /**
   * Payload document for a site path ("car-insurance/", "/car-insurance"). Links whose story ID
   * is gone (deleted stories, folders) still worked on the live site through their stored path.
   */
  path: (path: string) => DocRef | undefined;
  /** Folder id for a Storyblok parent path ("car-insurance/types"). */
  folder: (path: string) => number | string | undefined;
};

export type Warning = { where: string; message: string };
