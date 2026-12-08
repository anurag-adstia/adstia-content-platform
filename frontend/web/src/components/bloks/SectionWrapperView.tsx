import type { ReactNode } from 'react';

import { fluidImage } from '@/utils/responsiveImage';

export type SectionItem = {
  key: string;
  headline?: string | null;
  headlineSize?: string | null;
  textAlign?: string | null;
  /** Rendered subheadline, if any (it also adds space above the paragraph). */
  subheadline?: ReactNode;
  /** Rendered paragraph. */
  paragraph?: ReactNode;
  imageUrl?: string | null;
  /** Storyblok visual-editor attributes (empty outside the Storyblok editor). */
  editable?: Record<string, string>;
};

export type SectionWrapperViewProps = {
  type?: string | null;
  layout?: string | null;
  bgColor?: string | null;
  /** Defaults for items that set no alignment or headline size of their own. */
  textAlign?: string | null;
  headlineSize?: string | null;
  items: SectionItem[];
  editable?: Record<string, string>;
};

function SectionItemView({
  item,
  isRow,
  parentTextAlign,
  parentHeadlineSize,
}: {
  item: SectionItem;
  isRow: boolean;
  parentTextAlign?: string | null;
  parentHeadlineSize?: string | null;
}) {
  // Item-level styling first, then the wrapper's.
  const textAlign = item.textAlign || parentTextAlign;
  const headlineClass = item.headlineSize || parentHeadlineSize || 'headingSM';
  const alignClass =
    textAlign === 'center'
      ? 'text-center items-center'
      : textAlign === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';

  return (
    <div
      {...(item.editable ?? {})}
      className={`sectionItem flex px-[16px] md:px-[24px] ${isRow ? 'gap-4' : 'flex-col gap-2'} ${alignClass}`}
    >
      <div className={`content flex flex-col ${alignClass}`}>
        {item.headline && <h4 className={`${headlineClass} mb-4`}>{item.headline}</h4>}
        {item.subheadline}

        {item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- CMS images come through the image proxy
          <img
            {...fluidImage(item.imageUrl, '(min-width: 1024px) 800px, 100vw')}
            alt={item.headline || ''}
            className="mb-4 h-auto w-full rounded-lg"
          />
        )}

        <div className={`leading-relaxed ${item.subheadline ? 'mt-[32px]' : ''}`}>
          {item.paragraph}
        </div>
      </div>
    </div>
  );
}

/**
 * A row of about-page sections (headline, text, image) in one, two or three columns. Neutral
 * props: the Storyblok component (SectionWrapper) and the native About template both map their
 * data onto these, so the markup exists once.
 */
export default function SectionWrapperView({
  type,
  layout,
  bgColor,
  textAlign,
  headlineSize,
  items,
  editable = {},
}: SectionWrapperViewProps) {
  const isRow = (type ?? 'row') === 'row';
  return (
    <section
      {...editable}
      className={`${bgColor === 'dark' ? 'bg-neutrals-900 text-white' : bgColor === 'medium' ? 'bg-neutrals-200' : ''}`}
    >
      <div className="container mx-auto max-w-7xl py-[64px]">
        <div
          className={`sectionWrapper grid gap-6 ${
            layout === '2'
              ? 'items-center md:grid-cols-2'
              : layout === '3'
                ? 'items-center md:grid-cols-3'
                : 'grid-cols-1'
          }`}
        >
          {items.map((item) => (
            <SectionItemView
              key={item.key}
              item={item}
              isRow={isRow}
              parentTextAlign={textAlign}
              parentHeadlineSize={headlineSize}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
