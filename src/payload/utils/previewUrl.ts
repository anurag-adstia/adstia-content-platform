import type { PayloadRequest } from "payload";

import { env } from "../../env";

/** Absolute origin of this site, from PAYLOAD_PUBLIC_SERVER_URL or the current request. */
const siteOrigin = (req?: PayloadRequest) => {
  if (env.PAYLOAD_PUBLIC_SERVER_URL) return env.PAYLOAD_PUBLIC_SERVER_URL;
  const host = req?.headers.get("x-forwarded-host") ?? req?.headers.get("host") ?? "localhost:3000";
  const proto =
    req?.headers.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
};

/**
 * URL that turns on draft mode and opens the document's page. Must be absolute: the admin
 * posts live-preview messages to it, using it as the target origin.
 */
export const previewUrl = (fullSlug: unknown, req?: PayloadRequest) => {
  const slug = typeof fullSlug === "string" ? fullSlug.replace(/^\/+|\/+$/g, "") : "";
  const path = !slug || slug === "home" ? "/" : `/${slug}`;
  return `${siteOrigin(req)}/next/preview?path=${encodeURIComponent(path)}`;
};
