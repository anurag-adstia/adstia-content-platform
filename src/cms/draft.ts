import "server-only";

import { draftMode } from "next/headers";

/** Whether this request is in Next.js draft mode (turned on by /next/preview for CMS users). */
export const isDraftMode = async (): Promise<boolean> => {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false; // outside a request, e.g. at build time
  }
};
