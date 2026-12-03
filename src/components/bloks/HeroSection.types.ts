import { HeroType, ctaType, HeroStyle } from "@/types/select";
import type { StoryblokLink } from "@/types/storyblok";
import type { buttonWidth, buttonVariant } from "@/types/select";

export interface HeroSectionBlok {
  heroHighlights?: Array<{
    _uid: string;
    [key: string]: unknown;
  }>;
  heroType?: HeroType;
  heading?: string;
  subheading?: string;
  ctaType?: ctaType;
  heroStyle?: HeroStyle;
  heroBreadcrumb?: boolean;
  heroAuthor?: boolean;
  heroPublish?: boolean;
  heroDisclaimer?: boolean;
  headline?: string;
  image?: {
    filename: string;
    alt?: string;
  };
  ctaButtonUrl?: StoryblokLink;
  ctaButtonText?: string;
  [key: string]: any;
  button?: Array<{
    _uid: string;
    component: "button";
    ButtonText?: string;
    ButtonUrl?: StoryblokLink;
    buttonWidth?: buttonWidth;
    variant?: buttonVariant;
  }>;

  form?: Array<{
    _uid: string;
    component: "form";
    buttonText?: string;
    label?: string;
    passQueryString?: boolean;
  }>;
  disclaimer?: any;
}
