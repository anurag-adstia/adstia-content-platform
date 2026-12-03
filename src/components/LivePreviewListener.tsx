"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/**
 * Rendered only in draft mode. Inside the Payload admin's Live Preview iframe it re-renders the
 * page whenever the document is saved or autosaved. In a normal browser tab it shows a small
 * banner so you know you're seeing drafts, with a link to exit preview.
 */
export default function LivePreviewListener() {
  const router = useRouter();
  const pathname = usePathname();
  // Browser-only values; null during server rendering.
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => null
  );
  const inIframe = useSyncExternalStore(
    noopSubscribe,
    () => window.self !== window.top,
    () => true
  );

  if (!origin) return null;

  return (
    <>
      <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origin} />
      {!inIframe && (
        <div className="fixed right-4 bottom-4 z-[9999] rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white shadow-lg">
          Preview mode: showing drafts ·{" "}
          <a className="underline" href={`/next/exit-preview?path=${encodeURIComponent(pathname)}`}>
            Exit
          </a>
        </div>
      )}
    </>
  );
}
