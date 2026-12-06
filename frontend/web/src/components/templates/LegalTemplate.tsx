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
  const effective = formatDate(doc.effectiveDate);
  // The page shows the last save time, as the live site did; lastUpdated feeds structured data.
  const updated = formatDate(doc.updatedAt);

  return (
    <article className="legalPage" itemScope itemType="https://schema.org/WebPage">
      <header className="legalPage__header">
        <div className="legalPage__headerInner">
          <h1 className="legalPage__title">{doc.title || 'Legal'}</h1>

          {doc.subtitle && <p className="legalPage__subtitle">{doc.subtitle}</p>}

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
          <RichText value={doc.content} />
        </div>
      </div>
    </article>
  );
}
