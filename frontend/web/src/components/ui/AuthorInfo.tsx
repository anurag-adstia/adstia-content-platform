import Link from 'next/link';

import { fixedImage } from '@/utils/responsiveImage';

import type { Byline } from './byline';

interface AuthorInfoProps {
  person: Byline;
  roleLabel?: string;
  paragraphTextClass?: string;
  className?: string;
}

export default function AuthorInfo({
  person,
  roleLabel = 'Written By',
  paragraphTextClass = 'text-neutrals-500',
  className = '',
}: AuthorInfoProps) {
  return (
    <Link
      rel="author"
      itemProp="author"
      href={person.href}
      className={`bg-neutrals-50 flex items-center gap-[8px] self-start rounded-2xl px-[16px] py-[8px] transition-opacity hover:opacity-80 md:self-auto ${className}`}
    >
      <div className="bg-neutrals-200 h-[24px] w-[24px] shrink-0 overflow-hidden rounded-full">
        {person.imageUrl && (
          <img
            {...fixedImage(person.imageUrl, 24, { lazy: false })}
            alt={person.imageAlt || person.name}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="flex flex-row items-center gap-[8px]">
        <span className={`text-neutrals-500 text-sm whitespace-nowrap`}>{roleLabel}</span>
        <span
          className={`text-neutrals-400 text-sm font-bold whitespace-nowrap capitalize ${paragraphTextClass}`}
        >
          {person.name}
        </span>
      </div>
    </Link>
  );
}
