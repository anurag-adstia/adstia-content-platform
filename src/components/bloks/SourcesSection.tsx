"use client";
import Link from "next/link";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { AuthorStory } from "../pages/Author.types";
import { TruncatedRichText } from "@/components/ui/TruncatedRichText";
import { proxyImage } from "@/utils/proxyImage";

interface SourcesSectionBlok extends SbBlokData {
  _uid: string;
  component: "sourcesSection";
  title?: string;
  content?: any;
  background?: string;
  anchor?: string;
}

export default function SourcesSection({
  blok,
  author,
}: {
  blok: SourcesSectionBlok;
  author?: AuthorStory;
}) {
  const editable = storyblokEditable(blok);
  return (
    <section
      {...editable}
      id={blok.anchor?.trim() || undefined}
      className={`sourcesSection bg-neutrals-50 rounded-3xl p-[24px]`}
    >
      <div className="sourcesWrapper border-neutrals-200 flex flex-col gap-4 border-b">
        {blok.title && <h2 className="headingXS">{blok.title}</h2>}

        {blok.content && (
          <div className="sourcesContent">
            <RichTextRenderer content={blok.content} />
          </div>
        )}
      </div>

      {author && (
        <div className="authorWrapper py-4">
          <div className="flex gap-[8px] p-[8px]">
            <div className="bg-neutrals-200 h-[48px] w-[48px] overflow-hidden rounded-full">
              {author.content.profileImage?.filename && (
                <img
                  src={proxyImage(author.content.profileImage.filename)}
                  alt={author.content.profileImage.alt || author.name}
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
            {author.content.fullBio && (
              <div className="authorContent">
                <TruncatedRichText content={author.content.fullBio} maxChars={205} />
              </div>
            )}
            {author.full_slug && (
              <Link
                href={author.full_slug}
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
