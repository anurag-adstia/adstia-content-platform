import { describe, expect, it } from 'vitest';

import { DESKTOP_WIDTH, desktopFit } from '@/studio/lib/previewFit';

describe('desktopFit', () => {
  it('lays the page out at desktop width and scales it to the canvas', () => {
    const fit = desktopFit({ width: 960, height: 800 })!;
    expect(fit.scale).toBe(960 / DESKTOP_WIDTH);
    expect(fit.width).toBe(DESKTOP_WIDTH);
    expect(fit.height).toBeCloseTo(800 / fit.scale);
    // the scaled frame fills the canvas exactly
    expect(fit.box).toEqual({ width: 960, height: 800 });
  });

  it('fills a canvas wider than desktop width at full size', () => {
    expect(desktopFit({ width: 1500, height: 900 })).toEqual({
      scale: 1,
      width: 1500,
      height: 900,
      box: { width: 1500, height: 900 },
    });
  });

  it('waits for the canvas to be measured', () => {
    expect(desktopFit(null)).toBeNull();
    expect(desktopFit({ width: 0, height: 0 })).toBeNull();
  });
});
