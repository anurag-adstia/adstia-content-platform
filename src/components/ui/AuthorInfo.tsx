import Link from "next/link";
import { AuthorStory } from "../pages/Author.types";
import { proxyImage } from "@/utils/proxyImage";

interface AuthorInfoProps {
  author: AuthorStory;
  paragraphTextClass?: string;
  disclaimerTextClass?: string;
  className?: string;
}

export default function AuthorInfo({
  author,
  roleLabel = "Written By",
  paragraphTextClass = "text-neutrals-500",
  className = "",
}: AuthorInfoProps & { roleLabel?: string }) {
  return (
    <Link rel="author" itemProp="author"
      href={`/${author.full_slug}`}
      className={`bg-neutrals-50 flex items-center gap-[8px] self-start rounded-2xl px-[16px] py-[8px] md:self-auto hover:opacity-80 transition-opacity ${className}`}
    >
      <div className="bg-neutrals-200 h-[24px] w-[24px] shrink-0 overflow-hidden rounded-full">
        {author.content.profileImage?.filename && (
          <img
            src={proxyImage(author.content.profileImage.filename)}
            alt={author.content.profileImage.alt || author.name}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="flex flex-row items-center gap-[8px]">
        <span className={`text-neutrals-500 text-sm whitespace-nowrap`}>{roleLabel}</span>
        <span className={`text-neutrals-400 text-sm font-bold capitalize whitespace-nowrap ${paragraphTextClass}`}>
          {author.name}
        </span>
      </div>
    </Link>
  );
}
