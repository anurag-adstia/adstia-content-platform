/**
 * The Assets screen (studio-admin.md §14): a site's media library, newest first, with search
 * and a type filter. Pure helpers shared by the server and the browser.
 */

export const ASSETS_PAGE_SIZE = 48;

export const ASSET_TYPES = ['image', 'pdf'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

/** What the address asks for: `?q=logo&type=image`. */
export interface AssetQuery {
  q: string | null;
  type: AssetType | null;
}

export function assetQueryOf(params: Record<string, string | string[] | undefined>): AssetQuery {
  const first = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.trim() || null;
  const q = first(params.q)?.slice(0, 100) ?? null;
  const type = first(params.type);
  return { q, type: ASSET_TYPES.includes(type as AssetType) ? (type as AssetType) : null };
}

/** The address of a view of the Assets screen. */
export function assetsHref(base: string, query: AssetQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.type) params.set('type', query.type);
  const search = params.toString();
  return search ? `${base}?${search}` : base;
}

/** Payload's query for a site's media matching `query`. */
export function assetsWhere(siteId: number, query: AssetQuery): Record<string, unknown> {
  const and: Record<string, unknown>[] = [{ site: { equals: siteId } }];
  if (query.q) {
    and.push({
      or: [
        { filename: { like: query.q } },
        { alt: { like: query.q } },
        { title: { like: query.q } },
      ],
    });
  }
  if (query.type === 'image') and.push({ mimeType: { like: 'image/' } });
  if (query.type === 'pdf') and.push({ mimeType: { equals: 'application/pdf' } });
  return { and };
}

/** A file of the library, as the grid and the details panel show it. */
export interface AssetRow {
  id: number;
  filename: string;
  url: string | null;
  mimeType: string | null;
  filesize: number | null;
  width: number | null;
  height: number | null;
  alt: string | null;
  title: string | null;
  createdAt: string;
}

export const ASSET_FIELDS = [
  'filename',
  'url',
  'mimeType',
  'filesize',
  'width',
  'height',
  'alt',
  'title',
  'createdAt',
] as const;

const str = (value: unknown) => (typeof value === 'string' && value ? value : null);
const num = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

export function assetRowOf(doc: Record<string, unknown>): AssetRow {
  return {
    id: Number(doc.id),
    filename: str(doc.filename) ?? `File #${String(doc.id)}`,
    url: str(doc.url),
    mimeType: str(doc.mimeType),
    filesize: num(doc.filesize),
    width: num(doc.width),
    height: num(doc.height),
    alt: str(doc.alt),
    title: str(doc.title),
    createdAt: String(doc.createdAt ?? ''),
  };
}

/** "245 KB", "1.2 MB". */
export function formatBytes(bytes: number | null): string {
  if (bytes === null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const isImage = (asset: Pick<AssetRow, 'mimeType'>) =>
  Boolean(asset.mimeType?.startsWith('image/'));
