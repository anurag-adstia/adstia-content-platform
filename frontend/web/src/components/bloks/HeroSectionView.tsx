import type { ReactNode } from 'react';
import Image from 'next/image';

import AuthorInfo from '@/components/ui/AuthorInfo';
import Breadcrumbs, { type BreadcrumbLink } from '@/components/ui/Breadcrumbs';
import Button from '@/components/ui/Button';
import type { Byline, Bylines } from '@/components/ui/byline';
import DateInfo from '@/components/ui/DateInfo';
import ZipForm from '@/components/ui/ZipForm';
import type { ArticleDates } from '@/components/ui/ArticleLayoutView';
import type { buttonVariant, buttonWidth, ctaType, HeroStyle, HeroType } from '@/types/select';
import { proxyImage } from '@/utils/proxyImage';

import { HeroHighlightView, type HeroHighlightProps } from './HeroHighlight';

/**
 * The page hero (four layouts). Neutral props: the Storyblok component (HeroSection) and the
 * native CMS template both map their data onto these, so the markup exists once.
 */
export type HeroSectionViewProps = {
  hero: {
    heroType?: HeroType | null;
    heroStyle?: HeroStyle | null;
    ctaType?: ctaType | null;
    heading?: string | null;
    subheading?: string | null;
    image?: { url: string; alt?: string | null } | null;
    heroHighlights?: (HeroHighlightProps & { key: string })[];
    heroAuthor?: boolean | null;
    heroPublish?: boolean | null;
    heroDisclaimer?: boolean | null;
    /** Rendered disclaimer: Storyblok gives HTML, the CMS gives rendered rich text. */
    disclaimer?: HeroDisclaimer | null;
  };
  /** The first button of the hero's button field, if any. */
  button?: {
    text?: string | null;
    href: string;
    width?: buttonWidth;
    variant?: buttonVariant;
  } | null;
  /** The hero's ZIP form, if any. */
  form?: {
    buttonText?: string | null;
    label?: string | null;
    passQueryString?: boolean | null;
  } | null;
  /** Breadcrumb trail, or null when the hero should not show breadcrumbs. */
  breadcrumbs?: BreadcrumbLink[] | null;
  bylines: Bylines;
  /** Single author used when there are no bylines (legacy). */
  author?: Byline;
  dates: ArticleDates;
  productType?: string;
  /** Storyblok visual-editor attributes (empty outside the Storyblok editor). */
  editable?: Record<string, string>;
};

export type HeroDisclaimer = { html: string } | { content: ReactNode };

function HeroDisclaimerBody({
  className,
  disclaimer,
}: {
  className: string;
  disclaimer: HeroDisclaimer;
}) {
  return 'html' in disclaimer ? (
    <div className={className} dangerouslySetInnerHTML={{ __html: disclaimer.html }} />
  ) : (
    <div className={className}>{disclaimer.content}</div>
  );
}

