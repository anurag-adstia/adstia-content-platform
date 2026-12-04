import type { Payload } from "payload";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  getPageByPath,
  getPreviewUser,
  getSiteNavigation,
  getSitemapEntries,
  toFullSlug,
} from "@/cms";
import { CACHE_TAGS } from "@/payload/cacheTags";

import { cacheLog } from "../doubles/next-cache";
import { getTestPayload, getUsers } from "./helpers";

let payload: Payload;

beforeAll(async () => {
  payload = await getTestPayload();
  await payload.create({
    collection: "carrier-pages",
    data: { name: "CMS Live", parentPath: "cms-test", slug: "live", _status: "published" },
    context: { skipRevalidation: true },
  });
  await payload.create({
    collection: "legal-pages",
    data: { name: "CMS Draft", parentPath: "cms-test", slug: "draft", title: "Draft" },
    draft: true,
  });
  await payload.create({
    collection: "insurance-pages",
    data: {
      name: "CMS Hidden",
      parentPath: "cms-test",
      slug: "noindex",
      preventIndex: true,
      _status: "published",
    },
    context: { skipRevalidation: true },
  });
});

beforeEach(() => cacheLog.reset());

describe("toFullSlug", () => {
  it.each([
    ["/", "home"],
    ["", "home"],
    ["/car-insurance/types/gap/", "car-insurance/types/gap"],
    ["/.well-known/security.txt", null],
    ["/api/users", null],
    ["/admin", null],
    ["/next/preview", null],
  ])("%j → %j", (path, expected) => expect(toFullSlug(path)).toBe(expected));
});

describe("getPageByPath", () => {
  it("returns a published page with its collection, through the cache", async () => {
    const match = await getPageByPath("/cms-test/live");
    expect(match?.collection).toBe("carrier-pages");
    expect(match?.doc.name).toBe("CMS Live");
    expect(cacheLog.reads).toEqual([{ key: ["cms", "page", "cms-test/live"], tags: [CACHE_TAGS.pages] }]);
  });

  it("hides unpublished pages from visitors", async () => {
    expect(await getPageByPath("/cms-test/draft")).toBeNull();
  });

  it("returns drafts in draft mode, bypassing the cache", async () => {
    const match = await getPageByPath("/cms-test/draft", { draft: true });
    expect(match?.collection).toBe("legal-pages");
    expect(cacheLog.reads).toEqual([]);
  });

  it("returns null for unknown and system paths", async () => {
    expect(await getPageByPath("/cms-test/missing")).toBeNull();
    expect(await getPageByPath("/api/users")).toBeNull();
  });
});

describe("globals", () => {
  it("reads site navigation through the cache, tagged with its own tag", async () => {
    await payload.updateGlobal({
      slug: "site-navigation",
      data: { mainMenu: [{ label: "Car", link: { type: "custom", url: "/car" } }], _status: "published" },
    });
    cacheLog.reset();
    const nav = await getSiteNavigation();
    expect(nav.mainMenu?.[0]?.label).toBe("Car");
    expect(cacheLog.reads[0]?.tags).toEqual([CACHE_TAGS.global("site-navigation")]);
  });
});

describe("getSitemapEntries", () => {
  it("lists published, indexable pages only", async () => {
    const paths = (await getSitemapEntries()).map((e) => e.path);
    expect(paths).toContain("/cms-test/live");
    expect(paths).not.toContain("/cms-test/draft");
    expect(paths).not.toContain("/cms-test/noindex");
    expect(cacheLog.reads[0]?.tags).toEqual([CACHE_TAGS.pages]);
  });
});

describe("getPreviewUser", () => {
  it("rejects anonymous requests", async () => {
    expect(await getPreviewUser(new Headers())).toBeNull();
  });

  it("accepts a logged-in editor", async () => {
    const { editor } = await getUsers(payload);
    const { token } = await payload.login({
      collection: "users",
      data: { email: editor.email, password: "test-password-123" },
    });
    const user = await getPreviewUser(new Headers({ Authorization: `JWT ${token}` }));
    expect(user?.email).toBe(editor.email);
  });
});
