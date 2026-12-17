import { describe, expect, it } from 'vitest';

import { chartColor } from '@/components/bloks/chartColor';

describe('chartColor', () => {
  it('turns design tokens into CSS variables', () => {
    expect(chartColor('primary_400')).toBe('var(--primary-400)');
  });

  it('uses CSS colours as they are (Storyblok colour-picker values)', () => {
    expect(chartColor('#85B6FF')).toBe('#85B6FF');
    expect(chartColor(' rgb(0, 103, 255) ')).toBe('rgb(0, 103, 255)');
  });

  it("gives undefined for empty or non-text values, so the view's default applies", () => {
    expect(chartColor('')).toBeUndefined();
    expect(chartColor(null)).toBeUndefined();
    expect(chartColor({ plugin: 'native-color-picker', color: '#85B6FF' })).toBeUndefined();
  });
});
