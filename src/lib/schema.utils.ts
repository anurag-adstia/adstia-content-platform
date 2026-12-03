/**
 * Utility functions for generating JSON-LD schemas
 */

/**
 * Extracts plain text from a Storyblok Rich Text object
 */
export function extractTextFromRichText(content: any): string {
  if (!content) return "";
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map(extractTextFromRichText).join("");
  }
  if (content.content) {
    return extractTextFromRichText(content.content);
  }
  if (content.text) {
    return content.text;
  }
  return "";
}

/**
 * Generates a BreadcrumbList schema
 */
export interface BreadcrumbItem {
  label: string;
  url: string;
}

export function generateBreadcrumbSchema(items: BreadcrumbItem[]) {
  const baseUrl = "https://affordableplans.net";

  // Always ensure Home is the first item
  const breadcrumbs = items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.label,
    item: item.url.startsWith("http")
      ? item.url
      : `${baseUrl}${item.url.startsWith("/") ? "" : "/"}${item.url}`,
  }));

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs,
  };
}

/**
 * Generates an FAQPage schema
 */
export interface FaqItem {
  question: string;
  answer: any; // Storyblok Rich Text object
}

export function generateFaqSchema(items: FaqItem[]) {
  if (!items || items.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: extractTextFromRichText(item.answer),
      },
    })),
  };
}

/**
 * Formats a UTC ISO date string into an EST date string (e.g., "December 19, 2025")
 */
export function formatDateEST(dateString: string | undefined | null): string {
  if (!dateString) return "";

  try {
    const date = new Date(dateString);
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleDateString("en-US", {
      timeZone: "America/New_York",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch (error) {
    console.error("Error formatting date to EST:", error);
    return "";
  }
}

/**
 * Formats a UTC ISO date string into an EST date and time string (e.g., "December 19, 2025 at 12:00 AM")
 */
export function formatDateTimeEST(dateString: string | undefined | null): string {
  if (!dateString) return "";

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString("en-US", {
      timeZone: "America/New_York",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch (error) {
    console.error("Error formatting date/time to EST:", error);
    return "";
  }
}

/**
 * Deeply searches for FAQ components in Storyblok bloks and returns their items
 */
export function findFaqInBloks(bloks: any[]): FaqItem[] {
  if (!bloks || !Array.isArray(bloks)) return [];

  let faqItems: FaqItem[] = [];

  for (const blok of bloks) {
    if (
      blok.component === "faq" ||
      blok.component === "accordion" ||
      blok.component === "accordian"
    ) {
      const items = blok.faqItem || blok.faq_item || blok.accordionItem || blok.accordianItem || [];
      const mappedItems = items.map((item: any) => ({
        question: item.question || item.Title || item.title || "",
        answer: item.answer || item.content || "",
      }));
      faqItems = [...faqItems, ...mappedItems.filter((i: any) => i.question && i.answer)];
    }

    // Check nested fields that might contain bloks
    const nestedFields = [
      "body",
      "sections",
      "pageSection",
      "page_section",
      "columns",
      "content",
      "contentSections",
      "contentSection",
      "heroSection",
      "hero_section",
    ];
    for (const field of nestedFields) {
      if (blok[field] && Array.isArray(blok[field])) {
        faqItems = [...faqItems, ...findFaqInBloks(blok[field])];
      }
    }
  }

  return faqItems;
}

