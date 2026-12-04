import type { Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { User } from "@/payload/payload-types";

import { as, getTestPayload, getUsers, pngFile } from "./helpers";

let payload: Payload;
let admin: User;
let editor: User;

beforeAll(async () => {
  payload = await getTestPayload();
  ({ admin, editor } = await getUsers(payload));
});

// Uploads are written to the local media folder: delete them (and their files) afterwards.
afterAll(async () => {
  await payload.delete({ collection: "media", where: { id: { exists: true } } });
});

describe("users and roles", () => {
  it("makes the first user an admin and later users editors", () => {
    expect(admin.role).toBe("admin");
    expect(editor.role).toBe("editor");
  });

  it("does not let editors create users", async () => {
    await expect(
      payload.create({
        collection: "users",
        data: { email: "intruder@test.local", password: "test-password-123", role: "editor" },
        ...as(editor),
      })
    ).rejects.toThrow();
  });

  it("lets editors edit their own profile but not their role", async () => {
    const updated = await payload.update({
      collection: "users",
      id: editor.id,
      data: { name: "Ed", role: "admin" },
      ...as(editor),
    });
    expect(updated.name).toBe("Ed");
    expect(updated.role).toBe("editor");
  });

  it("only shows editors their own account", async () => {
    const { docs } = await payload.find({ collection: "users", ...as(editor) });
    expect(docs.map((u) => u.email)).toEqual([editor.email]);
  });
});

describe("content access", () => {
  it("lets editors create and publish but not delete pages", async () => {
    const page = await payload.create({
      collection: "legal-pages",
      data: { name: "Access Test", title: "Access Test", _status: "published" },
      ...as(editor),
    });
    await expect(
      payload.delete({ collection: "legal-pages", id: page.id, ...as(editor) })
    ).rejects.toThrow();
    await payload.delete({ collection: "legal-pages", id: page.id, ...as(admin) });
  });

  it("keeps site settings admin-only", async () => {
    await expect(
      payload.updateGlobal({ slug: "site-navigation", data: { mainMenu: [] }, ...as(editor) })
    ).rejects.toThrow();
    await payload.updateGlobal({ slug: "site-navigation", data: { mainMenu: [] }, ...as(admin) });
  });

  it("shows anonymous visitors published pages only", async () => {
    await payload.create({
      collection: "legal-pages",
      data: { name: "Public Draft", title: "Draft" },
      draft: true,
      ...as(editor),
    });
    await payload.create({
      collection: "legal-pages",
      data: { name: "Public Live", title: "Live", _status: "published" },
      ...as(editor),
    });
    const { docs } = await payload.find({ collection: "legal-pages", overrideAccess: false });
    const names = docs.map((d) => d.name);
    expect(names).toContain("Public Live");
    expect(names).not.toContain("Public Draft");
  });
});

describe("media", () => {
  it("requires alt text for new uploads", async () => {
    await expect(
      payload.create({ collection: "media", data: {}, file: pngFile("no-alt.png"), ...as(editor) })
    ).rejects.toMatchObject({
      data: { errors: [{ path: "alt", message: expect.stringContaining("Describe the image") }] },
    });
  });

  it("lets the Storyblok migration import media without alt text", async () => {
    const media = await payload.create({
      collection: "media",
      data: { storyblokAssetId: 1 },
      file: pngFile("migrated.png"),
      context: { migration: true },
    });
    expect(media.id).toBeDefined();
  });

  it("does not let editors delete media", async () => {
    const media = await payload.create({
      collection: "media",
      data: { alt: "A pixel" },
      file: pngFile("with-alt.png"),
      ...as(editor),
    });
    await expect(payload.delete({ collection: "media", id: media.id, ...as(editor) })).rejects.toThrow();
  });
});
