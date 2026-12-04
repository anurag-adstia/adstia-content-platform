"use client";

import { storyblokEditable, SbBlokData } from "@storyblok/react";
import Image from "next/image";
import { CARRIERS } from "@/constants";
import { proxyImage } from "@/utils/proxyImage";

interface LogoCarouselBlok extends SbBlokData {
  _uid: string;
  component: "logoCarousel";
  vertical?: string;
}

// Slot width matches .logoCarousel__slot width in custom.css
const SLOT_WIDTH_PX = 180;
// Generous viewport estimate so strips always exceed screen width
const VIEWPORT_ESTIMATE_PX = 1600;

/** Storyblok logoCarousel. */
export default function LogoCarousel({ blok }: { blok: LogoCarouselBlok }) {
  return (
    <LogoCarouselView
      vertical={blok.vertical}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}

/** Scrolling carrier logos for a vertical. Neutral props, shared by Storyblok and the CMS. */
export function LogoCarouselView({
  vertical: verticalProp,
  editable = {},
}: {
  vertical?: string | null;
  editable?: Record<string, string>;
}) {
  const vertical = verticalProp || "auto";
  const items = CARRIERS.filter((c) => c.vertical === vertical);

  if (items.length === 0) return null;

  // Ensure each strip is wide enough to fill (and exceed) the viewport
  const copiesNeeded = Math.max(
    1,
    Math.ceil(VIEWPORT_ESTIMATE_PX / (items.length * SLOT_WIDTH_PX))
  );
  const stripItems = Array.from(
    { length: items.length * copiesNeeded },
    (_, i) => items[i % items.length]
  );

  const strip = (suffix: string) =>
    stripItems.map((item, i) => (
      <div key={`${suffix}-${item.name}-${i}`} className="logoCarousel__slot">
        <Image
          src={proxyImage(item.logo_url)}
          alt={`${item.name} logo`}
          width={120}
          height={36}
          className="object-contain"
          unoptimized={true}
        />
      </div>
    ));

  return (
    <div {...editable} className="logoCarousel">
      <div className="logoCarousel__track">
        <div className="logoCarousel__strip">{strip("a")}</div>
        <div className="logoCarousel__strip">{strip("b")}</div>
      </div>
    </div>
  );
}
