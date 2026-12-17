import type { FieldError } from '@adstia/sdk';

/**
 * When and what to save (docs/architecture/studio.md §8, milestone 3):
 * - 800 ms after the last change, the top-level fields changed since the last save;
 * - one save at a time; changes made during a save go in the next one;
 * - a failure to reach the CMS is retried after 2, 5 and 10 s, then waits for a retry or edit;
 * - a refusal (validation, permissions) is not retried: it waits for the next edit;
 * - a signed-out session waits too: the editor signs in again (in another tab, so nothing typed
 *   is lost) and presses Retry;
 * - a page locked by another editor waits until the editor takes it over (milestone 6).
 * Fields whose save failed stay changed, so nothing typed is dropped.
 */

export type SaveOutcome =
  | { kind: 'saved'; doc: Record<string, unknown> }
  | { kind: 'refused'; message: string; fieldErrors: FieldError[] }
  | { kind: 'signed-out' }
  | { kind: 'locked' }
  | { kind: 'unavailable' };

export type AutosaveStatus =
  | { status: 'idle' }
  | { status: 'pending' }
  | { status: 'saving' }
  | { status: 'saved'; at: number }
  | { status: 'refused'; message: string; fieldErrors: FieldError[] }
  | { status: 'offline'; retryAt: number | null }
  | { status: 'signed-out' }
  | { status: 'locked' };

export interface AutosaveOptions {
  save: (data: Record<string, unknown>) => Promise<SaveOutcome>;
  /** The current values: read when a save starts, so it always sends the latest. */
  read: () => Record<string, unknown>;
  onStatus: (status: AutosaveStatus) => void;
  onSaved?: (doc: Record<string, unknown>) => void;
  delay?: number;
  retries?: readonly number[];
  now?: () => number;
}

export class Autosave {
  private readonly changed = new Set<string>();
  /** The fields of the save in progress. */
  private inFlight: string[] = [];
  private timer: ReturnType<typeof setTimeout> | undefined;
  private saving = false;
  /** The save in progress, to wait for. */
  private running: Promise<void> | null = null;
  private failures = 0;
  /** The last save failed (its fields are changed again): flush stops trying. */
  private lastFailed = false;
  private stopped = false;
  /** Paused (publish, restore): changes wait, and no save starts until resume. */
  private paused = false;
  /** Counts edits, to know whether any came in while a save was running. */
  private edits = 0;
  private readonly delay: number;
  private readonly retries: readonly number[];
  private readonly now: () => number;

  constructor(private readonly options: AutosaveOptions) {
    this.delay = options.delay ?? 800;
    this.retries = options.retries ?? [2000, 5000, 10000];
    this.now = options.now ?? Date.now;
  }

  /** Fields changed and not saved yet. */
  get unsaved(): boolean {
    return this.changed.size > 0 || this.saving;
  }

  /** The top-level fields not saved yet, including those of a save in progress. */
  get unsavedKeys(): string[] {
    return [...new Set([...this.changed, ...this.inFlight])];
  }

  /** A top-level field changed. */
  change(key: string) {
    if (this.stopped) return;
    this.changed.add(key);
    this.edits++;
    this.failures = 0;
    if (!this.saving) this.options.onStatus({ status: 'pending' });
    this.schedule(this.delay);
  }

  /** Save now (the Retry button). */
  retry() {
    if (this.stopped || this.changed.size === 0) return;
    this.failures = 0;
    this.schedule(0);
  }

  /**
   * Saves what is pending now, without waiting for the pause (Save now, ⌘S, publishing, leaving
   * the page): a save in progress finishes first, and so does any other flush's save started
   * meanwhile. True when everything is saved; false as soon as a save fails.
   */
  async flush(): Promise<boolean> {
    if (this.stopped) return !this.unsaved;
    clearTimeout(this.timer);
    for (;;) {
      if (this.running) {
        await this.running;
        continue;
      }
      if (this.stopped || this.changed.size === 0) break;
      clearTimeout(this.timer);
      this.failures = 0;
      await this.run();
      if (this.lastFailed) break;
    }
    return !this.unsaved;
  }

  /**
   * Publishing or restoring: no save starts until resume (a save landing in the middle would
   * undo a restore, or make a publish look newer than it is). Changes made meanwhile are kept
   * and saved after. Call flush first.
   */
  pause() {
    this.paused = true;
    clearTimeout(this.timer);
  }

  resume() {
    this.paused = false;
    if (this.changed.size > 0) this.schedule(this.delay);
  }

  dispose() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private schedule(wait: number) {
    clearTimeout(this.timer);
    // A save in progress schedules the next one when it ends; a pause, on resume.
    if (this.saving || this.paused) return;
    this.timer = setTimeout(() => void this.run(), wait);
  }

  private run(): Promise<void> {
    if (this.stopped || this.saving || this.paused || this.changed.size === 0)
      return Promise.resolve();
    this.running = this.saveOnce().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async saveOnce() {
    const keys = [...this.changed];
    this.changed.clear();
    const editsAtStart = this.edits;
    const values = this.options.read();
    const data = Object.fromEntries(keys.map((key) => [key, values[key] ?? null]));
    this.saving = true;
    this.inFlight = keys;
    this.options.onStatus({ status: 'saving' });

    let outcome: SaveOutcome;
    try {
      outcome = await this.options.save(data);
    } catch {
      outcome = { kind: 'unavailable' };
    }
    this.saving = false;
    this.inFlight = [];
    if (this.stopped) return;

    this.lastFailed = outcome.kind !== 'saved';
    if (outcome.kind === 'saved') {
      this.failures = 0;
      this.options.onSaved?.(outcome.doc);
      if (this.changed.size > 0) {
        this.options.onStatus({ status: 'pending' });
        this.schedule(this.delay);
      } else {
        this.options.onStatus({ status: 'saved', at: this.now() });
      }
      return;
    }

    // Not saved: these fields are still changed.
    keys.forEach((key) => this.changed.add(key));
    if (outcome.kind === 'signed-out') {
      this.options.onStatus({ status: 'signed-out' });
    } else if (outcome.kind === 'locked') {
      this.options.onStatus({ status: 'locked' });
    } else if (outcome.kind === 'refused') {
      this.options.onStatus({
        status: 'refused',
        message: outcome.message,
        fieldErrors: outcome.fieldErrors,
      });
      // Edits made during the refused save may fix it: try them.
      if (this.edits !== editsAtStart) this.schedule(this.delay);
    } else {
      const wait = this.retries[this.failures];
      this.failures++;
      this.options.onStatus({
        status: 'offline',
        retryAt: wait === undefined ? null : this.now() + wait,
      });
      if (wait !== undefined) this.schedule(wait);
    }
  }
}
