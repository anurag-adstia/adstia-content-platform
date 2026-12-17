import type { FieldError } from '@adstia/sdk';

/**
 * What the studio's server actions return, and the messages they share. One place for the
 * wording, so every screen says the same thing. Safe on both sides: no server imports.
 */

/** The CMS did not answer (network, timeout, or the action itself threw). */
export const UNREACHABLE = 'The CMS cannot be reached. Try again.';
/** The editor's session is gone; the action did nothing. */
export const SIGNED_OUT = 'Your session has ended. Sign in again.';

/** A failed action: a message for the editor, and per-field errors for forms. */
export type Failure = { ok: false; message: string; fieldErrors: FieldError[] };
/** A server action's result: `{ ok: true, ...data }` or a Failure. */
export type ActionResult<T extends object = object> = ({ ok: true } & T) | Failure;

export const failure = (message: string, fieldErrors: FieldError[] = []): Failure => ({
  ok: false,
  message,
  fieldErrors,
});

/** An id from the browser: a positive safe integer, or nothing the action should use. */
export const positiveId = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/**
 * For a server action called from the browser: `await action(input).catch(unreachable)`. When
 * the action cannot be reached (offline, deploy, crash), the editor gets the UNREACHABLE failure
 * instead of an unhandled rejection.
 */
export const unreachable = (): Failure => failure(UNREACHABLE);

/**
 * A Failure's field errors by top-level field (`domains.0.domain` → `domains`), for the fields
 * of a form. A later error on the same field wins.
 */
export function fieldMessages(
  result: { fieldErrors?: FieldError[] } | null | undefined,
): Record<string, string> {
  return Object.fromEntries(
    (result?.fieldErrors ?? []).map((error) => [error.path.split('.')[0]!, error.message]),
  );
}
