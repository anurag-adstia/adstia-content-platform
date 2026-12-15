import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Autosave, type AutosaveStatus, type SaveOutcome } from '@/studio/lib/autosave';

let values: Record<string, unknown>;
let statuses: AutosaveStatus['status'][];
let saves: Record<string, unknown>[];
let outcomes: (SaveOutcome | Promise<SaveOutcome> | Error)[];

const make = () =>
  new Autosave({
    read: () => values,
    onStatus: (status) => statuses.push(status.status),
    save: async (data) => {
      saves.push(data);
      const next = outcomes.shift() ?? { kind: 'saved', doc: {} };
      if (next instanceof Error) throw next;
      return next;
    },
  });

beforeEach(() => {
  vi.useFakeTimers();
  values = { name: 'A', heroSection: { heading: 'H' }, slug: 'a' };
  statuses = [];
  saves = [];
  outcomes = [];
});
afterEach(() => vi.useRealTimers());

describe('Autosave', () => {
  it('saves the changed top-level fields 800 ms after the last change', async () => {
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(500);
    values = { ...values, name: 'AB' };
    autosave.change('name');
    autosave.change('heroSection');
    await vi.advanceTimersByTimeAsync(799);
    expect(saves).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(saves).toEqual([{ name: 'AB', heroSection: { heading: 'H' } }]);
    expect(statuses.at(-1)).toBe('saved');
    expect(autosave.unsaved).toBe(false);
  });

  it('saves changes made during a save in a second save, never two at once', async () => {
    let finish!: (outcome: SaveOutcome) => void;
    outcomes.push(new Promise<SaveOutcome>((resolve) => (finish = resolve)));
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800);
    expect(saves).toHaveLength(1);
    values = { ...values, slug: 'b' };
    autosave.change('slug');
    await vi.advanceTimersByTimeAsync(5000);
    expect(saves).toHaveLength(1);
    finish({ kind: 'saved', doc: {} });
    await vi.advanceTimersByTimeAsync(800);
    expect(saves).toEqual([{ name: 'A' }, { slug: 'b' }]);
  });

  it('retries when the CMS cannot be reached, keeping the change', async () => {
    outcomes.push({ kind: 'unavailable' }, new Error('network'));
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800);
    expect(statuses.at(-1)).toBe('offline');
    expect(autosave.unsaved).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(saves).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(5000);
    expect(saves).toHaveLength(3);
    expect(statuses.at(-1)).toBe('saved');
  });

  it('stops retrying after three failures, until Retry', async () => {
    outcomes.push(...Array.from({ length: 4 }, () => ({ kind: 'unavailable' }) as const));
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800 + 2000 + 5000 + 10000 + 60000);
    expect(saves).toHaveLength(4);
    autosave.retry();
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toHaveLength(5);
    expect(statuses.at(-1)).toBe('saved');
  });

  it('does not retry a refusal, but saves the next edit', async () => {
    outcomes.push({
      kind: 'refused',
      message: 'Invalid',
      fieldErrors: [{ path: 'slug', message: 'Taken' }],
    });
    const autosave = make();
    autosave.change('slug');
    await vi.advanceTimersByTimeAsync(60000);
    expect(saves).toHaveLength(1);
    expect(statuses.at(-1)).toBe('refused');
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800);
    // The refused field is still unsaved, so it goes again with the new edit.
    expect(saves[1]).toEqual({ slug: 'a', name: 'A' });
  });

  it('saves edits made while a refused save was running', async () => {
    let finish!: (outcome: SaveOutcome) => void;
    outcomes.push(new Promise<SaveOutcome>((resolve) => (finish = resolve)));
    const autosave = make();
    autosave.change('slug');
    await vi.advanceTimersByTimeAsync(800);
    autosave.change('slug');
    finish({ kind: 'refused', message: 'x', fieldErrors: [] });
    await vi.advanceTimersByTimeAsync(800);
    expect(saves).toHaveLength(2);
  });

  it('waits for Retry when the session has ended, keeping the change', async () => {
    outcomes.push({ kind: 'signed-out' });
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(60000);
    expect(saves).toHaveLength(1);
    expect(statuses.at(-1)).toBe('signed-out');
    expect(autosave.unsaved).toBe(true);
    // Signed in again elsewhere: Retry saves what was typed.
    autosave.retry();
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toEqual([{ name: 'A' }, { name: 'A' }]);
    expect(statuses.at(-1)).toBe('saved');
  });

  it('sends null for a field that was cleared', async () => {
    const autosave = make();
    values = { ...values, slug: undefined };
    autosave.change('slug');
    await vi.advanceTimersByTimeAsync(800);
    expect(saves).toEqual([{ slug: null }]);
  });

  it('saves at once on flush, and says whether everything is saved', async () => {
    const autosave = make();
    autosave.change('name');
    await expect(autosave.flush()).resolves.toBe(true);
    expect(saves).toEqual([{ name: 'A' }]);
    // Nothing pending: nothing sent.
    await expect(autosave.flush()).resolves.toBe(true);
    expect(saves).toHaveLength(1);
    // The pause timer does not save a second time.
    await vi.advanceTimersByTimeAsync(1000);
    expect(saves).toHaveLength(1);
  });

  it('waits for a save in progress, then saves what came in meanwhile', async () => {
    let finish!: (outcome: SaveOutcome) => void;
    outcomes = [new Promise((resolve) => (finish = resolve))];
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800);
    values = { ...values, slug: 'b' };
    autosave.change('slug');
    const flushed = autosave.flush();
    finish({ kind: 'saved', doc: {} });
    await expect(flushed).resolves.toBe(true);
    expect(saves).toEqual([{ name: 'A' }, { slug: 'b' }]);
  });

  it('reports false when the save is refused or the CMS is away', async () => {
    outcomes = [{ kind: 'refused', message: 'No', fieldErrors: [] }, new Error('down')];
    const autosave = make();
    autosave.change('name');
    await expect(autosave.flush()).resolves.toBe(false);
    await expect(autosave.flush()).resolves.toBe(false);
    expect(autosave.unsaved).toBe(true);
  });

  it('waits on a page another editor holds, keeping the fields, until Retry after take over', async () => {
    const autosave = make();
    outcomes.push({ kind: 'locked' });
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800);
    expect(statuses.at(-1)).toBe('locked');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(saves).toHaveLength(1);
    expect(autosave.unsavedKeys).toEqual(['name']);
    autosave.retry();
    await vi.advanceTimersByTimeAsync(0);
    expect(saves).toEqual([{ name: 'A' }, { name: 'A' }]);
    expect(statuses.at(-1)).toBe('saved');
    expect(autosave.unsavedKeys).toEqual([]);
  });

  it('counts the fields of a save in progress as unsaved', async () => {
    let finish: (outcome: SaveOutcome) => void = () => {};
    outcomes.push(new Promise<SaveOutcome>((resolve) => (finish = resolve)));
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800);
    autosave.change('slug');
    expect(autosave.unsavedKeys.sort()).toEqual(['name', 'slug']);
    finish({ kind: 'saved', doc: {} });
    await vi.advanceTimersByTimeAsync(0);
    expect(autosave.unsavedKeys).toEqual(['slug']);
  });

  it('starts no save while paused, and saves what changed meanwhile on resume', async () => {
    const autosave = make();
    autosave.pause();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(5000);
    expect(saves).toEqual([]);
    autosave.resume();
    await vi.advanceTimersByTimeAsync(800);
    expect(saves).toEqual([{ name: 'A' }]);
  });

  it('reports saved to two flushes at once, whichever starts the last save', async () => {
    let finish!: (outcome: SaveOutcome) => void;
    outcomes = [new Promise<SaveOutcome>((resolve) => (finish = resolve))];
    const autosave = make();
    autosave.change('name');
    await vi.advanceTimersByTimeAsync(800); // a save is running
    autosave.change('slug'); // more waits for the next one
    const first = autosave.flush();
    const second = autosave.flush();
    finish({ kind: 'saved', doc: {} });
    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(saves).toEqual([{ name: 'A' }, { slug: 'a' }]);
  });

  it('stops flushing at a failed save, without trying again and again', async () => {
    outcomes = [{ kind: 'unavailable' }];
    const autosave = make();
    autosave.change('name');
    expect(await autosave.flush()).toBe(false);
    expect(saves).toHaveLength(1);
    autosave.dispose();
  });
});
