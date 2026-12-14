import { describe, expect, it } from 'vitest';

import { inlineLinks } from './inlineLinks';

describe('inlineLinks', () => {
  it('keeps plain text as one part', () => {
    expect(inlineLinks('Up to $500')).toEqual([{ kind: 'text', text: 'Up to $500' }]);
    expect(inlineLinks('')).toEqual([]);
    expect(inlineLinks(null)).toEqual([]);
  });

  it('turns [text](url) into a link', () => {
    expect(inlineLinks('See [Aetna plans](/medicare/aetna) here')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'link', text: 'Aetna plans', href: '/medicare/aetna', external: false },
      { kind: 'text', text: ' here' },
    ]);
    expect(inlineLinks('[Site](https://example.com/a?b=1)')).toEqual([
      { kind: 'link', text: 'Site', href: 'https://example.com/a?b=1', external: true },
    ]);
  });

  it('links bare addresses without trailing punctuation', () => {
    expect(inlineLinks('Visit https://medicare.gov.')).toEqual([
      { kind: 'text', text: 'Visit ' },
      { kind: 'link', text: 'https://medicare.gov', href: 'https://medicare.gov', external: true },
      { kind: 'text', text: '.' },
    ]);
  });

  it('allows mailto, tel and anchors', () => {
    expect(inlineLinks('[Call](tel:+18005551234)')[0]).toMatchObject({ href: 'tel:+18005551234' });
    expect(inlineLinks('[Mail](mailto:a@b.co)')[0]).toMatchObject({ href: 'mailto:a@b.co' });
    expect(inlineLinks('[Jump](#faq)')[0]).toMatchObject({ href: '#faq', external: false });
  });

  it('leaves unsafe or odd targets as text', () => {
    expect(inlineLinks('[x](javascript:alert(1))')).toEqual([
      { kind: 'text', text: '[x](javascript:alert(1))' },
    ]);
    expect(inlineLinks('[x](//evil.com)')).toEqual([{ kind: 'text', text: '[x](//evil.com)' }]);
    expect(inlineLinks('[just brackets]')).toEqual([{ kind: 'text', text: '[just brackets]' }]);
  });
});
