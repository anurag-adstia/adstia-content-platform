import type { Payload } from "payload";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { CACHE_TAGS } from "@/payload/cacheTags";

import { cacheLog } from "../doubles/next-cache";
import { getTestPayload, pngFile } from "./helpers";

/**
 * The publish hooks must invalidate the site's cache exactly when visitors would see a change,
 * and stay quiet for draft edits (autosave runs every 0.8 s while an editor types).
 */

let payload: Payload;

beforeAll(async () => {
  payload = await getTestPayload();
});

beforeEach(() => cacheLog.reset());

const newDraft = (name: string) =>
  payload.create({
    collection: "insurance-pages",
    data: { name, parentPath: "revalidation" },
    draft: true,
  });

describe("page collections", () => {
  it("stays quiet while a new page is being drafted", async () => {
    const page = await newDraft("Draft Only");
    await payload.update({
      collection: "insurance-pages",
      id: page.id,
      data: { name: "Draft Only v2" },
      draft: true,
      autosave: true,
    });
    expect(cacheLog.revalidated).toEqual([]);
  });

  it("invalidates pages on publish", async () => {
    const page = await newDraft("Publish Me");
    await payload.update({
      collection: "insurance-pages",
      id: page.id,
      data: { _status: "published" },
    });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.pages]);
  });

  it("stays quiet for draft edits of a live page, then invalidates when they are published", async () => {
    const page = await newDraft("Live Page");
    await payload.update({ collection: "insurance-pages", id: page.id, data: { _status: "published" } });
    cacheLog.reset();

    await payload.update({
      collection: "insurance-pages",
      id: page.id,
      data: { name: "Live Page (edited)" },
      draft: true,
      autosave: true,
    });
    await payload.update({
      collection: "insurance-pages",
      id: page.id,
      data: { name: "Live Page (edited again)" },
      draft: true,
    });
    expect(cacheLog.revalidated).toEqual([]);

    await payload.update({ collection: "insurance-pages", id: page.id, data: { _status: "published" } });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.pages]);
  });

  it("invalidates pages on unpublish, even with unsaved-to-live draft edits pending", async () => {
    const page = await newDraft("Unpublish Me");
    await payload.update({ collection: "insurance-pages", id: page.id, data: { _status: "published" } });
    await payload.update({
      collection: "insurance-pages",
      id: page.id,
      data: { name: "Unpublish Me (draft edit)" },
      draft: true,
    });
    cacheLog.reset();

    await payload.update({ collection: "insurance-pages", id: page.id, data: { _status: "draft" } });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.pages]);
  });

  it("invalidates pages when a live page is deleted, not when a draft is", async () => {
    const live = await newDraft("Delete Live");
    await payload.update({ collection: "insurance-pages", id: live.id, data: { _status: "published" } });
    const draft = await newDraft("Delete Draft");
    cacheLog.reset();

    await payload.delete({ collection: "insurance-pages", id: draft.id });
    expect(cacheLog.revalidated).toEqual([]);

    await payload.delete({ collection: "insurance-pages", id: live.id });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.pages]);
  });

  it("can be switched off for bulk imports", async () => {
    await payload.create({
      collection: "insurance-pages",
      data: { name: "Bulk Import", parentPath: "revalidation", _status: "published" },
      context: { skipRevalidation: true },
    });
    expect(cacheLog.revalidated).toEqual([]);
  });
});

describe("media", () => {
  it("invalidates pages when media changes or is deleted", async () => {
    const media = await payload.create({
      collection: "media",
      data: { alt: "Revalidation pixel" },
      file: pngFile("revalidation.png"),
    });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.pages]);

    cacheLog.reset();
    await payload.delete({ collection: "media", id: media.id });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.pages]);
  });
});

describe("globals", () => {
  const navTag = CACHE_TAGS.global("site-navigation");

  it("invalidates only the global, and only when it is published", async () => {
    await payload.updateGlobal({ slug: "site-navigation", data: { mainMenu: [] }, draft: true });
    expect(cacheLog.revalidated).toEqual([]);

    await payload.updateGlobal({
      slug: "site-navigation",
      data: { mainMenu: [], _status: "published" },
    });
    expect(cacheLog.revalidated).toEqual([navTag]);
  });

  it("invalidates the global when it is unpublished", async () => {
    await payload.updateGlobal({ slug: "site-schema", data: { name: "AP", _status: "published" } });
    cacheLog.reset();
    await payload.updateGlobal({ slug: "site-schema", data: { _status: "draft" } });
    expect(cacheLog.revalidated).toEqual([CACHE_TAGS.global("site-schema")]);
  });
});
