'use client';

import { CARRIERS } from '@/constants';
import { fixedImage } from '@/utils/responsiveImage';

// Slot width matches .logoCarousel__slot width in custom.css
const SLOT_WIDTH_PX = 180;
// Generous viewport estimate so strips always exceed screen width
const VIEWPORT_ESTIMATE_PX = 1600;

/** Scrolling carrier logos for a vertical. */
export function LogoCarouselView({
  vertical: verticalProp,
  editable = {},
}: {
  vertical?: string | null;
  editable?: Record<string, string>;
}) {
  const vertical = verticalProp || 'auto';
  const items = CARRIERS.filter((c) => c.vertical === vertical);

  if (items.length === 0) return null;

  // Ensure each strip is wide enough to fill (and exceed) the viewport
  const copiesNeeded = Math.max(
    1,
    Math.ceil(VIEWPORT_ESTIMATE_PX / (items.length * SLOT_WIDTH_PX)),
  );
  const stripItems = Array.from(
    { length: items.length * copiesNeeded },
    (_, i) => items[i % items.length]!,
  );

  const strip = (suffix: string) =>
    stripItems.map((item, i) => (
      <div key={`${suffix}-${item.name}-${i}`} className="logoCarousel__slot">
        {/* A plain img, not next/image (K4): the logo keeps its 120px width and its height follows
            its aspect ratio, which next/image reports as a resize. It was unoptimized anyway. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={`${item.name} logo`}
          width={120}
          height={36}
          className="object-contain"
          style={{ color: 'transparent' }}
          {...fixedImage(item.logo_url, 120)}
        />
      </div>
    ));

  return (
    <div {...editable} className="logoCarousel">
      <div className="logoCarousel__track">
        <div className="logoCarousel__strip">{strip('a')}</div>
        <div className="logoCarousel__strip">{strip('b')}</div>
      </div>
    </div>
  );
}
