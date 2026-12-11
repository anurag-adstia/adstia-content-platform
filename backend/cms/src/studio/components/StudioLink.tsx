'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';

/**
 * A studio link that prefetches its page when the editor points at it (hover, keyboard focus or
 * touch), not as soon as it scrolls into view. Next's default prefetches every visible link in
 * production: each studio screen has 6–10 links (sidebar, folders, pages), so opening one page
 * started that many server renders, which on a serverless host each cost seconds and competed
 * with the page itself. Pointing comes a moment before the click, so navigation stays instant.
 */
export function StudioLink({
  href,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string }) {
  const router = useRouter();
  const warm = () => router.prefetch(href);
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onMouseEnter={(event) => {
        warm();
        onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        warm();
        onFocus?.(event);
      }}
      onTouchStart={(event) => {
        warm();
        onTouchStart?.(event);
      }}
    />
  );
}
