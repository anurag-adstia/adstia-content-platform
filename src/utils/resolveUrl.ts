/** Ensures Storyblok cached_url slugs get a leading '/' */
export function resolveUrl(url: string | undefined): string {
    if (!url) return '#';
    if (url.startsWith('http') || url.startsWith('/') || url.startsWith('#')) return url;
    return `/${url}`;
}