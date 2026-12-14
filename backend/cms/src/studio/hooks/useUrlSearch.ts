'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

/** How long typing must pause before the search runs. */
export const SEARCH_DELAY_MS = 300;

/**
 * A search box whose text lives in the address: what is typed goes to `hrefFor(text)` after a
 * pause, so the server renders the results and the address can be shared. Only typing starts a
 * search; showing the page (or navigating back) does not.
 */
export function useUrlSearch(
  initial: string,
  hrefFor: (text: string) => string,
): [text: string, type: (text: string) => void] {
  const router = useRouter();
  const [text, setText] = useState(initial);
  const typed = useRef(false);
  const href = useRef(hrefFor);
  useEffect(() => {
    href.current = hrefFor;
  });
  useEffect(() => {
    if (!typed.current) return;
    const timer = setTimeout(() => router.replace(href.current(text)), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, router]);
  const type = (next: string) => {
    typed.current = true;
    setText(next);
  };
  return [text, type];
}
