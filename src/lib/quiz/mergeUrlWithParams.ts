function preservePlaceholders(str: string) {
  return str.replace(/\{\{.*?\}\}/g, (m) => encodeURIComponent(m));
}

export function mergeUrlWithParams(baseUrl: string, extraParams: any) {
  if (typeof window === "undefined") return baseUrl;

  const safeBase = preservePlaceholders(baseUrl);
  const url = new URL(safeBase, window.location.origin);

  extraParams.forEach((value: string, key: string) => {
    if (!url.searchParams.has(key)) {
      url.searchParams.set(key, value);
    }
  });

  return decodeURIComponent(url.toString());
}
