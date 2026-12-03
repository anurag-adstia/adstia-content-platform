export interface Article {
  uuid: string;
  title: string;
  fullSlug: string;
  featuredImage?: {
    filename: string;
  };
  lastUpdated?: string;

  // REQUIRED for auto matching
  component: string;
  productType: string;

  // Optional / future
  vertical?: string;
  intent?: string;
  categories?: string[];
}

/**
 * AUTO resolver
 * Matches by component + productType
 */
export function resolveAutoRelatedArticles(
  current: Article,
  allArticles: Article[],
  limit: number,
  excludeUuids: string[] = []
): Article[] {
  return allArticles
    .filter((a) => a.uuid !== current.uuid)
    .filter((a) => !excludeUuids.includes(a.uuid))
    .map((article) => {
      let score = 0;

      // Strong signals
      if (article.productType === current.productType) score += 10;
      if (article.component === current.component) score += 5;

      // Recency boost (normalized)
      if (article.lastUpdated) {
        const ageDays =
          (new Date().getTime() - new Date(article.lastUpdated).getTime()) / (1000 * 3600 * 24);
        score += Math.max(0, 10 - ageDays / 30); // Higher score for newer articles
      }

      return { article, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.article);
}

/**
 * MAIN resolver
 * AUTO ignores manual completely
 */
export function getRelatedArticles({
  current,
  allArticles,
  limit = 6,
}: {
  current: Article & {
    relatedMode?: "auto" | "manual";
    manualRelatedArticles?: string[];
  };
  allArticles: Article[];
  limit?: number;
}): Article[] {
  const mode = current.relatedMode ?? "auto";

  // HARD SAFETY: AUTO never uses manual
  if (mode === "auto") {
    return resolveAutoRelatedArticles(current, allArticles, limit);
  }

  // MANUAL MODE
  const manualIds = current.manualRelatedArticles ?? [];
  if (!manualIds.length) {
    return resolveAutoRelatedArticles(current, allArticles, limit);
  }

  const lookup = new Map(allArticles.map((a) => [a.uuid, a]));

  const manual = manualIds
    .map((id) => lookup.get(id))
    .filter((a): a is Article => Boolean(a && a.uuid !== current.uuid));

  if (manual.length >= limit) {
    return manual.slice(0, limit);
  }

  return [...manual];
}
