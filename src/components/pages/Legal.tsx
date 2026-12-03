import { LegalPageBlok } from "./Legal.types";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

export default async function LegalPage({ blok }: { blok: LegalPageBlok }) {
    // Format dates
    const effectiveDate = blok.effectiveDate;
    const lastUpdated = blok.updated_at;

    const formattedEffectiveDate = effectiveDate
        ? new Date(effectiveDate).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
        })
        : null;

    const formattedLastUpdated = lastUpdated
        ? new Date(lastUpdated).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
        })
        : null;

    return (
        <article className="legalPage" itemScope itemType="https://schema.org/WebPage">
            {/* Dark Hero Header */}
            <header className="legalPage__header">
                <div className="legalPage__headerInner">
                    <h1 className="legalPage__title">{blok.title || "Legal"}</h1>

                    {blok.subtitle && (
                        <p className="legalPage__subtitle">{blok.subtitle}</p>
                    )}

                    {/* Date meta */}
                    {(formattedEffectiveDate || formattedLastUpdated) && (
                        <div className="legalPage__dateMeta">
                            {formattedEffectiveDate && (
                                <span>Effective: {formattedEffectiveDate}</span>
                            )}
                            {formattedEffectiveDate && formattedLastUpdated && (
                                <span className="legalPage__dateMetaSep">•</span>
                            )}
                            {formattedLastUpdated && (
                                <span>Last updated: {formattedLastUpdated}</span>
                            )}
                        </div>
                    )}
                </div>
            </header>

            {/* Content */}
            <div className="legalPage__content">
                <div className="legalPage__contentInner">
                    <RichTextRenderer content={blok.content} />
                </div>
            </div>
        </article>
    );
}
