/**
 * CSS colour for a chart colour setting: a design token ("primary_400" → var(--primary-400))
 * or, where Storyblok's colour picker was used, a CSS colour such as "#85B6FF".
 * Empty or non-text values give undefined, so the view uses its default colour.
 */
export const chartColor = (color: unknown): string | undefined => {
  if (typeof color !== 'string' || !color.trim()) return undefined;
  const value = color.trim();
  if (/^(#|rgba?\(|hsla?\()/i.test(value)) return value;
  return `var(--${value.replace('_', '-')})`;
};
