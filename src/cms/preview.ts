import "server-only";

import { hasRole } from "@/payload/access/roles";

import { getPayloadClient } from "./client";

/**
 * The CMS user behind a request (from the Payload session cookie), or null. Only admins and
 * editors may see drafts.
 */
export const getPreviewUser = async (headers: Headers) => {
  const payload = await getPayloadClient();
  const { user } = await payload.auth({ headers });
  return user && hasRole(user, "admin", "editor") ? user : null;
};
