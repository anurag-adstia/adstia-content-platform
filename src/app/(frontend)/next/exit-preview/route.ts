import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

/** Turns off draft mode and returns to the page, showing published content again. */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "/";
  (await draftMode()).disable();
  redirect(path.startsWith("/") && !path.startsWith("//") ? path : "/");
}
