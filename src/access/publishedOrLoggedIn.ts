import type { Access } from "payload";

/** Logged-in users can read everything; the public REST/GraphQL API only sees published docs. */
export const publishedOrLoggedIn: Access = ({ req: { user } }) => {
  if (user) return true;
  return { _status: { equals: "published" } };
};

export const loggedIn: Access = ({ req: { user } }) => Boolean(user);
