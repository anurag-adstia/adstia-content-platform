import { describe, expect, it } from 'vitest';

import { describeColor, normalizeHex, PALETTE } from '@/studio/lib/palette';

describe('brand palette', () => {
  it('has blue and green (13 shades) and grey, numbered lightest to darkest', () => {
    expect(PALETTE.map((scale) => [scale.name, scale.colors.length])).toEqual([
      ['Blue', 13],
      ['Green', 13],
      ['Grey', 10],
    ]);
    for (const { colors } of PALETTE) {
      colors.forEach((color, index) => expect(color.label).toMatch(new RegExp(` ${index + 1}$`)));
      for (const color of colors) expect(color.value).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('marks the brand shades', () => {
    const brand = PALETTE.flatMap((scale) => scale.colors).filter((color) => color.brand);
    expect(brand.map((color) => [color.label, color.value])).toEqual([
      ['Blue 7', '#077DFF'],
      ['Green 7', '#71FFB1'],
    ]);
  });
});

describe('describeColor', () => {
  it('names palette colours, whatever the case', () => {
    expect(describeColor('#077dff')).toEqual({ hex: '#077DFF', label: 'Blue 7', brand: true });
    expect(describeColor('#044120')).toMatchObject({ label: 'Green 13' });
  });

  it('shows older site tokens with their colour', () => {
    expect(describeColor('primary_400')).toEqual({ hex: '#077DFF', label: 'primary_400' });
    expect(describeColor('neutrals_200')).toEqual({ hex: '#EBECEE', label: 'neutrals_200' });
  });

  it('calls other hex values Custom; empty or unknown values are null', () => {
    expect(describeColor('#85B6FF')).toEqual({ hex: '#85B6FF', label: 'Custom' });
    expect(describeColor('')).toBeNull();
    expect(describeColor(null)).toBeNull();
    expect(describeColor('banana')).toBeNull();
  });
});

describe('normalizeHex', () => {
  it('accepts 3 or 6 digits, with or without #', () => {
    expect(normalizeHex('1a73e8')).toBe('#1A73E8');
    expect(normalizeHex(' #abc ')).toBe('#AABBCC');
    expect(normalizeHex('#12345')).toBeNull();
    expect(normalizeHex('red')).toBeNull();
  });
});
