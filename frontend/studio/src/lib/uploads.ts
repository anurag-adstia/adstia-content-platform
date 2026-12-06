/**
 * What the studio accepts as a new media file (studio.md §8, milestone 5), checked in the
 * browser before sending and again in the server action. The CMS checks again (types, alt).
 */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** The file picker's `accept`: what the media library takes, without SVG. */
export const UPLOAD_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/avif,application/pdf';

const ALLOWED = new Set(UPLOAD_ACCEPT.split(','));

/** Why this file and alt text cannot be uploaded, or null when they can. */
export function uploadProblem(
  file: { name: string; type: string; size: number } | null,
  alt: string,
): string | null {
  if (!file || file.size === 0) return 'Choose a file.';
  if (file.type === 'image/svg+xml') {
    // An SVG can carry scripts, and the site serves media from its own domain.
    return 'SVG files are not accepted. Use PNG, JPEG, WebP, GIF, AVIF or PDF.';
  }
  if (!ALLOWED.has(file.type)) return 'Use an image (PNG, JPEG, WebP, GIF, AVIF) or a PDF.';
  if (file.size > MAX_UPLOAD_BYTES) return 'The file is larger than 10 MB.';
  const text = alt.trim();
  if (!text) return 'Describe the image for screen readers and search engines.';
  if (text.length > 300) return 'Keep the alt text under 300 characters.';
  return null;
}
