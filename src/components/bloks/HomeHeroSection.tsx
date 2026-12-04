import { storyblokEditable } from "@storyblok/react/rsc";

import type { HomeHeroSectionBlok } from "@/components/pages/Home.types";

import HomeHeroSectionView from "./HomeHeroSectionView";

/** Storyblok homeHeroSection: maps the Storyblok data onto HomeHeroSectionView. */
export default function HomeHeroSection({ blok }: { blok: HomeHeroSectionBlok }) {
  return (
    <HomeHeroSectionView
      heading={blok.heading}
      subheading={blok.subheading}
      image={blok.image?.filename ? { url: blok.image.filename, alt: blok.image.alt } : null}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
