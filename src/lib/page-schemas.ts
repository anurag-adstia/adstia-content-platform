import { BreadcrumbItem, generateBreadcrumbSchema, extractTextFromRichText, findFaqInBloks, generateFaqSchema } from "./schema.utils";
import { AuthorStory } from "@/components/pages/Author.types";
import { proxyImage } from "@/utils/proxyImage";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

async function fetchCarrierDataFromAPI(carrierSlug: string, vertical?: string) {
    try {
        const reviewParams = new URLSearchParams({
            page_url: carrierSlug,
            vertical: vertical || "",
        });
        const statsParams = new URLSearchParams({ page_slug: carrierSlug });

        const [reviewsRes, statsRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/reviews?${reviewParams.toString()}`, {
                next: { revalidate: 3600 },
            }),
            fetch(`${API_BASE_URL}/api/carriers/stats?${statsParams.toString()}`, {
                next: { revalidate: 3600 },
            }),
        ]);

        let stats = null;
        let reviews: any[] = [];

        if (reviewsRes.ok) {
            const data = await reviewsRes.json();
            reviews = data.reviews || [];
        }
        if (statsRes.ok) {
            const data = await statsRes.json();
            stats = data.stats || null;
        }

        return { stats, reviews };
    } catch (error) {
        console.error(`[page-schemas] Failed to fetch data for ${carrierSlug}:`, error);
        return { stats: null, reviews: [] };
    }
}

export async function generatePageSchemas(story: any) {
    if (!story || !story.content) return [];

    const content = story.content;
    const schemas: any[] = [];
    const fullUrl = `https://affordableplans.net/${story.full_slug === 'home' ? '' : story.full_slug}`;

    // Helper to map an AuthorStory to a Schema.org Person object
    const mapPersonToSchema = (person: any, defaultJobTitle: string) => {
        const pContent = person.content || person; // Handle both Story object and content object
        return {
            "@type": "Person",
            name: person.name || pContent.name,
            url: `https://affordableplans.net/${person.full_slug || ""}`,
            image: proxyImage(pContent.profileImage?.filename),
            jobTitle: defaultJobTitle,
            description: extractTextFromRichText(pContent.shortBio),
            worksFor: {
                "@id": "https://affordableplans.net/#organization",
            },
        };
    };

    // 1. Article Schema (Insurance & Standard Pages)
    if (content.component === "insurancePage" || content.component === "page") {
        const rawAuthors = Array.isArray(content.author) ? content.author : [];
        const rawEditors = Array.isArray(content.editor) ? content.editor : [];
        const rawReviewers = Array.isArray(content.reviewer) ? content.reviewer : [];

        const resolvedAuthors = rawAuthors.filter((a: any): a is AuthorStory => !!a && typeof a === "object" && 'name' in a);
        const resolvedEditors = rawEditors.filter((e: any): e is AuthorStory => !!e && typeof e === "object" && 'name' in e);
        const resolvedReviewers = rawReviewers.filter((r: any): r is AuthorStory => !!r && typeof r === "object" && 'name' in r);

        const articleSchema = {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: content.metaTitle || story.name,
            description: content.metaDescription,
            image: content.seoImage?.filename ? [proxyImage(content.seoImage.filename)] : [],
            datePublished: story.first_published_at,
            dateModified: story.updated_at || story.published_at || story.first_published_at,
            author:
                resolvedAuthors.length > 0
                    ? resolvedAuthors.map((a: AuthorStory) => mapPersonToSchema(a, "Expert Writer"))
                    : {
                        "@id": "https://affordableplans.net/#organization",
                    },
            editor: resolvedEditors.map((e: AuthorStory) => mapPersonToSchema(e, "Editor")),
            publisher: {
                "@id": "https://affordableplans.net/#organization",
            },
            mainEntityOfPage: {
                "@type": "WebPage",
                "@id": fullUrl,
                reviewedBy: resolvedReviewers.map((r: AuthorStory) => mapPersonToSchema(r, "Reviewer")),
            },
        };
        schemas.push(articleSchema);


        // 3. Dataset Schema (Insurance Only)
        if (content.component === "insurancePage") {
            const datasetSchema = {
                "@context": "https://schema.org",
                "@type": "Dataset",
                name: `${content.metaTitle || story.name} Research Data`,
                description: content.metaDescription || `Comparison and research data for ${content.metaTitle || story.name}.`,
                url: fullUrl,
                license: "https://affordableplans.net/terms-condition",
                creator: {
                    "@id": "https://affordableplans.net/#organization",
                    "name": "Affordable Plans"
                },
                isAccessibleForFree: true,
                keywords: [content.vertical || "insurance", "comparison", "rates", "quotes", "research"].filter(Boolean),
            };

            schemas.push(datasetSchema);
        }
    }

    // 2. Author Schema (Person)
    if (content.component === "author") {
        schemas.push({
            "@context": "https://schema.org",
            ...mapPersonToSchema(story, "Expert Writer")
        });
    }

    // 3. About Page Schema
    if (content.component === "aboutPage") {
        schemas.push({
            "@context": "https://schema.org",
            "@type": "AboutPage",
            mainEntity: {
                "@id": "https://affordableplans.net/#organization",
            },
        });
    }

    // 4. Collection Page Schema (Archive & Knowledge Center)
    if (content.component === "archivePage" || content.component === "knowledgePage") {
        const collectionSchema = {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: content.metaTitle || story.name || "Knowledge Center",
            description: content.metaDescription,
            url: fullUrl,
        };
        schemas.push(collectionSchema);
    }

    // 5. Legal Page Schema
    if (content.component === "legalPage") {
        schemas.push({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: content.metaTitle || content.title || story.name,
            description: content.metaDescription,
            url: fullUrl,
            dateModified: content.lastUpdated || story.updated_at,
            publisher: {
                "@id": "https://affordableplans.net/#organization",
            },
        });
    }

    // 5. Breadcrumb Schema (Global)
    const breadcrumbItems: BreadcrumbItem[] =
        content.breadcrumbs?.[0]?.items?.map((item: any) => {
            let label = item.label;
            const urlPath = item.link?.cached_url || "";
            // Programmatic Fix: Correct common label mismatches
            if (urlPath === "car-insurance" && label.includes("Homeowners")) {
                label = "Car Insurance";
            } else if (urlPath === "home-insurance" && label.includes("Car")) {
                label = "Home Insurance";
            }
            return {
                label: label,
                url: `https://affordableplans.net/${urlPath}`,
            };
        }) || [];

    if (breadcrumbItems.length > 0) {
        schemas.push(generateBreadcrumbSchema(breadcrumbItems));
    }

    const allBloks = [
        ...(content.body || []),
        ...(content.sections || []),
        ...(content.pageSection || []),
        ...(content.page_section || []),
        ...(content.contentSections || []),
        ...(content.heroSection || [])
    ];

    // 6. Product Schema (Carrier Blocks: reviews, detailed, short, small, comparison)
    const carrierBloks = findCarrierBloks(allBloks);
    for (const cBlok of carrierBloks) {
        if (cBlok.component === "comparisonCarrierCard") {
            const carrierSlugs = cBlok.comparsionItems?.carriers || [];
            const rVertical = cBlok.vertical || cBlok.comparsionItems?.vertical || content.vertical || content.productType;
            for (const slug of carrierSlugs) {
                const { stats, reviews } = await fetchCarrierDataFromAPI(slug, rVertical);
                if (stats) {
                    schemas.push(createProductSchema(stats, reviews, rVertical));
                }
            }
        } else {
            const { carrier, vertical: rVertical } = cBlok.carrier_config || {};
            if (carrier) {
                const verticalContext = rVertical || content.vertical || content.productType;
                const { stats, reviews } = await fetchCarrierDataFromAPI(carrier, verticalContext);
                if (stats) {
                    schemas.push(createProductSchema(stats, reviews, verticalContext));
                }
            }
        }
    }

    // 7. FAQ Schema (Search globally in bloks)
    const faqItems = findFaqInBloks(allBloks);
    if (faqItems.length > 0) {
        const faqSchema = generateFaqSchema(faqItems);
        if (faqSchema) schemas.push(faqSchema);
    }

    return schemas;
}

function createProductSchema(stats: any, reviews: any[], verticalContext: string) {
    const verticalName =
        verticalContext === "auto"
            ? "Car Insurance"
            : verticalContext === "home"
                ? "Home Insurance"
                : verticalContext === "life"
                    ? "Life Insurance"
                    : verticalContext
                        ? `${verticalContext.charAt(0).toUpperCase() + verticalContext.slice(1)} Insurance`
                        : "Insurance";

    return {
        "@context": "https://schema.org",
        "@type": "Product",
        name: verticalName,
        brand: stats.name,
        image: proxyImage(stats.logo_url || `https://insurifycdn.com/images/carrier/high-definition/${stats.name.toLowerCase().replace(/\s+/g, "-")}.svg`),
        aggregateRating: {
            "@type": "AggregateRating",
            "@id": stats.name,
            ratingValue: Number(stats.avg_experience_rating),
            bestRating: 5,
            ratingCount: stats.total_reviews,
            reviewCount: stats.total_reviews,
        },
        review: (reviews || []).slice(0, 5).map((review: any) => ({
            "@type": "Review",
            reviewRating: {
                "@type": "Rating",
                ratingValue: review.score_overall,
            },
            name: review.title,
            reviewBody: review.body,
            author: {
                "@type": "Person",
                name: review.author_name,
            },
            dateCreated: review.submitted_at,
        })),
        offers: {
            "@type": "Offer",
            price: Math.round(Number(stats.avg_liability_price || 150)),
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
        },
    };
}

function findCarrierBloks(bloks: any[]): any[] {
    if (!bloks || !Array.isArray(bloks)) return [];
    let found: any[] = [];
    const carrierComponents = [
        "reviewsCarrierCardItem",
        "DetailedCarrierCardItem",
        "shortCarrierCardItem",
        "carrierCardSmall",
        "comparisonCarrierCard"
    ];
    for (const blok of bloks) {
        if (carrierComponents.includes(blok.component)) {
            found.push(blok);
        }
        const nestedFields = [
            "body", "sections", "pageSection", "page_section", "columns",
            "content", "contentSections", "contentSection", "heroSection", "hero_section"
        ];
        for (const field of nestedFields) {
            if (blok[field]) {
                if (Array.isArray(blok[field])) {
                    found = [...found, ...findCarrierBloks(blok[field])];
                } else if (typeof blok[field] === "object") {
                    // Check for nested fields inside an object (e.g. blok.content.body)
                    found = [...found, ...findCarrierBloks([blok[field]])];
                }
            }
        }
    }
    return found;
}
