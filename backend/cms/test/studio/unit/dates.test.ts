import { describe, expect, it } from 'vitest';

import { fromInputValue, toInputValue } from '@/studio/lib/dates';

describe('dates in UTC', () => {
  it('round-trips day-only dates as midnight UTC', () => {
    expect(toInputValue('2026-02-10T00:00:00.000Z', true)).toBe('2026-02-10');
    expect(fromInputValue('2026-02-10', true)).toBe('2026-02-10T00:00:00.000Z');
  });

  it('round-trips date and time to the minute', () => {
    expect(toInputValue('2026-03-20T16:59:14.965Z', false)).toBe('2026-03-20T16:59');
    expect(fromInputValue('2026-03-20T16:59', false)).toBe('2026-03-20T16:59:00.000Z');
  });

  it('treats empty and impossible values as no date', () => {
    expect(toInputValue(null, true)).toBe('');
    expect(toInputValue('nonsense', false)).toBe('');
    expect(fromInputValue('', true)).toBeNull();
    expect(fromInputValue('2026-02-30', true)).toBeNull();
    expect(fromInputValue('2026-02-10', false)).toBeNull();
  });
});
