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
    // As document.title reads back: whitespace collapsed and trimmed. Compared raw, a name like
    // "Liability car insurance " never matches, and setting it again re-runs this observer
    // without end, freezing the tab.
    const wanted = titleAsRead(`${title} · Adstia Studio`);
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

/** A title as `document.title` returns it: ASCII whitespace collapsed to one space, trimmed. */
export const titleAsRead = (title: string) => title.replace(/[\t\n\f\r ]+/g, ' ').trim();
