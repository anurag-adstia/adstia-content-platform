import Link from 'next/link';
import Image from 'next/image';
import type { Article } from '@/types/relatedArticles';
import { ArrowTopRight } from '@/icons';
import { proxyImage } from '@/utils/proxyImage';

import { RelatedArticlesSlider } from './RelatedArticlesSliderLazy';

const DateFormat = ({ date }: { date?: string }) => {
  if (!date) return null;
  const d = new Date(date);
  return (
    <span className="text-neutrals-500 text-sm font-normal">
      {d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })}
    </span>
  );
};

/**
 * The related articles chosen on the server (relatedArticlesProps): a list, or the slider.
 * A server component: the list is plain HTML, and only the slider loads code in the browser.
 */
export function RelatedArticles({
  related,
  layout,
}: {
  related: Article[];
  layout: 'list' | 'grid';
}) {
  if (!related.length) return null;

  return (
    <section className="related-articles-section flex flex-col gap-[32px]">
      <h2 className="headingMD text-neutrals-500 font-bold md:text-3xl">Related articles</h2>

      {layout === 'grid' ? (
        <RelatedArticlesSlider related={related} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {related.map((article) => (
            <Link
              key={article.uuid}
              href={article.path}
              className="group border-neutrals-100 hover:border-primary-100 relative flex cursor-pointer items-center gap-[8px] rounded-xl border bg-white p-4 transition-all duration-300 hover:shadow-lg"
            >
              <div className="border-neutrals-50 relative h-[58px] w-[83px] shrink-0 overflow-hidden rounded-lg border">
                {article.featuredImage?.filename ? (
                  <Image
                    src={proxyImage(article.featuredImage.filename)}
                    alt={article.title}
                    fill
                    sizes="83px"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <div className="bg-neutrals-50 h-full w-full" />
                )}
              </div>
              <div className="grow pr-8">
                <h5 className="paragraphMD-bold">{article.title}</h5>
                <div className="paragraphXS">
                  <DateFormat date={article.lastUpdated} />
                </div>
              </div>
              <div className="absolute top-4 right-4">
                <ArrowTopRight
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-neutrals-400 group-hover:text-primary-600 transition-colors"
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
