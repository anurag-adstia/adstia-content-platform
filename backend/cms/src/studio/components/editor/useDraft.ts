'use client';

import type { FieldError } from '@adstia/sdk';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { saveDraft } from '@/studio/actions';
import { Autosave, type AutosaveStatus } from '@/studio/lib/autosave';
import { remapPath, type IndexMap } from '@/studio/lib/lists';
import { setIn, topKeyOf } from '@/studio/lib/values';

type Data = Record<string, unknown>;

/** What the server worked out on the last save (the editor's own values are never replaced). */
export interface PageMeta {
  path: unknown;
  _status: unknown;
  updatedAt: unknown;
}

/**
 * The page being edited: its values, what the editor has touched, and autosave
 * (studio.md §8, milestone 3). `onSaved` runs after every successful save (the preview refresh).
 */
export function useDraft(pageId: number, initial: Data, onSaved: () => void) {
  const [values, setValues] = useState(initial);
  const valuesRef = useRef(initial);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [status, setStatus] = useState<AutosaveStatus>({ status: 'idle' });
  const [serverErrors, setServerErrors] = useState<FieldError[]>([]);
  const [meta, setMeta] = useState<PageMeta>({
    path: initial.path,
    _status: initial._status,
    updatedAt: initial.updatedAt,
  });
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  const autosave = useRef<Autosave | null>(null);
  useEffect(() => {
    const instance = new Autosave({
      read: () => valuesRef.current,
      save: (data) => saveDraft(pageId, data),
      onStatus: (next) => {
        setStatus(next);
        if (next.status === 'refused') setServerErrors(next.fieldErrors);
        if (next.status === 'saved') setServerErrors([]);
      },
      onSaved: (doc) => {
        setMeta({ path: doc.path, _status: doc._status, updatedAt: doc.updatedAt });
        onSavedRef.current();
      },
    });
    autosave.current = instance;
    return () => instance.dispose();
  }, [pageId]);

  const setValue = useCallback((path: string, value: unknown) => {
    valuesRef.current = setIn(valuesRef.current, path, value);
    setValues(valuesRef.current);
    setTouched((current) => (current.has(path) ? current : new Set(current).add(path)));
    // The field changed: Payload's old complaint about it no longer applies.
    setServerErrors((current) =>
      current.some((error) => error.path === path)
        ? current.filter((error) => error.path !== path)
        : current,
    );
    autosave.current?.change(topKeyOf(path));
  }, []);

  /**
   * A structural change (add, move, duplicate, delete): the whole list at `listPath` replaced,
   * with what refers to its rows by path (touched fields, Payload's errors) following its row.
   */
  const changeList = useCallback((listPath: string, list: unknown[], map: IndexMap) => {
    valuesRef.current = setIn(valuesRef.current, listPath, list);
    setValues(valuesRef.current);
    const follow = (path: string) => remapPath(path, listPath, map);
    setTouched((current) => {
      const next = new Set<string>();
      for (const path of current) {
        const moved = follow(path);
        if (moved !== null) next.add(moved);
      }
      return next.add(listPath);
    });
    setServerErrors((current) =>
      current.flatMap((error) => {
        const moved = follow(error.path);
        return moved === null ? [] : [{ ...error, path: moved }];
      }),
    );
    autosave.current?.change(topKeyOf(listPath));
  }, []);

  /** The values as of now, including changes not rendered yet (two key presses in a row). */
  const current = useCallback(() => valuesRef.current, []);

  const retry = useCallback(() => autosave.current?.retry(), []);

  /** Save what is pending now: true when everything is saved (studio-admin.md §13). */
  const flush = useCallback(() => autosave.current?.flush() ?? Promise.resolve(true), []);

  /** Errors from elsewhere (publishing) shown on the fields, as autosave's are. */
  const showErrors = useCallback((errors: FieldError[]) => setServerErrors(errors), []);

  /** What a publish or unpublish changed on the server. */
  const updateMeta = useCallback(
    (doc: Partial<PageMeta>) => setMeta((current) => ({ ...current, ...doc })),
    [],
  );

  // Closing the tab with a change not saved yet: the browser asks first.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (autosave.current?.unsaved) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const serverErrorMap = useMemo(
    () => new Map(serverErrors.map((error) => [error.path, error.message])),
    [serverErrors],
  );

  return {
    values,
    setValue,
    changeList,
    current,
    touched,
    status,
    serverErrors,
    serverErrorMap,
    meta,
    retry,
    flush,
    showErrors,
    updateMeta,
  };
}
