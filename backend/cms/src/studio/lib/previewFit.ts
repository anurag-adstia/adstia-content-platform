/** The size of the studio's page preview. Pure. */

/**
 * How wide a Desktop preview lays the page out, scaled down to fit the canvas: narrower, the
 * site shows its phone and tablet layout (no table of contents card below 1024px), so a desktop
 * preview would not show the desktop page.
 */
export const DESKTOP_WIDTH = 1280;

/** The Desktop frame's size and scale for a canvas of `stage` (its inner size), or null. */
export function desktopFit(stage: { width: number; height: number } | null) {
  if (!stage || stage.width <= 0 || stage.height <= 0) return null;
  const scale = Math.min(1, stage.width / DESKTOP_WIDTH);
  return {
    scale,
    width: Math.max(DESKTOP_WIDTH, stage.width),
    height: stage.height / scale,
    box: { width: Math.max(DESKTOP_WIDTH, stage.width) * scale, height: stage.height },
  };
}
