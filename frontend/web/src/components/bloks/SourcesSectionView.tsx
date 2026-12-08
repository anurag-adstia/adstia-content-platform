import type { ReactNode } from 'react';
import Link from 'next/link';

import { fixedImage } from '@/utils/responsiveImage';

/** Author box of a sources section (never shown at the moment: no caller passes an author). */
export type SourcesAuthor = {
  name: string;
  href?: string | null;
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Bio excerpt (plain text, already truncated). */
  bio?: ReactNode;
};

/** The sources section at the end of an article. Neutral props, shared by Storyblok and the CMS. */
export default function SourcesSectionView({
  anchor,
  title,
  content,
  author,
  editable = {},
}: {
  anchor?: string | null;
  title?: string | null;
  /** Rendered rich text; undefined when there is none. */
  content?: ReactNode;
  author?: SourcesAuthor;
  editable?: Record<string, string>;
}) {
  return (
    <section
      {...editable}
      id={anchor?.trim() || undefined}
      className={`sourcesSection bg-neutrals-50 rounded-3xl p-[24px]`}
    >
      <div className="sourcesWrapper border-neutrals-200 flex flex-col gap-4 border-b">
        {title && <h2 className="headingXS">{title}</h2>}

        {content !== undefined && <div className="sourcesContent">{content}</div>}
      </div>

      {author && (
        <div className="authorWrapper py-4">
          <div className="flex gap-[8px] p-[8px]">
            <div className="bg-neutrals-200 h-[48px] w-[48px] overflow-hidden rounded-full">
              {author.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- same plain <img> as before
                <img
                  {...fixedImage(author.imageUrl, 48)}
                  alt={author.imageAlt || author.name}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="flex flex-row items-center gap-[4px]">
              <span className="paragraphMD text-neutrals-500">Written By</span>
              <span className="paragraphMD-bold text-neutrals-900 font-bold capitalize">
                {author.name}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-[8px] p-[8px]">
            {author.bio && <div className="authorContent">{author.bio}</div>}
            {author.href && (
              <Link
                href={author.href}
                className="paragraphSM/select-bold text-primary-400 underline"
              >
                Read More
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
