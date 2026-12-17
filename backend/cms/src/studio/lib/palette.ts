/**
 * The brand colour palette the editor offers: chart colours and the text colour menu.
 * Blue and green are the brand scales (13 shades each); grey is built from the site's own
 * greys (globals.css --neutrals-*). Shades are numbered lightest (1) to darkest.
 * Colours are stored as upper-case hex, which the site draws as is (chartColor.ts).
 */

export interface PaletteColor {
  /** "Blue 7" */
  label: string;
  /** "#077DFF" */
  value: string;
  /** The brand's main shade of the scale. */
  brand?: boolean;
}

export interface PaletteScale {
  name: string;
  colors: PaletteColor[];
}

const scale = (name: string, values: string[], brand?: string): PaletteScale => ({
  name,
  colors: values.map((value, index) => ({
    label: `${name} ${index + 1}`,
    value,
    ...(value === brand ? { brand: true } : {}),
  })),
});

export const PALETTE: PaletteScale[] = [
  scale(
    'Blue',
    [
      '#F0F6FF', '#C9E2FF', '#A2CEFF', '#7CBAFF', '#55A5FF', '#2E91FF', '#077DFF',
      '#0770E6', '#0863CD', '#0857B5', '#084A9C', '#093D83', '#09306A',
    ],
    '#077DFF',
  ),
  scale(
    'Green',
    [
      '#F0F6FF', '#DBF8F2', '#C6F9E5', '#B1FBD8', '#9BFCCB', '#86FDBE', '#71FFB1',
      '#5FDF99', '#4DC081', '#3BA069', '#288050', '#166138', '#044120',
    ],
    '#71FFB1',
  ),
  scale('Grey', [
    '#FFFFFF', '#F8F8F8', '#EBECEE', '#DADBDD', '#C8C8C8',
    '#A0A0A0', '#777777', '#4F4F4F', '#302F2F', '#100F0F',
  ]),
]; // prettier-ignore

/** The site's colour tokens (globals.css), which older chart colours were saved as. */
const TOKENS: Record<string, string> = {
  primary_600: '#09306A',
  primary_500: '#0660C4',
  primary_400: '#077DFF',
  primary_300: '#4DA1FD',
  primary_200: '#A3C7F7',
  primary_100: '#C5DEFF',
  primary_50: '#F0F6FF',
  secondary_500: '#044120',
  secondary_400: '#0D944B',
  secondary_300: '#14E071',
  secondary_200: '#71FFB1',
  secondary_100: '#BEFAD9',
  secondary_50: '#EBFFF5',
  neutrals_500: '#100F0F',
  neutrals_400: '#4F4F4F',
  neutrals_300: '#C8C8C8',
  neutrals_200: '#EBECEE',
  neutrals_100: '#F8F8F8',
  neutrals_50: '#FFFFFF',
};

const HEX = /^#[0-9a-f]{6}$/i;

/** "#abc" or "#AABBCC" (with or without #) as "#AABBCC"; null when it is not a hex colour. */
export function normalizeHex(input: string): string | null {
  let hex = input.trim().replace(/^#?/, '#');
  if (/^#[0-9a-f]{3}$/i.test(hex)) hex = `#${[...hex.slice(1)].map((c) => c + c).join('')}`;
  return HEX.test(hex) ? hex.toUpperCase() : null;
}

/**
 * What a saved colour is, to draw its swatch and name: a palette colour (the first match,
 * so the shared lightest shade reads as Blue 1), a site token, or any other hex ("Custom").
 * Null for an empty or unknown value.
 */
export function describeColor(
  value: unknown,
): { hex: string; label: string; brand?: boolean } | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  const token = TOKENS[value.trim()];
  const hex = token ?? normalizeHex(value);
  if (!hex) return null;
  for (const { colors } of PALETTE) {
    const match = colors.find((color) => color.value === hex);
    if (match && !token) return { hex, label: match.label, brand: match.brand };
  }
  return { hex, label: token ? value.trim() : 'Custom' };
}
