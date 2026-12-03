import { storyblokEditable, StoryblokComponent, renderRichText } from "@storyblok/react";
import { getStoryblokHref } from "@/utils/storyblokLink";
import Button from "@/components/ui/Button";
import ZipForm from "@/components/ui/ZipForm";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Image from "next/image";
import { HeroSectionBlok } from "./HeroSection.types";
import { AuthorStory } from "../pages/Author.types";
import AuthorInfo from "@/components/ui/AuthorInfo";
import DateInfo from "@/components/ui/DateInfo";
import { proxyImage } from "@/utils/proxyImage";

export default function HeroSection({
  blok,
  breadcrumbs,
  author,
  authors,
  editors,
  reviewers,
  lastEditorialUpdate,
  first_published_at,
  disableLastUpdated,
  productType,
}: {
  blok: HeroSectionBlok;
  breadcrumbs?: any[];
  author?: AuthorStory;
  authors?: AuthorStory[];
  editors?: AuthorStory[];
  reviewers?: AuthorStory[];
  lastEditorialUpdate?: string;
  first_published_at?: string;
  disableLastUpdated?: boolean;
  productType?: string;
}) {
  const button = blok.button?.[0];
  const form = blok.form?.[0];
  const isLight = blok.heroStyle === "light";
  const heroBgClass = isLight ? "bg-primary-50" : "bg-primary-600";
  //const heroBgClass = isLight ? "bg-primary-50" : "bg-primary-600 bg-[url('https://a.storyblok.com/f/289191814361937/1440x658/dd6ff2a2b9/doodlebg.svg')] bg-cover bg-center bg-no-repeat";
  const headingTextClass = isLight ? "text-primary-500" : "text-neutrals-50";
  const paragraphTextClass = isLight ? "text-neutrals-500" : "text-neutrals-50";
  const disclaimerTextClass = isLight ? "text-neutrals-400" : "text-neutrals-50";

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

  const editable = storyblokEditable(blok);

  const showBreadcrumbs =
    blok.heroBreadcrumb && breadcrumbs && breadcrumbs[0]?.position !== "footer";
  const breadcrumbItems = breadcrumbs?.[0]?.items;
  if (blok.heroType === "hero-1")
    return (
      <div className={`defaultHero ${heroBgClass}`}>
        <div className="container mx-auto">
          <div className="mx-auto max-w-2xl px-4 pt-[94px] pb-6 lg:px-0 lg:py-32">
            <div
              className="heroSectionContent flex flex-col gap-8"
              {...storyblokEditable(blok)}
            >
              <div className="heroSectionHeadlineWrapper flex flex-col gap-8">
                {showBreadcrumbs && (
                  <div className="breadcrumbsWrapper flex justify-center" suppressHydrationWarning>
                    <Breadcrumbs items={breadcrumbItems} isLight={isLight} />
                  </div>
                )}
                <div className="heroSectionHeadline">
                  <h1 className={`headingXXL text-center ${headingTextClass}`}>{blok.heading}</h1>
                </div>
                {blok.subheading && (
                  <div className="heroSectionSubHeadline">
                    <p className={`paragraphMD text-center ${paragraphTextClass}`}>
                      {blok.subheading}
                    </p>
                  </div>
                )}
                {(blok.heroAuthor || blok.heroPublish) && (
                  <div className="flex flex-col justify-center gap-[12px] md:flex-row md:items-center">
                    {blok.heroAuthor && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {authors?.map((a) => (
                          <AuthorInfo key={a.uuid} author={a} roleLabel="Written By" />
                        ))}
                        {editors?.map((e) => (
                          <AuthorInfo key={e.uuid} author={e} roleLabel="Edited By" />
                        ))}
                        {reviewers?.map((r) => (
                          <AuthorInfo key={r.uuid} author={r} roleLabel="Reviewed By" />
                        ))}
                        {!authors?.length && !editors?.length && !reviewers?.length && author && (
                          <AuthorInfo author={author} />
                        )}
                      </div>
                    )}
                    {blok.heroPublish && (
                      <DateInfo
                        lastEditorialUpdate={lastEditorialUpdate}
                        first_published_at={first_published_at}
                        disableLastUpdated={disableLastUpdated}
                      />
                    )}
                  </div>
                )}
              </div>
              {blok.ctaType && blok.ctaType !== "none" && (
                <div className="heroSectionHeadlineCTAWrapper flex flex-col gap-8">
                  <div className="heroSectionCTA text-center">
                    {(() => {
                      switch (blok.ctaType) {
                        case "link":
                          if (!button) return null;
                          return (
                            <Button
                              text={button.ButtonText || ""}
                              href={getStoryblokHref(button.ButtonUrl)}
                              width={button.buttonWidth}
                              variant={button.variant}
                              productType={productType}
                            />
                          );
                        case "zipform":
                          return (
                            <ZipForm
                              text={form?.buttonText || ""}
                              label={form?.label || ""}
                              querystring={form?.passQueryString}
                              productType={productType}
                              redirectTo={redirectTo}
                            />
                          );
                        default:
                          return null;
                      }
                    })()}
                  </div>

                  {blok.heroHighlights?.length ? (
                    <ul className="heroHighlights flex justify-center gap-2">
                      {blok.heroHighlights.map((highlight) => (
                        <li key={highlight._uid} className="heroHighlightItem">
                          <StoryblokComponent blok={highlight} textClass={paragraphTextClass} />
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
  switch (blok.heroType) {
    case "hero-2":
      return (
        <div className={`defaultHero ${heroBgClass}`}>
          <div className="container mx-auto">
            <div className="mx-auto max-w-2xl px-4 py-[calc(1.5rem+70px)] md:px-6">
              <div className="heroSectionContent" {...storyblokEditable(blok)}>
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
                    <h1 className={`headingXXL text-center ${headingTextClass}`}>{blok.heading}</h1>
                  </div>
                  <div className="heroSectionSubHeadline">
                    <p className={`paragraph text-center ${paragraphTextClass}`}>
                      {blok.subheading}
                    </p>
                  </div>
                  {(blok.heroAuthor || blok.heroPublish) && (
                    <div className="flex flex-col justify-center gap-[12px] md:flex-row md:items-center">
                      {blok.heroAuthor && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          {authors?.map((a) => (
                            <AuthorInfo key={a.uuid} author={a} roleLabel="Written By" />
                          ))}
                          {editors?.map((e) => (
                            <AuthorInfo key={e.uuid} author={e} roleLabel="Edited By" />
                          ))}
                          {reviewers?.map((r) => (
                            <AuthorInfo key={r.uuid} author={r} roleLabel="Reviewed By" />
                          ))}
                          {!authors?.length && !editors?.length && !reviewers?.length && author && (
                            <AuthorInfo author={author} />
                          )}
                        </div>
                      )}
                      {blok.heroPublish && (
                        <DateInfo
                          lastEditorialUpdate={lastEditorialUpdate}
                          first_published_at={first_published_at}
                          disableLastUpdated={disableLastUpdated}
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    case "hero-3":
      return (
        <div className={`defaultHero relative w-full overflow-hidden ${heroBgClass}`}>
          <div className="grid min-h-[600px] grid-cols-1 lg:grid-cols-2">
            <div className="flex items-center">
              <div
                className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-14 md:max-w-7xl md:px-6 lg:py-28"
                {...storyblokEditable(blok)}
              >
                {showBreadcrumbs && (
                  <div suppressHydrationWarning>
                    <Breadcrumbs items={breadcrumbItems} isLight={isLight} />
                  </div>
                )}

                {blok.heading && (
                  <h1 className={`headingXXL text-left ${headingTextClass}`}>{blok.heading}</h1>
                )}

                {blok.subheading && (
                  <p className={`paragraphMD text-left ${paragraphTextClass}`}>{blok.subheading}</p>
                )}

                {(blok.heroAuthor || blok.heroPublish) && (
                  <div className="flex flex-col justify-start gap-[12px] md:flex-row md:items-center md:justify-normal">
                    {blok.heroAuthor && (
                      <div className="flex flex-wrap items-center gap-2">
                        {authors?.map((a) => (
                          <AuthorInfo key={a.uuid} author={a} roleLabel="Written By" />
                        ))}
                        {editors?.map((e) => (
                          <AuthorInfo key={e.uuid} author={e} roleLabel="Edited By" />
                        ))}
                        {reviewers?.map((r) => (
                          <AuthorInfo key={r.uuid} author={r} roleLabel="Reviewed By" />
                        ))}
                        {/* Fallback to legacy single author if needed */}
                        {!authors?.length && !editors?.length && !reviewers?.length && author && (
                          <AuthorInfo author={author} />
                        )}
                      </div>
                    )}
                    {blok.heroPublish && (
                      <DateInfo
                        lastEditorialUpdate={lastEditorialUpdate}
                        first_published_at={first_published_at}
                        disableLastUpdated={disableLastUpdated}
                      />
                    )}
                  </div>
                )}

                {blok.ctaType && blok.ctaType !== "none" && (
                  <div className="heroSectionHeadlineCTAWrapper flex flex-col gap-8">
                    <div className="heroSectionCTA text-center">
                      {(() => {
                        switch (blok.ctaType) {
                          case "link":
                            if (!button) return null;
                            return (
                              <Button
                                text={button.ButtonText || ""}
                                href={getStoryblokHref(button.ButtonUrl)}
                                width={button.buttonWidth}
                                variant={button.variant}
                              />
                            );
                          case "zipform":
                            return (
                              <ZipForm
                                text={form?.buttonText || ""}
                                label={form?.label || ""}
                                querystring={form?.passQueryString}
                                productType={productType}
                                redirectTo={redirectTo}
                              />
                            );
                          default:
                            return null;
                        }
                      })()}
                    </div>

                    {blok.heroHighlights?.length ? (
                      <ul className="heroHighlights flex gap-2">
                        {blok.heroHighlights.map((highlight) => (
                          <li key={highlight._uid} className="heroHighlightItem">
                            <StoryblokComponent blok={highlight} textClass={paragraphTextClass} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                )}
                {(() => {
                  switch (blok.heroDisclaimer) {
                    case true:
                      if (!button) return null;
                      return (
                        blok.disclaimer && (
                          <div className="heroDisclaimer flex flex-col gap-[8px]">
                            <span
                              className={`${paragraphTextClass} text-xs font-semibold uppercase ${paragraphTextClass}`}
                            >
                              Disclosure:
                            </span>
                            <div
                              className={`${paragraphTextClass} prose-sm text-xs ${disclaimerTextClass}`}
                              dangerouslySetInnerHTML={{
                                __html: renderRichText(blok.disclaimer) || "",
                              }}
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
              {blok.image?.filename && (
                <Image
                  src={proxyImage(blok.image.filename)}
                  alt={blok.image.alt || ""}
                  fill
                  priority
                  sizes="50vw"
                  className="object-cover"
                />
              )}
            </div>
            {blok.image?.filename && (
              <div className="featuredImage relative aspect-video lg:hidden">
                <Image
                  src={proxyImage(blok.image.filename)}
                  alt={blok.image.alt || ""}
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
    case "hero-4":
      return (
        <div
          className={`defaultHero relative w-full overflow-hidden ${heroBgClass}`}
          {...storyblokEditable(blok)}
        >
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
                {blok.heading && (
                  <h1 className={`headingXXL text-left ${headingTextClass}`}>{blok.heading}</h1>
                )}
                {blok.subheading && (
                  <p className={`paragraphMD text-left ${paragraphTextClass}`}>{blok.subheading}</p>
                )}
                {blok.ctaType && blok.ctaType !== "none" && (
                  <div className="heroSectionHeadlineCTAWrapper flex flex-col gap-8">
                    <div className="heroSectionCTA text-center">
                      {(() => {
                        switch (blok.ctaType) {
                          case "link":
                            if (!button) return null;
                            return (
                              <Button
                                text={button.ButtonText || ""}
                                href={getStoryblokHref(button.ButtonUrl)}
                                width={button.buttonWidth}
                                variant={button.variant}
                              />
                            );
                          case "zipform":
                            return (
                              <ZipForm
                                text={form?.buttonText || ""}
                                label={form?.label || ""}
                                querystring={form?.passQueryString}
                                productType={productType}
                                redirectTo={redirectTo}
                              />
                            );
                          default:
                            return null;
                        }
                      })()}
                    </div>

                    {blok.heroHighlights?.length ? (
                      <ul className="heroHighlights flex gap-2">
                        {blok.heroHighlights.map((highlight) => (
                          <li key={highlight._uid} className="heroHighlightItem">
                            <StoryblokComponent blok={highlight} textClass={paragraphTextClass} />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                )}
                {(blok.heroAuthor || blok.heroPublish) && (
                  <div className="flex flex-col items-center gap-[8px] md:flex-row">
                    {blok.heroAuthor && author && <AuthorInfo author={author} />}
                    {blok.heroPublish && (
                      <DateInfo
                        lastEditorialUpdate={lastEditorialUpdate}
                        first_published_at={first_published_at}
                        disableLastUpdated={disableLastUpdated}
                      />
                    )}
                  </div>
                )}
              </div>
              <div className="flex w-full flex-col gap-8">
                {blok.image?.filename && (
                  <div className="featuredImage relative aspect-video">
                    <Image
                      src={proxyImage(blok.image.filename)}
                      alt={blok.image.alt || ""}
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
                  switch (blok.heroDisclaimer) {
                    case true:
                      if (!button) return null;
                      return (
                        blok.disclaimer && (
                          <div className="heroDisclaimer flex flex-col gap-[8px]">
                            <span
                              className={`${paragraphTextClass} text-xs font-semibold uppercase ${paragraphTextClass}`}
                            >
                              Disclosure:
                            </span>
                            <div
                              className={`${paragraphTextClass} prose-sm text-xs ${disclaimerTextClass}`}
                              dangerouslySetInnerHTML={{
                                __html: renderRichText(blok.disclaimer) || "",
                              }}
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
