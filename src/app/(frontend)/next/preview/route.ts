import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { getPreviewUser } from "@/cms";

/**
 * Enables Next.js draft mode and redirects to the page, so it renders the latest Payload draft.
 * Used by the admin's Live Preview and Preview button. Only CMS admins and editors can enable it.
 */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "/";
  // Same-site paths only: "//host" and "/\host" are treated as other sites by browsers.
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return new Response("Invalid path", { status: 400 });
  }

  if (!(await getPreviewUser(req.headers))) {
    return new Response("Log in to the CMS as an admin or editor to preview drafts.", {
      status: 403,
    });
  }

  (await draftMode()).enable();
  redirect(path);
}
