import { RichText } from '@/components/rich-text/RichText';
import type { Page } from '@adstia/types';

const formatDate = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

/** Legal pages (terms, privacy, editorial policy...). "Last updated" falls back to the last save. */
export function LegalTemplate({ doc }: { doc: Page }) {
  return (
    <article className="legalPage" itemScope itemType="https://schema.org/WebPage">
      <LegalTextPart
        title={doc.title}
        subtitle={doc.subtitle}
        effectiveDate={doc.effectiveDate}
        updatedAt={doc.updatedAt}
        content={doc.content}
      />
    </article>
  );
}

/**
 * A legal text: header with title, subtitle and dates, then the text. Rendered by the legal
 * template and by the Legal text block (dynamic-pages.md §3).
 */
export function LegalTextPart({
  title,
  subtitle,
  effectiveDate,
  updatedAt,
  content,
}: {
  title?: string | null;
  subtitle?: string | null;
  effectiveDate?: string | null;
  /** The page's last save: shown as "Last updated", as the live site did. */
  updatedAt?: string | null;
  content: unknown;
}) {
  const effective = formatDate(effectiveDate);
  // The page shows the last save time, as the live site did; lastUpdated feeds structured data.
  const updated = formatDate(updatedAt);

  return (
    <>
      <header className="legalPage__header">
        <div className="legalPage__headerInner">
          <h1 className="legalPage__title">{title || 'Legal'}</h1>

          {subtitle && <p className="legalPage__subtitle">{subtitle}</p>}

          {(effective || updated) && (
            <div className="legalPage__dateMeta">
              {effective && <span>Effective: {effective}</span>}
              {effective && updated && <span className="legalPage__dateMetaSep">•</span>}
              {updated && <span>Last updated: {updated}</span>}
            </div>
          )}
        </div>
      </header>

      <div className="legalPage__content">
        <div className="legalPage__contentInner">
          <RichText value={content} />
        </div>
      </div>
    </>
  );
}
