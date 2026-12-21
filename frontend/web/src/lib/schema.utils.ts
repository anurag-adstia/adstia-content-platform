/**
 * Utility functions for generating JSON-LD schemas
 */

export interface BreadcrumbItem {
  label: string;
  url: string;
}

/** `baseUrl`: the site origin, for relative item URLs. */
export function generateBreadcrumbSchema(
  items: BreadcrumbItem[],
  baseUrl = 'https://affordableplans.net',
) {
  const breadcrumbs = items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.label,
    item: item.url.startsWith('http')
      ? item.url
      : `${baseUrl}${item.url.startsWith('/') ? '' : '/'}${item.url}`,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs,
  };
}

/**
 * Formats a UTC ISO date string into an EST date string (e.g., "December 19, 2025")
 */
export function formatDateEST(dateString: string | undefined | null): string {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return '';
    }

    return date.toLocaleDateString('en-US', {
      timeZone: 'America/New_York',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  } catch (error) {
    console.error('Error formatting date to EST:', error);
    return '';
  }
}

/**
 * Formats a UTC ISO date string into an EST date and time string (e.g., "December 19, 2025 at 12:00 AM")
 */
export function formatDateTimeEST(dateString: string | undefined | null): string {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return '';
    }

    return date.toLocaleString('en-US', {
      timeZone: 'America/New_York',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch (error) {
    console.error('Error formatting date/time to EST:', error);
    return '';
  }
}
