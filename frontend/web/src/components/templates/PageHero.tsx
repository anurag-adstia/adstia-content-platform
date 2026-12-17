import type { BlockContext } from '@/components/blocks/types';
import HeroSectionView, { type HeroSectionViewProps } from '@/components/bloks/HeroSectionView';
import { RichText } from '@/components/rich-text/RichText';
import { linkHref } from '@/lib/content/links';
import { asMedia } from '@/lib/content/media';
import { hasRichText } from '@/lib/content/richText';
import type { Page } from '@adstia/types';

import { StudioRegion } from '@/components/studio/StudioRegion';

/** Hero fields: a page's hero group, or a Hero block (the same fields). */
export type HeroGroup = NonNullable<Page['heroSection']>;

export type HeroProps = { hero: HeroGroup; context: BlockContext } & Pick<
  HeroSectionViewProps,
  'breadcrumbs' | 'bylines' | 'author' | 'dates' | 'productType'
>;

/** The page's hero group, selectable in the studio as the "Hero" area. */
export function PageHero(props: HeroProps) {
  return (
    <StudioRegion path="heroSection" label="Hero">
      <HeroContent {...props} />
    </StudioRegion>
  );
}

/**
 * Hero fields mapped onto HeroSectionView: the page's hero group, or a Hero block (the block is
 * selectable as a block). The page supplies what is not in the fields: breadcrumbs, bylines,
 * dates and product type. `context` is passed to blocks in the disclaimer.
 */
export function HeroContent({ hero, context, ...page }: HeroProps) {
  const button = hero.button?.[0];
  const image = asMedia(hero.image);

  return (
    <HeroSectionView
      hero={{
        heroType: hero.heroType,
        heroStyle: hero.heroStyle,
        ctaType: hero.ctaType,
        heading: hero.heading,
        subheading: hero.subheading,
        image: image?.url ? { url: image.url, alt: image.alt } : null,
        heroHighlights: hero.heroHighlights?.map((highlight, index) => {
          const icon = asMedia(highlight.icon);
          return {
            key: highlight.id ?? String(index),
            text: highlight.text,
            iconUrl: icon?.url,
            iconAlt: icon?.alt,
          };
        }),
        heroAuthor: hero.heroAuthor,
        heroPublish: hero.heroPublish,
        heroDisclaimer: hero.heroDisclaimer,
        disclaimer: hasRichText(hero.disclaimer)
          ? { content: <RichText value={hero.disclaimer} context={context} /> }
          : null,
      }}
      button={
        button
          ? {
              text: button.ButtonText,
              href: linkHref(button.ButtonUrl),
              width: button.buttonWidth ?? undefined,
              variant: button.variant ?? undefined,
            }
          : null
      }
      form={hero.form?.[0]}
      {...page}
    />
  );
}
