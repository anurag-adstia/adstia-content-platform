import type { CSSProperties, ReactNode } from 'react';

import type { sectionBgColor } from '@/types/select';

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

/** A page section (title, intro text, inner blocks). Neutral props, shared by Storyblok and the CMS. */
export default function PageSectionView({
  anchor,
  bgColor,
  padding,
  title,
  paragraph,
  children,
  inner,
  editable = {},
}: {
  anchor?: string | null;
  bgColor?: sectionBgColor | null;
  padding?: string | null;
  title?: string | null;
  /** Rendered intro rich text; undefined when there is none. */
  paragraph?: ReactNode;
  /** Rendered inner blocks; undefined when the section has none. */
  children?: ReactNode;
  /** The row around the inner blocks when its Layout is set (studio-admin.md §28). */
  inner?: { className: string; style: CSSProperties };
  editable?: Record<string, string>;
}) {
  const bgColorClass = bgColor ? bgClasses[bgColor] : '';
  // An unknown padding (e.g. "regular") gave `undefined` in the original markup.
  const paddingClass = padding ? paddingVariants[padding] : 'py-[48px]';

  return (
    <section
      {...editable}
      id={anchor?.trim() || undefined}
      className={`PageSection ${bgColorClass} ${paddingClass}`}
    >
      <div className="container mx-auto max-w-7xl px-4 md:px-6">
        {(title || paragraph !== undefined) && (
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-[32px]">
            {title && <h2 className="headingXL text-neutrals-500 font-bold">{title}</h2>}

            {paragraph !== undefined && (
              <div className="w-full">
                <div className="paragraph rich-text-container pageSection text-center">
                  {paragraph}
                </div>
              </div>
            )}
          </div>
        )}
        {children !== undefined && (
          <div
            className={inner?.className ?? 'flex flex-col flex-wrap overflow-hidden'}
            style={inner?.style}
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
}
