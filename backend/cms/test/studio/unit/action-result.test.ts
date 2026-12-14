import { describe, expect, it } from 'vitest';

import {
  failure,
  fieldMessages,
  positiveId,
  unreachable,
  UNREACHABLE,
} from '@/studio/lib/action-result';

describe('action results', () => {
  it('builds failures with no field errors by default', () => {
    expect(failure('Nope.')).toEqual({ ok: false, message: 'Nope.', fieldErrors: [] });
  });

  it('turns an action that cannot be reached into the UNREACHABLE failure', async () => {
    const result = await Promise.reject(new Error('offline')).catch(unreachable);
    expect(result).toEqual({ ok: false, message: UNREACHABLE, fieldErrors: [] });
  });

  it('passes a result that arrived through unchanged', async () => {
    const result = await Promise.resolve({ ok: true as const, id: 7 }).catch(unreachable);
    expect(result).toEqual({ ok: true, id: 7 });
  });

  it('accepts only positive safe integers as ids', () => {
    expect([1, 42, Number.MAX_SAFE_INTEGER].every(positiveId)).toBe(true);
    for (const bad of [0, -3, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1, '7', null, undefined]) {
      expect(positiveId(bad)).toBe(false);
    }
  });

  it('keys field errors by their top-level field, the later one winning', () => {
    expect(
      fieldMessages(
        failure('Check the form.', [
          { path: 'slug', message: 'Taken' },
          { path: 'domains.0.domain', message: 'Invalid' },
          { path: 'domains.1.domain', message: 'Duplicate' },
        ]),
      ),
    ).toEqual({ slug: 'Taken', domains: 'Duplicate' });
    expect(fieldMessages(null)).toEqual({});
  });
});
