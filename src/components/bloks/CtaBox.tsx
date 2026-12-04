"use client";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import type { ctaBoxLayout, ctaBoxType, ctaType, buttonVariant, buttonWidth } from "@/types/select";
import type { StoryblokLink } from "@/types/storyblok";
import { getStoryblokHref } from "@/utils/storyblokLink";

import CtaBoxView from "./CtaBoxView";

interface CtaBoxBlok extends SbBlokData {
  _uid: string;
  component: "ctaBox";
  ctaLayout?: ctaBoxLayout; // dark | light
  variant?: ctaBoxType; // simple | zip
  ctaType?: ctaType;
  logo?: {
    filename: string;
    alt?: string;
  };
  logos?: Array<{
    filename: string;
    alt?: string;
  }>;
  trustItems?: Array<{
    _uid: string;
    component: "trustItems";
    icon?: {
      filename: string;
      alt?: string;
    };
    text?: string;
  }>;
  customHeading?: string;
  customSubheading?: string;
  heroHighlights?: any[];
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
    component: "zipcodeForm";
    buttonText?: string;
    label?: string;
    passQueryString?: boolean;
  }>;
}

/** Storyblok ctaBox. */
export default function CtaBox({
  blok,
  productType,
  isCarrierPage,
}: {
  blok: CtaBoxBlok;
  productType?: string;
  isCarrierPage?: boolean;
}) {
  const button = blok.button?.[0];
  return (
    <CtaBoxView
      ctaLayout={blok.ctaLayout}
      variant={blok.variant}
      logo={blok.logo?.filename ? { url: blok.logo.filename, alt: blok.logo.alt } : null}
      logos={blok.logos?.map((logo) => ({ url: logo.filename, alt: logo.alt }))}
      trustItems={blok.trustItems?.map((item) => ({
        key: item._uid,
        iconUrl: item.icon?.filename,
        iconAlt: item.icon?.alt,
        text: item.text,
      }))}
      customHeading={blok.customHeading}
      customSubheading={blok.customSubheading}
      button={
        button
          ? {
              text: button.ButtonText,
              href: getStoryblokHref(button.ButtonUrl),
              width: button.buttonWidth,
              variant: button.variant,
            }
          : null
      }
      form={blok.form?.[0]}
      highlights={blok.heroHighlights?.map((highlight) => ({
        key: highlight._uid,
        text: highlight.text,
        iconUrl: highlight.icon?.filename,
        iconAlt: highlight.icon?.alt,
      }))}
      productType={productType}
      isCarrierPage={isCarrierPage}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
