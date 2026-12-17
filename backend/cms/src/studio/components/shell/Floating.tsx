'use client';

import {
  useLayoutEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';

/** One layer at the end of document.body for every menu, made when the first one opens. */
let shared: HTMLElement | null = null;
function floatingLayer(): HTMLElement {
  if (!shared?.isConnected) {
    shared = document.createElement('div');
    // The studio's styles apply only inside `.studio`: carry the root's classes (font included).
    shared.className = document.querySelector('.studio')?.className ?? 'studio';
    shared.dataset.studioFloating = '';
    document.body.appendChild(shared);
  }
  return shared;
}

/**
 * A menu or popover drawn above the whole page, next to its button. Panels scroll, and
 * anything sticking out of a scrolling box is cut off whatever its z-index: so menus are put
 * in the floating layer, fixed, and kept on screen (flipped above the button when there is no
 * room below, moved left or right to fit).
 */
export function Floating({
  anchor,
  align = 'left',
  floatingRef,
  children,
}: {
  /** The button the menu belongs to. */
  anchor: RefObject<HTMLElement | null>;
  /** Which edge lines up with the button's (or centred under it, for a tooltip). */
  align?: 'left' | 'right' | 'center';
  /** The menu's element, for "clicked outside" checks. */
  floatingRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const [style, setStyle] = useState<CSSProperties>({ position: 'fixed', visibility: 'hidden' });
  useLayoutEffect(() => {
    const place = () => {
      const button = anchor.current?.getBoundingClientRect();
      const menu = floatingRef.current;
      if (!button || !menu) return;
      const { width, height } = menu.getBoundingClientRect();
      const margin = 8;
      let left =
        align === 'right'
          ? button.right - width
          : align === 'center'
            ? button.left + button.width / 2 - width / 2
            : button.left;
      left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
      let top = button.bottom + 4;
      if (top + height > window.innerHeight - margin && button.top - height - 4 >= margin) {
        top = button.top - height - 4;
      }
      setStyle({ position: 'fixed', left, top, visibility: 'visible' });
    };
    place();
    // Follow the button when the page or a panel scrolls, or the window changes size.
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [anchor, floatingRef, align]);

  return createPortal(
    <div ref={floatingRef} style={style} className="z-[1000]">
      {children}
    </div>,
    floatingLayer(),
  );
}