export default function HeroSectionView({
  hero,
  button,
  form,
  breadcrumbs,
  bylines,
  author,
  dates,
  productType,
  editable = {},
}: HeroSectionViewProps) {
  const isLight = hero.heroStyle === 'light';
  const heroBgClass = isLight ? 'bg-primary-50' : 'bg-primary-600';
  //const heroBgClass = isLight ? "bg-primary-50" : "bg-primary-600 bg-[url('https://a.storyblok.com/f/289191814361937/1440x658/dd6ff2a2b9/doodlebg.svg')] bg-cover bg-center bg-no-repeat";
  const headingTextClass = isLight ? 'text-primary-500' : 'text-neutrals-50';
  const paragraphTextClass = isLight ? 'text-neutrals-500' : 'text-neutrals-50';
  const disclaimerTextClass = isLight ? 'text-neutrals-400' : 'text-neutrals-50';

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

  const showBreadcrumbs = Boolean(breadcrumbs);
  const breadcrumbItems = breadcrumbs ?? undefined;
  if (hero.heroType === 'hero-1')
    return (
      <div className={`defaultHero ${heroBgClass}`}>
        <div className="container mx-auto">
          <div className="mx-auto max-w-2xl px-4 pt-[94px] pb-6 lg:px-0 lg:py-32">
            <div className="heroSectionContent flex flex-col gap-8" {...editable}>
              <div className="heroSectionHeadlineWrapper flex flex-col gap-8">
                {showBreadcrumbs && (
                  <div className="breadcrumbsWrapper flex justify-center" suppressHydrationWarning>
                    <Breadcrumbs items={breadcrumbItems} isLight={isLight} />
                  </div>
                )}
                <div className="heroSectionHeadline">
                  <h1 className={`headingXXL text-center ${headingTextClass}`}>{hero.heading}</h1>
                </div>
                {hero.subheading && (
                  <div className="heroSectionSubHeadline">
                    <p className={`paragraphMD text-center ${paragraphTextClass}`}>
                      {hero.subheading}
                    </p>
                  </div>
                )}
                {(hero.heroAuthor || hero.heroPublish) && (
                  <div className="flex flex-col justify-center gap-[12px] md:flex-row md:items-center">
                    {hero.heroAuthor && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {bylines.authors.map((a) => (
                          <AuthorInfo key={a.key} person={a} roleLabel="Written By" />
                        ))}
                        {bylines.editors.map((e) => (
                          <AuthorInfo key={e.key} person={e} roleLabel="Edited By" />
                        ))}
                        {bylines.reviewers.map((r) => (
                          <AuthorInfo key={r.key} person={r} roleLabel="Reviewed By" />
                        ))}
                        {!bylines.authors.length &&
                          !bylines.editors.length &&
                          !bylines.reviewers.length &&
                          author && <AuthorInfo person={author} />}
                      </div>
                    )}
                    {hero.heroPublish && <DateInfo {...dates} />}
                  </div>
                )}
              </div>
              {hero.ctaType && hero.ctaType !== 'none' && (
                <div className="heroSectionHeadlineCTAWrapper flex flex-col gap-8">
                  <div className="heroSectionCTA text-center">
                    {(() => {
                      switch (hero.ctaType) {
                        case 'link':
                          if (!button) return null;
                          return (
                            <Button
                              text={button.text || ''}
                              href={button.href}
                              width={button.width}
                              variant={button.variant}
                              productType={productType}
                            />
                          );
                        case 'zipform':
                          return (
                            <ZipForm
                              primary
                              text={form?.buttonText || ''}
                              label={form?.label || ''}
                              querystring={form?.passQueryString ?? undefined}
                              productType={productType}
                              redirectTo={redirectTo}
                            />
                          );
                        default:
                          return null;
                      }
                    })()}
                  </div>

                  {hero.heroHighlights?.length ? (
                    <ul className="heroHighlights flex justify-center gap-2">
                      {hero.heroHighlights.map((highlight) => (
                        <li key={highlight.key} className="heroHighlightItem">
                          <HeroHighlightView {...highlight} textClass={paragraphTextClass} />
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  switch (hero.heroType) {
    case 'hero-2':
      return (
        <div className={`defaultHero ${heroBgClass}`}>
          <div className="container mx-auto">
            <div className="mx-auto max-w-2xl px-4 py-[calc(1.5rem+70px)] md:px-6">
              <div className="heroSectionContent" {...editable}>
                <div className="heroSectionHeadlineWrapper flex flex-col gap-8">
                  {showBreadcrumbs && (
                    <div suppressHydrationWarning>
                      <Breadcrumbs
                        items={breadcrumbItems}
                        isLight={isLight}
                        className="justify-center"
                      />
                    </div>
                  )}
                  <div className="heroSectionHeadline">
                    <h1 className={`headingXXL text-center ${headingTextClass}`}>{hero.heading}</h1>
                  </div>
                  <div className="heroSectionSubHeadline">
                    <p className={`paragraph text-center ${paragraphTextClass}`}>
                      {hero.subheading}
                    </p>
                  </div>
                  {(hero.heroAuthor || hero.heroPublish) && (
                    <div className="flex flex-col justify-center gap-[12px] md:flex-row md:items-center">
                      {hero.heroAuthor && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {bylines.authors.map((a) => (
                            <AuthorInfo key={a.key} person={a} roleLabel="Written By" />
                          ))}
                          {bylines.editors.map((e) => (
                            <AuthorInfo key={e.key} person={e} roleLabel="Edited By" />
                          ))}
                          {bylines.reviewers.map((r) => (
                            <AuthorInfo key={r.key} person={r} roleLabel="Reviewed By" />
                          ))}
                          {!bylines.authors.length &&
                            !bylines.editors.length &&
                            !bylines.reviewers.length &&
                            author && <AuthorInfo person={author} />}
                        </div>
                      )}
                      {hero.heroPublish && <DateInfo {...dates} />}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    case 'hero-3':
      return (
        <div className={`defaultHero relative w-full overflow-hidden ${heroBgClass}`}>
          <div className="grid min-h-[600px] grid-cols-1 lg:grid-cols-2">
            <div className="flex items-center">
              <div
                className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-14 md:max-w-7xl md:px-6 lg:py-28"
                {...editable}
              >
                {showBreadcrumbs && (
                  <div suppressHydrationWarning>
                    <Breadcrumbs items={breadcrumbItems} isLight={isLight} />
                  </div>
                )}

                {hero.heading && (
                  <h1 className={`headingXXL text-left ${headingTextClass}`}>{hero.heading}</h1>
                )}

                {hero.subheading && (
                  <p className={`paragraphMD text-left ${paragraphTextClass}`}>{hero.subheading}</p>
                )}

                {(hero.heroAuthor || hero.heroPublish) && (
                  <div className="flex flex-col justify-start gap-[12px] md:flex-row md:items-center md:justify-normal">
                    {hero.heroAuthor && (
                      <div className="flex flex-wrap items-center gap-2">
                        {bylines.authors.map((a) => (
                          <AuthorInfo key={a.key} person={a} roleLabel="Written By" />
                        ))}
                        {bylines.editors.map((e) => (
                          <AuthorInfo key={e.key} person={e} roleLabel="Edited By" />
                        ))}
                        {bylines.reviewers.map((r) => (
                          <AuthorInfo key={r.key} person={r} roleLabel="Reviewed By" />
                        ))}
                        {/* Fallback to legacy single author if needed */}
                        {!bylines.authors.length &&
                          !bylines.editors.length &&
                          !bylines.reviewers.length &&
                          author && <AuthorInfo person={author} />}
                      </div>
                    )}
                    {hero.heroPublish && <DateInfo {...dates} />}
                  </div>
                )}

                {hero.ctaType && hero.ctaType !== 'none' && (
                  <div className="heroSectionHeadlineCTAWrapper flex flex-col gap-8">
                    <div className="heroSectionCTA text-center">
                      {(() => {
                        switch (hero.ctaType) {
                          case 'link':
                            if (!button) return null;
                            return (
                              <Button
                                text={button.text || ''}
                                href={button.href}
                                width={button.width}
                                variant={button.variant}
                              />
                            );
                          case 'zipform':
                            return (
                              <ZipForm
                                primary
                                text={form?.buttonText || ''}
                                label={form?.label || ''}
                                querystring={form?.passQueryString ?? undefined}
                                productType={productType}
                                redirectTo={redirectTo}
                              />
                            );
                          default:
                            return null;
                        }
                      })()}
                    </div>

                    {hero.heroHighlights?.length ? (
                      <ul className="heroHighlights flex gap-2">
                        {hero.heroHighlights.map((highlight) => (
                          <li key={highlight.key} className="heroHighlightItem">
                            <HeroHighlightView {...highlight} textClass={paragraphTextClass} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                )}
                {(() => {
                  switch (hero.heroDisclaimer) {
                    case true:
                      if (!button) return null;
                      return (
                        hero.disclaimer && (
                          <div className="heroDisclaimer flex flex-col gap-[8px]">
                            <span
                              className={`${paragraphTextClass} text-xs font-semibold uppercase ${paragraphTextClass}`}
                            >
                              Disclosure:
                            </span>
                            <HeroDisclaimerBody
                              className={`${paragraphTextClass} prose-sm text-xs ${disclaimerTextClass}`}
                              disclaimer={hero.disclaimer}
                            />
                          </div>
                        )
                      );
                    default:
                      return null;
                  }
                })()}
              </div>
            </div>

            {/* RIGHT: IMAGE */}
            <div className="relative hidden lg:block">
              {hero.image?.url && (
                <Image
                  src={proxyImage(hero.image.url)}
                  alt={hero.image.alt || ''}
                  fill
                  priority
                  sizes="50vw"
                  className="object-cover"
                />
              )}
            </div>
            {hero.image?.url && (
              <div className="featuredImage relative aspect-video lg:hidden">
                <Image
                  src={proxyImage(hero.image.url)}
                  alt={hero.image.alt || ''}
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover"
                />
              </div>
            )}
          </div>
        </div>
      );
    case 'hero-4':
      return (
        <div className={`defaultHero relative w-full overflow-hidden ${heroBgClass}`} {...editable}>
          <div className="container mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-20 lg:px-[64px]">
            <div className="flex flex-col gap-8">
              <div className="flex w-full max-w-4xl flex-col gap-8">
                {/* Breadcrumb */}
                {showBreadcrumbs && (
                  <div suppressHydrationWarning>
                    <Breadcrumbs items={breadcrumbItems} isLight={isLight} />
                  </div>
                )}

                {/* Heading */}
                {hero.heading && (
                  <h1 className={`headingXXL text-left ${headingTextClass}`}>{hero.heading}</h1>
                )}
                {hero.subheading && (
                  <p className={`paragraphMD text-left ${paragraphTextClass}`}>{hero.subheading}</p>
                )}
                {hero.ctaType && hero.ctaType !== 'none' && (
                  <div className="heroSectionHeadlineCTAWrapper flex flex-col gap-8">
                    <div className="heroSectionCTA text-center">
                      {(() => {
                        switch (hero.ctaType) {
                          case 'link':
                            if (!button) return null;
                            return (
                              <Button
                                text={button.text || ''}
                                href={button.href}
                                width={button.width}
                                variant={button.variant}
                              />
                            );
                          case 'zipform':
                            return (
                              <ZipForm
                                primary
                                text={form?.buttonText || ''}
                                label={form?.label || ''}
                                querystring={form?.passQueryString ?? undefined}
                                productType={productType}
                                redirectTo={redirectTo}
                              />
                            );
                          default:
                            return null;
                        }
                      })()}
                    </div>

                    {hero.heroHighlights?.length ? (
                      <ul className="heroHighlights flex gap-2">
                        {hero.heroHighlights.map((highlight) => (
                          <li key={highlight.key} className="heroHighlightItem">
                            <HeroHighlightView {...highlight} textClass={paragraphTextClass} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                )}
                {(hero.heroAuthor || hero.heroPublish) && (
                  <div className="flex flex-col items-center gap-[8px] md:flex-row">
                    {hero.heroAuthor && author && <AuthorInfo person={author} />}
                    {hero.heroPublish && <DateInfo {...dates} />}
                  </div>
                )}
              </div>
              <div className="flex w-full flex-col gap-8">
                {hero.image?.url && (
                  <div className="featuredImage relative aspect-video">
                    <Image
                      src={proxyImage(hero.image.url)}
                      alt={hero.image.alt || ''}
                      fill
                      priority
                      sizes="100vw"
                      className="rounded-3xl object-cover"
                    />
                  </div>
                )}
                {(() => {
                  {
                    /* Disclosure */
                  }
                  switch (hero.heroDisclaimer) {
                    case true:
                      if (!button) return null;
                      return (
                        hero.disclaimer && (
                          <div className="heroDisclaimer flex flex-col gap-[8px]">
                            <span
                              className={`${paragraphTextClass} text-xs font-semibold uppercase ${paragraphTextClass}`}
                            >
                              Disclosure:
                            </span>
                            <HeroDisclaimerBody
                              className={`${paragraphTextClass} prose-sm text-xs ${disclaimerTextClass}`}
                              disclaimer={hero.disclaimer}
                            />
                          </div>
                        )
                      );
                    default:
                      return null;
                  }
                })()}
              </div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
