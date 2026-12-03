import ComparisonCarrierCardClient from "./ComparisonCarrierCard";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

interface ComparisonCarrierCardServerProps {
    blok: any;
    productType?: string;
    isCarrierPage?: boolean;
}

export default async function ComparisonCarrierCardServer({
    blok,
    productType,
    isCarrierPage,
}: ComparisonCarrierCardServerProps) {
    const carrierSlugs = blok.comparsionItems?.carriers || [];
    const vertical = blok.vertical || blok.comparsionItems?.vertical || productType;

    if (carrierSlugs.length === 0) return null;

    // Fetch stats from neon_server in parallel
    const carriersData = await Promise.all(
        carrierSlugs.map(async (slug: string) => {
            try {
                const params = new URLSearchParams({ page_slug: slug });
                const response = await fetch(`${API_BASE_URL}/api/carriers/stats?${params.toString()}`, {
                    next: { revalidate: 3600 },
                });

                if (response.ok) {
                    const data = await response.json();
                    return { slug, stats: data.stats || null };
                }
                return { slug, stats: null };
            } catch (error) {
                console.error(`[ComparisonCarrierCardServer] Failed to fetch for ${slug}:`, error);
                return { slug, stats: null };
            }
        })
    );

    const filteredData = carriersData.filter((d: any) => d.stats !== null);

    // Pass data to the Client Component
    return (
        <ComparisonCarrierCardClient
            blok={blok}
            carriersData={filteredData}
            vertical={vertical}
            isCarrierPage={isCarrierPage}
        />
    );
}
