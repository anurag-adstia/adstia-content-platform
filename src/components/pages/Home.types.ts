import { SbBlokData } from "@storyblok/react";
import { ListArticleBlok } from "./Knowledge.types";

export interface HomePageBlok extends SbBlokData {
  layout?: "fixed-width" | "full-width";
  pageType?: string;
  heroSection?: any[];
  body?: any[];
  sections?: any[];
  seoImage?: {
    filename: string;
    alt?: string;
  };
  metaTitle?: string;
  metaDescription?: string;
  preventIndex?: boolean;
}

export interface HomeHeroSectionBlok extends SbBlokData {
  heading: string;
  subheading?: string;
  image?: {
    filename: string;
    alt?: string;
  };
  heroStyle?: "dark" | "light";
}
