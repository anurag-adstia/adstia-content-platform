import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";

import type { User } from "@/payload/payload-types";

import { as, getTestPayload, getUsers } from "./helpers";

let payload: Payload;
let editor: User;

beforeAll(async () => {
  payload = await getTestPayload();
  ({ editor } = await getUsers(payload));
});

describe("page URLs", () => {
  it("builds the slug from the name and the URL from parent path + slug", async () => {
    const page = await payload.create({
      collection: "insurance-pages",
      data: { name: "Gap Insurance: What's Covered?", parentPath: "/car-insurance/types/" },
      draft: true,
      ...as(editor),
    });
    expect(page.parentPath).toBe("car-insurance/types");
    expect(page.slug).toBe("gap-insurance-whats-covered");
    expect(page.fullSlug).toBe("car-insurance/types/gap-insurance-whats-covered");
  });

  it("recomputes the URL on a partial update", async () => {
    const page = await payload.create({
      collection: "insurance-pages",
      data: { name: "SR-22", parentPath: "car-insurance" },
      draft: true,
      ...as(editor),
    });
    const updated = await payload.update({
      collection: "insurance-pages",
      id: page.id,
      data: { slug: "sr22-insurance" },
      draft: true,
      ...as(editor),
    });
    expect(updated.fullSlug).toBe("car-insurance/sr22-insurance");
  });

  it("rejects a URL used by a page in another collection, naming that page", async () => {
    await payload.create({
      collection: "insurance-pages",
      data: { name: "Clash Original", parentPath: "clash", slug: "page" },
      draft: true,
      ...as(editor),
    });
    await expect(
      payload.create({
        collection: "carrier-pages",
        data: { name: "Clash Copy", parentPath: "clash", slug: "page" },
        draft: true,
        ...as(editor),
      })
    ).rejects.toMatchObject({
      data: { errors: [{ path: "slug", message: expect.stringContaining('Insurance Page "Clash Original"') }] },
    });
  });

  it("does not report a clash when a page is saved again", async () => {
    const page = await payload.create({
      collection: "carrier-pages",
      data: { name: "Resave", parentPath: "car-insurance/companies", slug: "resave" },
      draft: true,
      ...as(editor),
    });
    const again = await payload.update({
      collection: "carrier-pages",
      id: page.id,
      data: { name: "Resave (renamed)" },
      draft: true,
      ...as(editor),
    });
    expect(again.fullSlug).toBe("car-insurance/companies/resave");
  });

  it("rejects a slug containing a slash or space", async () => {
    await expect(
      payload.create({
        collection: "legal-pages",
        data: { name: "Bad Slug", slug: "a b", title: "Bad" },
        ...as(editor),
      })
    ).rejects.toMatchObject({
      data: { errors: [{ path: "slug", message: expect.stringContaining("one URL segment") }] },
    });
  });

  it("gives a duplicated page its own name and URL", async () => {
    const page = await payload.create({
      collection: "insurance-pages",
      data: { name: "Duplicate Me", parentPath: "dup", slug: "duplicate-me" },
      draft: true,
      ...as(editor),
    });
    const copy = await payload.duplicate({
      collection: "insurance-pages",
      id: page.id,
      draft: true,
      ...as(editor),
    });
    expect(copy.name).toBe("Duplicate Me (copy)");
    expect(copy.fullSlug).toBe("dup/duplicate-me-copy");
  });

  it("puts authors under /authors and keeps the homepage at home", async () => {
    const author = await payload.create({
      collection: "authors",
      data: { name: "Jane Doe" },
      draft: true,
      ...as(editor),
    });
    expect(author.fullSlug).toBe("authors/jane-doe");

    const home = await payload.create({
      collection: "pages",
      data: { name: "Home", slug: "home", pageType: "home", _status: "published" },
      ...as(editor),
    });
    expect(home.fullSlug).toBe("home");
  });

  it("sets publish dates on publish", async () => {
    const page = await payload.create({
      collection: "insurance-pages",
      data: { name: "Publish Dates", parentPath: "pub", _status: "published" },
      ...as(editor),
    });
    expect(page.publishedAt).toBeTruthy();
    expect(page.firstPublishedAt).toBe(page.publishedAt);
    expect(page.pageType).toBe("insurance");
  });
});
