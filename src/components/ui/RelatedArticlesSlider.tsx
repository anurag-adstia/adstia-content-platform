"use client";

import Link from "next/link";
import Image from "next/image";
import { Article } from "@/types/relatedArticles";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { proxyImage } from "@/utils/proxyImage";

const DateFormat = ({ date }: { date?: string }) => {
  if (!date) return null;
  const d = new Date(date);
  return (
    <span className="text-neutrals-500 text-sm font-normal">
      {d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })}
    </span>
  );
};

export default function RelatedArticlesSlider({ related }: { related: Article[] }) {
  return (
    <div className="related-articles-slider">
      <Swiper
        modules={[Navigation, Pagination]}
        spaceBetween={24}
        slidesPerView={1}
        navigation
        pagination={{ clickable: true }}
        breakpoints={{
          640: {
            slidesPerView: 2,
          },
          1024: {
            slidesPerView: 3,
          },
        }}
        className="pb-12"
      >
        {related.map((article) => (
          <SwiperSlide key={article.uuid}>
            <Link
              href={`/${article.fullSlug}`}
              className="group border-neutrals-100 flex h-full flex-col gap-4 overflow-hidden rounded-2xl border bg-white p-4 transition-all duration-300 hover:shadow-xl"
            >
              <div className="relative aspect-16/10 overflow-hidden rounded-xl">
                {article.featuredImage?.filename ? (
                  <Image
                    src={proxyImage(article.featuredImage.filename)}
                    alt={article.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="bg-neutrals-50 flex h-full w-full items-center justify-center">
                    <div className="text-neutrals-200 h-12 w-12" />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col">
                <h3 className="headingXS text-neutrals-900 group-hover:text-primary-600 mb-2 leading-tight font-bold transition-colors">
                  {article.title}
                </h3>
                <div className="mt-auto pt-2">
                  <DateFormat date={article.lastUpdated} />
                </div>
              </div>
            </Link>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
