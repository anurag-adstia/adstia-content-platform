'use client';

import { useEffect } from 'react';

/**
 * The tab title of a studio screen. Payload gives custom views one fixed title, which Next
 * streams in after the page has rendered; the studio's screens name the site or page, as they did
 * in the separate app, so this puts the title back whenever it is replaced while the screen is
 * open.
 */
export function DocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    const wanted = `${title} · Adstia Studio`;
    const apply = () => {
      if (document.title !== wanted) document.title = wanted;
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
  return null;
}
