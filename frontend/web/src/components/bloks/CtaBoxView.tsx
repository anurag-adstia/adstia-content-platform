'use client';
import Image from 'next/image';

import Button from '@/components/ui/Button';
import ZipForm from '@/components/ui/ZipForm';
import { StarIcon } from '@/icons';
import type { buttonVariant, buttonWidth, ctaBoxLayout, ctaBoxType } from '@/types/select';
import { proxyImage } from '@/utils/proxyImage';

import { HeroHighlightView, type HeroHighlightProps } from './HeroHighlight';

type Img = { url: string; alt?: string | null };

export type CtaBoxViewProps = {
  ctaLayout?: ctaBoxLayout | null;
  variant?: ctaBoxType | null;
  logo?: Img | null;
  logos?: Img[];
  trustItems?: {
    key: string;
    iconUrl?: string | null;
    iconAlt?: string | null;
    text?: string | null;
  }[];
  customHeading?: string | null;
  customSubheading?: string | null;
  button?: {
    text?: string | null;
    href: string;
    width?: buttonWidth;
    variant?: buttonVariant;
  } | null;
  form?: {
    buttonText?: string | null;
    label?: string | null;
    passQueryString?: boolean | null;
  } | null;
  highlights?: (HeroHighlightProps & { key: string })[];
  productType?: string;
  isCarrierPage?: boolean;
  editable?: Record<string, string>;
};

/** Call-to-action box (button or ZIP form). Neutral props, shared by Storyblok and the CMS. */
export default function CtaBoxView({
  ctaLayout,
  variant,
  logo,
  logos,
  trustItems,
  customHeading,
  customSubheading,
  button,
  form,
  highlights,
  productType,
  isCarrierPage,
  editable = {},
}: CtaBoxViewProps) {
  const isLight = ctaLayout === 'light';
  const isZipVariant = variant === 'zip';

  // Theme classes
  const containerClass = isLight ? 'bg-primary-50' : 'bg-primary-600';
  const headingClass = isLight ? 'text-primary-600' : 'text-white';
  const subheadingClass = isLight ? 'text-neutrals-500' : 'text-white/80';
  const footerTextClass = isLight ? 'text-neutrals-400' : 'text-white/60';

  // Map productType → quiz redirect URL
  const QUIZ_URLS: Record<string, string> = {
    car: '/quiz/car-insurance-quiz',
    home: '/quiz/home-insurance-quiz',
    life: '/quiz/life-insurance-quiz',
    pet: '/quiz/pet-insurance-quiz',
    health: '/quiz/health-insurance-quiz',
    medicare: '/quiz/medicare-quiz',
    renters: '/quiz/renter-insurance-quiz',
  };
  const redirectTo = productType ? (QUIZ_URLS[productType.toLowerCase()] ?? undefined) : undefined;

  return (
    <section {...editable} className="mb-8">
      <div
        className={`mx-auto max-w-7xl overflow-hidden rounded-4xl ${containerClass} transition-colors duration-300`}
        data-section="ctaBox"
      >
        <div className="flex flex-col items-center p-6 text-center md:p-12">
          {/* Logo - only for Simple variant or if explicitly provided for Zip */}
          {(!isZipVariant || logo?.url) && (
            <div className="mb-[24px] shrink-0">
              {logo?.url ? (
                <Image
                  src={proxyImage(logo.url)}
                  alt={logo.alt || 'Logo'}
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
              {customHeading}
            </h2>
            {customSubheading && (
              <p className={`${subheadingClass} paragraph mb-0 font-medium`}>{customSubheading}</p>
            )}
          </div>

          {/* CTA Area */}
          <div className="mx-auto w-full max-w-2xl">
            {isZipVariant ? (
              <div className="flex flex-col items-center">
                <div className="w-full">
                  <ZipForm
                    text={form?.buttonText || 'Get My Quotes'}
                    label={form?.label || 'Enter your ZIP code'}
                    querystring={form?.passQueryString ?? undefined}
                    productType={productType}
                    redirectTo={redirectTo}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                {button && (
                  <Button
                    text={button.text || ''}
                    href={isCarrierPage && redirectTo ? redirectTo : button.href}
                    width={button.width || 'cta'}
                    variant={button.variant || 'secondary'}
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
              {trustItems && trustItems.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-white/90">
                  {trustItems.map((item, index) => (
                    <div
                      key={item.key || index}
                      className="flex flex-col items-center gap-3 md:flex-row"
                    >
                      {index > 0 && <div className="hidden h-4 w-px bg-white/20 md:block"></div>}
                      {item.iconUrl && (
                        <Image
                          src={proxyImage(item.iconUrl)}
                          alt={item.iconAlt || ''}
                          width={20}
                          height={20}
                          className="h-5 w-auto object-contain"
                          unoptimized
                        />
                      )}
                      <span className="text-neutrals-500 font-bold whitespace-nowrap">
                        {item.text}
                      </span>
                      {item.text?.toLowerCase().includes('reviews') && (
                        <div className="ml-1 flex text-yellow-400">
                          {[...Array(5)].map((_, i) => (
                            <StarIcon key={i} />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Dynamic Partners / Logos section */}
              {logos && logos.length > 0 && (
                <div className="flex items-center justify-center gap-x-12 gap-y-8 md:flex-wrap">
                  {logos.map((logo, index) => (
                    <div key={index} className="relative h-[17px] w-[132px]">
                      <Image
                        src={proxyImage(logo.url)}
                        alt={logo.alt || 'Partner Logo'}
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
          {highlights?.length ? (
            <ul className="mt-12 flex flex-wrap justify-center gap-6">
              {highlights.map((highlight) => (
                <li key={highlight.key} className="flex items-center gap-2">
                  <HeroHighlightView {...highlight} textClass={footerTextClass} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}
