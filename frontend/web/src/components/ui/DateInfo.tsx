import { formatDateTimeEST } from '@/lib/schema.utils';

interface DateInfoProps {
  lastEditorialUpdate?: string;
  first_published_at?: string;
  disableLastUpdated?: boolean;
  paragraphTextClass?: string;
  className?: string;
}

export default function DateInfo({
  lastEditorialUpdate,
  first_published_at,
  disableLastUpdated,
  paragraphTextClass = 'text-neutrals-500',
  className = '',
}: DateInfoProps) {
  if (disableLastUpdated) {
    const formattedCreated = formatDateTimeEST(first_published_at);
    if (!formattedCreated) return null;
    const isoDate = first_published_at ? new Date(first_published_at).toISOString() : '';
    return (
      <div
        className={`bg-neutrals-50 flex flex-col items-center justify-center gap-0 self-start rounded-2xl px-[16px] py-[8px] md:self-auto ${className}`}
      >
        <span className={`text-sm font-medium ${paragraphTextClass}`}>
          Created at{' '}
          <time dateTime={isoDate} itemProp="datePublished" data-date-type="published">
            {formattedCreated}
          </time>
        </span>
      </div>
    );
  }

  const formattedUpdated = formatDateTimeEST(lastEditorialUpdate);
  if (!formattedUpdated) return null;
  const isoDate = lastEditorialUpdate ? new Date(lastEditorialUpdate).toISOString() : '';
  return (
    <div
      className={`bg-neutrals-50 flex flex-col items-center justify-center gap-0 self-start rounded-2xl px-[16px] py-[8px] md:self-auto ${className}`}
    >
      <span className={`text-sm font-medium ${paragraphTextClass}`}>
        Updated at{' '}
        <time dateTime={isoDate} itemProp="dateModified" data-date-type="last-updated">
          {formattedUpdated}
        </time>
      </span>
    </div>
  );
}
