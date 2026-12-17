'use client';

import type { StudioField, StudioSchema } from '@adstia/sdk';
import { createContext, useContext } from 'react';

import type { References } from '@/studio/lib/references';
import { checkField } from '@/studio/lib/validate';

import type { FieldAssist } from './AiAssist';
import type { PickerList } from './lists/BlockPicker';
import type { ListActions } from './lists/useListActions';

type Data = Record<string, unknown>;

/** What every field in the panel needs from the editor. */
export interface PanelContext {
  schema: StudioSchema;
  /** The whole page: what "document" show/hide rules read. */
  doc: Data;
  /** The page's site, for pickers of site content. */
  siteId: number | null;
  references: References;
  addReferences: (references: References) => void;
  select: (path: string) => void;
  setValue: (path: string, value: unknown) => void;
  /** Add, move, duplicate and delete rows of lists, and blocks in text. */
  lists: ListActions;
  /** The block picker for a text field; `onPick` inserts the chosen block at the cursor. */
  pickBlock: (list: PickerList, onPick: (blockType: string) => void) => void;
  touched: ReadonlySet<string>;
  /** Payload's errors from the last refused save, by field path. */
  serverErrors: ReadonlyMap<string, string>;
  /** ✨ on text fields (studio-ai.md §5); null when AI is off or not for this document. */
  ai: FieldAssist | null;
}

export const Panel = createContext<PanelContext | null>(null);

export function usePanel() {
  const context = useContext(Panel);
  if (!context) throw new Error('A field outside the fields panel');
  return context;
}

/** The message to show under a field: Payload's from the last save, else the studio's check. */
export function useFieldError(field: StudioField, path: string, value: unknown): string | null {
  const { serverErrors, touched } = usePanel();
  return serverErrors.get(path) ?? checkField(field, value, touched.has(path));
}

/** A stable element id for a field path ("a.0.b#x" → "field-a__0__b--x"). */
/** Asks the panel to open what holds the field at the path (a tab such as SEO). */
export const REVEAL_FIELD = 'studio:reveal-field';

const FOCUSABLE = 'input, textarea, select, button, [contenteditable="true"], [tabindex="0"]';

/**
 * Shows a field in the panel once it is rendered: its tab opened (REVEAL_FIELD), then scrolled
 * into view and focused. For "Go to" in the page check (studio-admin.md §32).
 */
export function revealField(path: string) {
  requestAnimationFrame(() => {
    window.dispatchEvent(new CustomEvent<string>(REVEAL_FIELD, { detail: path }));
    // After the tab it is on has rendered; once more a little later on a slow render.
    const show = (retry: boolean) => {
      const element = document.getElementById(fieldId(path));
      if (!element) {
        if (retry) window.setTimeout(() => show(false), 250);
        return;
      }
      element.scrollIntoView({ block: 'center', behavior: 'smooth' });
      // A field drawn as a box (an image picker): its first control.
      const control = element.matches(FOCUSABLE)
        ? element
        : element.querySelector<HTMLElement>(FOCUSABLE);
      control?.focus({ preventScroll: true });
    };
    window.setTimeout(() => show(true), 60);
  });
}

export const fieldId = (path: string) =>
  `field-${path
    .replace(/\./g, '__')
    .replace(/#/g, '--')
    .replace(/[^a-zA-Z0-9_-]/g, '-')}`;
