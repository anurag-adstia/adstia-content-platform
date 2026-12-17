import type { ReactNode } from 'react';

/** Quick facts box. Neutral props, shared by Storyblok and the CMS. */
export default function QuickFactsView({
  anchor,
  ariaLabel,
  title,
  items,
  editable = {},
}: {
  anchor?: string | null;
  ariaLabel?: string | null;
  title?: string | null;
  /** Rendered rich text; undefined when there is none. */
  items?: ReactNode;
  editable?: Record<string, string>;
}) {
  return (
    <div
      {...editable}
      id={anchor || undefined}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
      className={`quickFacts bg-primary-50 border-primary-200 flex flex-col gap-4 rounded-2xl border p-[24px]`}
    >
      {title && <h4 className="text-primary-400 mb-0 uppercase">{title}</h4>}
      {items !== undefined && items}
    </div>
  );
}
