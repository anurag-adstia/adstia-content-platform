'use client';

import type { DocRef } from '@/studio/lib/docRef';
import type { FieldError } from '@adstia/sdk';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { saveDraft } from '@/studio/actions';
import { Autosave, type AutosaveStatus } from '@/studio/lib/autosave';
import {
  backupKeyOf,
  isStale,
  readBackup,
  savedSince,
  storeBackup,
  type Backup,
} from '@/studio/lib/backup';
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
export function useDraft(doc: DocRef, initial: Data, onSaved: () => void) {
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
  /** The slug the save in progress sent: the server's tidied one replaces only that. */
  const sentSlug = useRef<unknown>(undefined);
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  const autosave = useRef<Autosave | null>(null);
  // The next save starts an editing session (opening the page, taking it over): see saveDraft.
  const sessionStart = useRef(true);

  // Unsaved changes are kept in this browser until saved (studio.md §5): a crash, a closed laptop
  // or a lost lock does not lose them. Only the changed top-level fields are kept.
  const backupKey = backupKeyOf(doc);
  // The version the changes are made on: the page as loaded, then as each save left it.
  const baseRef = useRef(typeof initial.updatedAt === 'string' ? initial.updatedAt : undefined);
  const backupTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const writeBackup = useCallback(() => {
    clearTimeout(backupTimer.current);
    backupTimer.current = setTimeout(() => {
      const keys = autosave.current?.unsavedKeys ?? [];
      const data = Object.fromEntries(keys.map((key) => [key, valuesRef.current[key] ?? null]));
      storeBackup(backupKey, keys.length ? { at: Date.now(), data, base: baseRef.current } : null);
    }, 300);
  }, [backupKey]);
  const [recovered, setRecovered] = useState<(Backup & { savedSince: boolean }) | null>(null);
  useEffect(() => {
    // The browser's storage exists only after hydration: read it once, against the page as it
    // was loaded, just after the first render.
    const timer = setTimeout(() => {
      const backup = readBackup(backupKey);
      if (!backup) return;
      if (isStale(backup, initial)) storeBackup(backupKey, null);
      else setRecovered({ ...backup, savedSince: savedSince(backup, initial) });
    });
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backupKey]);

  useEffect(() => {
    const instance = new Autosave({
      read: () => valuesRef.current,
      save: async (data) => {
        sentSlug.current = (data as Data).slug;
        const outcome = await saveDraft(doc, data, sessionStart.current);
        if (outcome.kind === 'saved') sessionStart.current = false;
        return outcome;
      },
      onStatus: (next) => {
        setStatus(next);
        if (next.status === 'refused') setServerErrors(next.fieldErrors);
        if (next.status === 'saved') setServerErrors([]);
        if (next.status === 'pending') writeBackup();
        if (next.status === 'saved') {
          // All saved: the copy goes at once (a reload right after must not offer it back).
          clearTimeout(backupTimer.current);
          storeBackup(backupKey, null);
        }
      },
      onSaved: (doc) => {
        if (typeof doc.updatedAt === 'string') baseRef.current = doc.updatedAt;
        setMeta({ path: doc.path, _status: doc._status, updatedAt: doc.updatedAt });
        // The server tidies the slug ("My Page" → "my-page", empty → from the name): the field
        // shows what is stored, unless it changed since the save or is being typed in.
        const typing = document.activeElement?.matches('input, textarea, [contenteditable="true"]');
        if (
          'slug' in doc &&
          doc.slug !== undefined &&
          !typing &&
          valuesRef.current.slug === sentSlug.current &&
          (valuesRef.current.slug ?? null) !== (doc.slug ?? null)
        ) {
          valuesRef.current = { ...valuesRef.current, slug: doc.slug };
          setValues(valuesRef.current);
        }
        onSavedRef.current();
      },
    });
    autosave.current = instance;
    return () => instance.dispose();
  }, [doc, writeBackup, backupKey]);

  const setValue = useCallback(
    (path: string, value: unknown) => {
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
      writeBackup();
    },
    [writeBackup],
  );

  /**
   * A structural change (add, move, duplicate, delete): the whole list at `listPath` replaced,
   * with what refers to its rows by path (touched fields, Payload's errors) following its row.
   */
  const changeList = useCallback(
    (listPath: string, list: unknown[], map: IndexMap) => {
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
      writeBackup();
    },
    [writeBackup],
  );

  /** The values as of now, including changes not rendered yet (two key presses in a row). */
  const current = useCallback(() => valuesRef.current, []);

  const retry = useCallback(() => autosave.current?.retry(), []);

  /** After taking the page over: a new session, then the waiting changes are saved. */
  const resume = useCallback(() => {
    sessionStart.current = true;
    autosave.current?.retry();
  }, []);

  /** Save what is pending now: true when everything is saved (studio-admin.md §13). */
  const flush = useCallback(() => autosave.current?.flush() ?? Promise.resolve(true), []);

  /** No save starts until resume (while publishing or restoring); changes made meanwhile wait. */
  const holdSaves = useCallback(() => autosave.current?.pause(), []);
  const releaseSaves = useCallback(() => autosave.current?.resume(), []);

  /** Errors from elsewhere (publishing) shown on the fields, as autosave's are. */
  const showErrors = useCallback((errors: FieldError[]) => setServerErrors(errors), []);

  /** What a publish or unpublish changed on the server. */
  const updateMeta = useCallback((doc: Partial<PageMeta>) => {
    if (typeof doc.updatedAt === 'string') baseRef.current = doc.updatedAt;
    setMeta((current) => ({ ...current, ...doc }));
  }, []);

  // Closing the tab with a change not saved yet: the browser asks first.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (autosave.current?.unsaved) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  /** Puts the changes found in this browser back (they then save as usual). */
  const restoreRecovered = useCallback(() => {
    if (!recovered) return;
    for (const [key, value] of Object.entries(recovered.data)) setValue(key, value);
    setRecovered(null);
  }, [recovered, setValue]);

  const discardRecovered = useCallback(() => {
    storeBackup(backupKey, null);
    setRecovered(null);
  }, [backupKey]);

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
    resume,
    flush,
    holdSaves,
    releaseSaves,
    showErrors,
    updateMeta,
    recovered,
    restoreRecovered,
    discardRecovered,
  };
}
