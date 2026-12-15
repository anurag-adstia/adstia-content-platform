'use client';

import Image from 'next/image';
import { useState } from 'react';

import ZipForm from '@/components/ui/ZipForm';
import { LockIcon, StarIcon, TrustpilotStar } from '@/icons';
import { proxyImage } from '@/utils/proxyImage';

const QUIZ_URL_MAPPING: Record<string, string> = {
  Auto: '/quiz/car-insurance-quiz',
  Health: '/quiz/health-insurance-quiz',
  Home: '/quiz/home-insurance-quiz',
  Life: '/quiz/life-insurance-quiz',
  Medicare: '/quiz/medicare-quiz',
  Pet: '/quiz/pet-insurance-quiz',
  Renters: '/quiz/renter-insurance-quiz',
};

export type HomeHeroSectionViewProps = {
  heading?: string | null;
  subheading?: string | null;
  image?: { url: string; alt?: string | null } | null;
  /** Storyblok visual-editor attributes (empty outside the Storyblok editor). */
  editable?: Record<string, string>;
};

/**
 * The homepage hero: heading, insurance type tabs and a ZIP form that goes to the chosen type's
 * quiz. Neutral props: the Storyblok component (HomeHeroSection) and the native block both map
 * their data onto these, so the markup exists once.
 */
export default function HomeHeroSectionView({
  heading,
  subheading,
  image,
  editable = {},
}: HomeHeroSectionViewProps) {
  const [selectedType, setSelectedType] = useState<string>('Renters');

  return (
    <section
      {...editable}
      className="bg-primary-600 relative flex min-h-[750px] items-center overflow-hidden pt-[120px] pb-20 lg:pt-[164px]"
    >
      {/* Background and Layout Containers */}
      <div className="absolute inset-y-0 right-0 z-0 mt-16 hidden w-1/2 lg:block">
        {image?.url && (
          <Image
            src={proxyImage(image.url)}
            alt={image.alt || ''}
            fill
            priority
            className="h-full w-full object-contain object-center"
            sizes="50vw"
          />
        )}
      </div>

      <div className="relative z-10 container mx-auto max-w-7xl px-4 md:px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="max-w-2xl lg:pr-16">
            <div className="flex flex-col items-center justify-center lg:items-start lg:justify-start">
              <h1
                itemProp="headline"
                className="mb-6 max-w-xl text-center text-4xl leading-[1.1] font-extrabold tracking-tight text-white md:text-5xl lg:text-left lg:text-6xl"
              >
                {heading}
              </h1>
              {subheading && (
                <p
                  itemProp="description"
                  className="paragraph text-neutrals-50 mb-6 max-w-lg text-center leading-relaxed lg:text-left"
                >
                  {subheading}
                </p>
              )}

              {/* Insurance Type Tabs */}
              <div className="mb-8 grid w-full grid-cols-3 gap-2 rounded-3xl bg-[rgba(7,95,195,0.30)] shadow-inner backdrop-blur-sm md:flex md:w-fit md:flex-wrap md:rounded-full">
                {['Auto', 'Health', 'Home', 'Life', 'Medicare', 'Pet', 'Renters'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`rounded-full px-2.5 py-1.5 text-[13px] font-bold transition-all duration-300 ${
                      selectedType === type
                        ? 'bg-[#077DFF] text-white shadow-lg'
                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {/* Quote Form Container */}
              <div className="w-full max-w-md">
                <div className="flex flex-col gap-2 rounded-3xl border bg-[#0A1A31] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                  <ZipForm
                    primary
                    text="Compare"
                    label="Enter your ZIP code"
                    redirectTo={QUIZ_URL_MAPPING[selectedType] ?? '/quiz/car-insurance-quiz'}
                  />
                  {/* Security Tagline */}
                  <div className="flex items-center justify-center gap-2 py-1.5 opacity-50 grayscale">
                    <LockIcon />
                    <span className="text-[10px] font-black tracking-widest text-white uppercase">
                      Secure. Free. Easy-to-use.
                    </span>
                  </div>
                </div>

                {/* Trustpilot Branding */}
                <div className="mt-8 flex items-center justify-center gap-3 lg:justify-start">
                  <span className="text-[15px] font-medium text-white opacity-80">Excellent</span>
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="rounded-[2px] bg-[#00b67a] p-1 shadow-sm">
                        <StarIcon width="12" height="12" viewBox="0 0 20 20" fill="white" />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <TrustpilotStar />
                    <span className="text-[15px] font-bold text-white">Trustpilot</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Empty column for the image spatial context on desktop */}
          <div className="hidden h-full min-h-[600px] lg:block" />
        </div>
      </div>
    </section>
  );
}
