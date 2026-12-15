import type { ReactNode } from 'react';

/** A content section (anchor + rich text). Neutral props, shared by Storyblok and the CMS. */
export default function ContentSectionView({
  anchor,
  background,
  headline,
  content,
  editable = {},
}: {
  anchor?: string | null;
  background?: string | null;
  headline?: string | null;
  /** Rendered rich text; undefined when the section has none. */
  content?: ReactNode;
  editable?: Record<string, string>;
}) {
  return (
    <section
      {...editable}
      id={anchor?.trim().replace(/^#+/, '').trim() || undefined}
      suppressHydrationWarning
      className={`ContentSection ContentSection--${background ?? 'default pb-[32px]'}`}
    >
      {headline && <h2 className="headingMD">{headline}</h2>}

      {content !== undefined && <div className="contentMain">{content}</div>}
    </section>
  );
}
