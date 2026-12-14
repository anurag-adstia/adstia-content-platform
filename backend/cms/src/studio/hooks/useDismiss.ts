'use client';

import { useEffect, useRef, type RefObject } from 'react';

type Options = {
  /**
   * Escape closes it too: 'bubble' (default), or 'capture' to close before anything else sees
   * the key and stop it there (a menu inside the editor, whose Escape selects the parent).
   * false leaves Escape to the component.
   */
  escape?: 'bubble' | 'capture' | false;
};

/**
 * Closes a menu or popover while it is open: on a press outside every element in `inside`, and
 * on Escape. One implementation for the studio's menus, so they all close the same way.
 */
export function useDismiss(
  open: boolean,
  onDismiss: () => void,
  inside: RefObject<Element | null>[],
  { escape = 'bubble' }: Options = {},
): void {
  // The latest callback and elements, without re-subscribing on every render.
  const latest = useRef({ onDismiss, inside });
  useEffect(() => {
    latest.current = { onDismiss, inside };
  });

  useEffect(() => {
    if (!open) return;
    const press = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!latest.current.inside.some((ref) => ref.current?.contains(target))) {
        latest.current.onDismiss();
      }
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (escape === 'capture') event.stopPropagation();
      latest.current.onDismiss();
    };
    const capture = escape === 'capture';
    document.addEventListener('mousedown', press);
    if (escape) document.addEventListener('keydown', key, capture);
    return () => {
      document.removeEventListener('mousedown', press);
      if (escape) document.removeEventListener('keydown', key, capture);
    };
  }, [open, escape]);
}
