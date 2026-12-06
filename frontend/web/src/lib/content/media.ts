/** The parts of a Media document the site uses. */
export type MediaValue = {
  url?: string | null;
  alt?: string | null;
  title?: string | null;
  width?: number | null;
  height?: number | null;
};

/** A populated upload field, or null when empty or not populated (just an id). */
export const asMedia = (value: unknown): MediaValue | null =>
  value && typeof value === 'object' && 'url' in value ? (value as MediaValue) : null;

/** URL of an upload field's file ("" when there is none, like Storyblok's empty asset). */
export const mediaUrl = (value: unknown): string => asMedia(value)?.url ?? '';

export const mediaAlt = (value: unknown): string => asMedia(value)?.alt ?? '';
