import type { ReactNode } from 'react';

import type { sectionBgColor, sectionPadding } from '@/types/select';

import AuthorInfo from './AuthorInfo';
import type { Bylines } from './byline';
import DateInfo from './DateInfo';
import TableOfContentsView, { type TocItem } from './TableOfContentsView';

export type ArticleDates = {
  lastEditorialUpdate?: string;
  first_published_at?: string;
  disableLastUpdated?: boolean;
};

interface ArticleLayoutViewProps {
  tocItems: TocItem[];
  /** Bylines and date shown above the sections (the page's "show below hero" setting). */
  postHeader?: { bylines: Bylines; dates: ArticleDates } | null;
  bgColor?: sectionBgColor | null;
  padding?: sectionPadding | 'regular' | null;
  paragraphTextClass?: string;
  /** The rendered content sections. */
  children: ReactNode;
  /** The related articles section. */
  related: ReactNode;
}

const bgClasses: Record<sectionBgColor, string> = {
  dark: 'bg-primary-600 text-white', // Adding text-white for visibility on dark bg
  medium: 'bg-neutrals-100',
  light: 'bg-neutrals-50',
};

const paddingVariants: Record<string, string> = {
  none: 'py-0',
  small: 'py-[24px]',
  medium: 'py-[48px]',
  large: 'md:py-[64px] py-[48px]',
};

/** Article body: table of contents, optional bylines, content sections, related articles. */
export default function ArticleLayoutView({
  tocItems,
  postHeader,
  bgColor,
  padding,
  paragraphTextClass = 'text-neutrals-500',
  children,
  related,
}: ArticleLayoutViewProps) {
  const bgColorClass = bgColor ? bgClasses[bgColor] : '';
  // An unknown padding (e.g. "regular") gave `undefined` in the original markup.
  const paddingClass = padding ? paddingVariants[padding] : 'py-[64px]';

  return (
    <div className={`insuranceContentWrapper ${bgColorClass} ${paddingClass} pb-[64px]`}>
      <div className="container mx-auto max-w-7xl">
        <div className="flex flex-col lg:flex-row">
          <div className="tocWrapper w-full px-4 md:px-6 lg:basis-[350px]">
            <TableOfContentsView items={tocItems} className="lg:sticky lg:top-25" />
          </div>
          <div className="articleContentWrapper flex w-full flex-col px-4 md:px-6 lg:max-w-[800px]">
            {postHeader && (
              <div className="postHeader mb-8 flex flex-col items-center justify-between gap-8 md:flex-row md:gap-0">
                <div className="authorsList flex flex-wrap items-center gap-2">
                  {postHeader.bylines.authors.map((a) => (
                    <AuthorInfo
                      key={a.key}
                      person={a}
                      roleLabel="Written By"
                      paragraphTextClass={paragraphTextClass}
                    />
                  ))}
                  {postHeader.bylines.editors.map((e) => (
                    <AuthorInfo
                      key={e.key}
                      person={e}
                      roleLabel="Edited By"
                      paragraphTextClass={paragraphTextClass}
                    />
                  ))}
                  {postHeader.bylines.reviewers.map((r) => (
                    <AuthorInfo
                      key={r.key}
                      person={r}
                      roleLabel="Reviewed By"
                      paragraphTextClass={paragraphTextClass}
                    />
                  ))}
                </div>
                <DateInfo
                  {...postHeader.dates}
                  paragraphTextClass={paragraphTextClass}
                  className="border-neutral-300 pl-4"
                />
              </div>
            )}

            {/* Render Content Sections */}
            {children}
            <div className="basis-full">{related}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
