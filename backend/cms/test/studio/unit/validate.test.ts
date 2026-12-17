import { describe, expect, it } from 'vitest';

import { checkField } from '@/studio/lib/validate';

describe('checkField', () => {
  it('asks for required values only once the field was touched', () => {
    const field = { type: 'text' as const, name: 'x', required: true };
    expect(checkField(field, '', false)).toBeNull();
    expect(checkField(field, '', true)).toBe('Required.');
    expect(checkField({ ...field, type: 'checkbox' }, false, true)).toBeNull();
  });

  it('checks lengths and number limits at once', () => {
    expect(checkField({ type: 'text', maxLength: 3 }, 'abcd', false)).toBe(
      'At most 3 characters (now 4).',
    );
    expect(checkField({ type: 'text', hasMany: true, minLength: 2 }, ['ab', 'a'], false)).toBe(
      'At least 2 characters (now 1).',
    );
    expect(checkField({ type: 'number', min: 1 }, 0, false)).toBe('At least 1.');
    expect(checkField({ type: 'number', max: 5 }, 5, false)).toBeNull();
    expect(checkField({ type: 'number' }, Number.NaN, false)).toBe('Enter a number.');
  });
});
