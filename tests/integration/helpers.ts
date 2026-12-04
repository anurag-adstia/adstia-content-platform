import { getPayload, type Payload } from "payload";

import config from "@payload-config";
import type { User } from "@/payload/payload-types";

export const getTestPayload = (): Promise<Payload> => getPayload({ config });

const PASSWORD = "test-password-123";

/**
 * The shared admin and editor accounts. The admin is always created first, so it is the
 * database's first user (which the Users collection makes an admin).
 */
export const getUsers = async (payload: Payload) => {
  const ensure = async (email: string) => {
    const { docs } = await payload.find({ collection: "users", where: { email: { equals: email } } });
    return docs[0] ?? (await payload.create({
        collection: "users",
        // The first user is made an admin by the Users collection, whatever is passed here.
        data: { email, password: PASSWORD, role: "editor" },
      }));
  };
  const admin = await ensure("admin@test.local");
  const editor = await ensure("editor@test.local");
  return { admin, editor };
};

/** Local API options that apply access control as the given user. */
export const as = (user: User) =>
  ({ overrideAccess: false, user: { ...user, collection: "users" } }) as const;

/** 1×1 PNG for upload tests. */
export const pngFile = (name: string) => {
  const data = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64"
  );
  return { data, mimetype: "image/png", name, size: data.length };
};
