export function proxyImage(url: string | undefined | null) {
  if (!url) return '';

  // Don't proxy internal paths or data URLs
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  if (url.startsWith('data:')) return url;
  if (url.startsWith('/api/proxy-image')) return url;

  // Don't proxy SVG images — they're vector graphics that don't need raster processing
  if (/\.svg(\?.*)?$/i.test(url)) {
    const absoluteUrl = url.startsWith('//') ? `https:${url}` : url;
    return absoluteUrl;
  }

  // Ensure absolute URL
  const absoluteUrl = url.startsWith('//') ? `https:${url}` : url;

  // Return the proxied URL
  return `/api/proxy-image?url=${encodeURIComponent(absoluteUrl)}`;
}
