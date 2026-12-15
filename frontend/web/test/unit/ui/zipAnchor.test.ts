import { describe, expect, it } from 'vitest';

import { holdsZipAnchor } from '@/components/ui/zipAnchor';

/** A page whose "#zipCode" element and first ZIP form are the given objects. */
const page = (holder: object | null, firstForm: object | null) =>
  ({
    getElementById: (id: string) => (id === 'zipCode' ? holder : null),
    querySelector: (selector: string) => (selector === 'form.zipcodeForm' ? firstForm : null),
  }) as unknown as Document;

const el = () => ({}) as Element;

describe('holdsZipAnchor', () => {
  it('a hero form keeps the id while its own field is the first with it', () => {
    const input = el();
    expect(holdsZipAnchor(page(input, el()), input, el(), true)).toBe(true);
  });

  it('a second hero form lets go of it', () => {
    expect(holdsZipAnchor(page(el(), el()), el(), el(), true)).toBe(false);
  });

  it('another form takes it only as the first ZIP form of a page without it', () => {
    const form = el();
    expect(holdsZipAnchor(page(null, form), el(), form, false)).toBe(true);
    expect(holdsZipAnchor(page(null, el()), el(), form, false)).toBe(false);
    expect(holdsZipAnchor(page(el(), form), el(), form, false)).toBe(false);
  });
});
