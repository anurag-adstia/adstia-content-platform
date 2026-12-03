import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { getPayloadClient } from "@/lib/payload/pages";

/**
 * Enables Next.js draft mode and redirects to the page, so it renders the latest Payload draft.
 * Used by the admin's Live Preview and Preview button. Only logged-in Payload users can enable it.
 */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "/";
  if (!path.startsWith("/") || path.startsWith("//")) {
    return new Response("Invalid path", { status: 400 });
  }

  const payload = await getPayloadClient();
  const { user } = await payload.auth({ headers: req.headers });
  if (!user) {
    return new Response("You must be logged in to Payload to preview drafts.", { status: 403 });
  }

  (await draftMode()).enable();
  redirect(path);
}
