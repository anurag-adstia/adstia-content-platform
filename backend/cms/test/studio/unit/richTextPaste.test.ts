import { describe, expect, it } from 'vitest';

import { pastedHref } from '@/studio/lib/richtext/nodes';

describe('links pasted from other apps', () => {
  it('keep safe addresses, and unwrap Google Docs redirects', () => {
    expect(pastedHref('https://example.com/a')).toBe('https://example.com/a');
    expect(pastedHref(' /car-insurance ')).toBe('/car-insurance');
    expect(pastedHref('#faq')).toBe('#faq');
    expect(pastedHref('mailto:hi@example.com')).toBe('mailto:hi@example.com');
    expect(
      pastedHref('https://www.google.com/url?q=https://example.com/b&sa=D&source=docs'),
    ).toBe('https://example.com/b');
  });

  it('drop addresses a link may not have', () => {
    expect(pastedHref('javascript:alert(1)')).toBeNull();
    expect(pastedHref('data:text/html,hi')).toBeNull();
    expect(pastedHref('https://www.google.com/url?q=javascript:alert(1)')).toBeNull();
    expect(pastedHref(null)).toBeNull();
    expect(pastedHref('')).toBeNull();
  });
});
