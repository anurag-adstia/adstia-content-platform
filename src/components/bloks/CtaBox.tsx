"use client";
import { storyblokEditable, StoryblokComponent, SbBlokData } from "@storyblok/react";
import type { ctaBoxLayout, ctaBoxType, ctaType, buttonVariant, buttonWidth } from "@/types/select";
import type { StoryblokLink } from "@/types/storyblok";
import Button from "@/components/ui/Button";
import ZipForm from "@/components/ui/ZipForm";
import { getStoryblokHref } from "@/utils/storyblokLink";
import Image from "next/image";
import { StarIcon } from "@/icons";
import { proxyImage } from "@/utils/proxyImage";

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

export default function CtaBox({ blok, productType, isCarrierPage }: { blok: CtaBoxBlok; productType?: string; isCarrierPage?: boolean }) {
  const isLight = blok.ctaLayout === "light";
  const isZipVariant = blok.variant === "zip";

  // Theme classes
  const containerClass = isLight ? "bg-primary-50" : "bg-primary-600";
  const headingClass = isLight ? "text-primary-600" : "text-white";
  const subheadingClass = isLight ? "text-neutrals-500" : "text-white/80";
  const footerTextClass = isLight ? "text-neutrals-400" : "text-white/60";

  const button = blok.button?.[0];
  const form = blok.form?.[0];


  // Map productType → quiz redirect URL
  const QUIZ_URLS: Record<string, string> = {
    car: "/quiz/car-insurance-quiz",
    home: "/quiz/home-insurance-quiz",
    life: "/quiz/life-insurance-quiz",
    pet: "/quiz/pet-insurance-quiz",
    health: "/quiz/health-insurance-quiz",
    medicare: "/quiz/medicare-quiz",
    renters: "/quiz/renter-insurance-quiz",
  };
  const redirectTo = productType
    ? (QUIZ_URLS[productType.toLowerCase()] ?? undefined)
    : undefined;

  return (
    <section {...storyblokEditable(blok)} className="mb-8">
      <div
        className={`mx-auto max-w-7xl overflow-hidden rounded-4xl ${containerClass} transition-colors duration-300`}
        data-section="ctaBox"
      >
        <div className="flex flex-col items-center p-6 md:p-12 text-center">
          {/* Logo - only for Simple variant or if explicitly provided for Zip */}
          {(!isZipVariant || blok.logo?.filename) && (
            <div className="mb-[24px] shrink-0">
              {blok.logo?.filename ? (
                <Image
                  src={proxyImage(blok.logo.filename)}
                  alt={blok.logo.alt || "Logo"}
                  width={120}
                  height={48}
                  className="h-10 w-auto object-contain md:h-12"
                />
              ) : (
                !isZipVariant && (
                  <div className="flex items-center gap-2 text-2xl font-bold text-white">
                    <div className="h-8 w-8 rounded-full border-4 border-white"></div>
                  </div>
                )
              )}
            </div>
          )}

          {/* Content */}
          <div className="mx-auto mb-[24px] max-w-3xl">
            <h2
              className={`${headingClass} headingXL mb-[8px] leading-tight font-black tracking-tight`}
            >
              {blok.customHeading}
            </h2>
            {blok.customSubheading && (
              <p className={`${subheadingClass} paragraph mb-0 font-medium`}>
                {blok.customSubheading}
              </p>
            )}
          </div>

          {/* CTA Area */}
          <div className="mx-auto w-full max-w-2xl">
            {isZipVariant ? (
              <div className="flex flex-col items-center">
                <div className="w-full">
                  <ZipForm
                    text={form?.buttonText || "Get My Quotes"}
                    label={form?.label || "Enter your ZIP code"}
                    querystring={form?.passQueryString}
                    productType={productType}
                    redirectTo={redirectTo}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                {button && (
                  <Button
                    text={button.ButtonText || ""}
                    href={isCarrierPage && redirectTo ? redirectTo : getStoryblokHref(button.ButtonUrl)}
                    width={button.buttonWidth || "cta"}
                    variant={button.variant || "secondary"}
                    className="px-12! py-5! text-xl!"
                    widths="full"
                    productType={productType}
                  />
                )}
              </div>
            )}
          </div>

          {/* Footer Details - trust items and logos */}
          {isZipVariant && (
            <div className="mt-[24px] w-full max-w-4xl border-t border-white/10">
              {/* Trust Items / Reviews Area (Based on 7,669+ reviews etc.) */}
              {blok.trustItems && blok.trustItems.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-white/90">
                  {blok.trustItems.map((item, index) => (
                    <div key={item._uid || index} className="flex flex-col md:flex-row items-center gap-3">
                      {index > 0 && <div className="hidden h-4 w-px bg-white/20 md:block"></div>}
                      {item.icon?.filename && (
                        <Image
                          src={proxyImage(item.icon.filename)}
                          alt={item.icon.alt || ""}
                          width={20}
                          height={20}
                          className="h-5 w-auto object-contain"
                          unoptimized
                        />
                      )}
                      <span className="text-neutrals-500 font-bold whitespace-nowrap">
                        {item.text}
                      </span>
                      {item.text?.toLowerCase().includes("reviews") && (
                        <div className="ml-1 flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <StarIcon />

                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Dynamic Partners / Logos section */}
              {blok.logos && blok.logos.length > 0 && (
                <div className="flex md:flex-wrap items-center justify-center gap-x-12 gap-y-8">
                  {blok.logos.map((logo, index) => (
                    <div key={index} className="relative h-[17px] w-[132px]">
                      <Image
                        src={proxyImage(logo.filename)}
                        alt={logo.alt || "Partner Logo"}
                        fill
                        sizes="132px"
                        className="object-contain"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Highlights - if any */}
          {blok.heroHighlights?.length ? (
            <ul className="mt-12 flex flex-wrap justify-center gap-6">
              {blok.heroHighlights.map((highlight) => (
                <li key={highlight._uid} className="flex items-center gap-2">
                  <StoryblokComponent blok={highlight} textClass={footerTextClass} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
