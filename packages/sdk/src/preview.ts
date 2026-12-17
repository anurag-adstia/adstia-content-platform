/**
 * Preview tokens (design §7.3, studio.md §4.1). The CMS issues one for a page an editor may read;
 * the web app renders that page's draft when the token is in the URL (`?studio-preview=`), and
 * reads the draft from the CMS with the same token. No cookie is involved, so the preview works
 * in the studio's cross-site iframe whatever the browser's third-party cookie policy.
 *
 * Format: "<base64url(JSON claims)>.<hex HMAC-SHA256 of the first part>", with a shared secret
 * (PREVIEW_SECRET, cms and web). Web Crypto only, like the revalidation signature.
 */

export const PREVIEW_PARAM = 'studio-preview';

/** How long a token lives, in seconds. The studio asks for a new one before it runs out. */
export const PREVIEW_TOKEN_SECONDS = 30 * 60;

/** What a preview shows: a page, or an author's page (left out of the token for pages). */
export type PreviewCollection = 'pages' | 'authors';

export interface PreviewClaims {
  /** The document's id: a page's, or an author's when `collection` says so. */
  pageId: number;
  collection?: 'authors';
  siteId: number;
  userId: number;
  /** Expiry, unix seconds. */
  exp: number;
}

export type PreviewVerifyResult =
  { ok: true; claims: PreviewClaims } | { ok: false; reason: string };

const encoder = new TextEncoder();

const hmacHex = async (secret: string, message: string): Promise<string> => {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
};

const toBase64Url = (text: string) =>
  btoa(String.fromCharCode(...encoder.encode(text)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const fromBase64Url = (value: string) => {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
};

const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index++) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
};

const isId = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;

/** A token for the claims (exp included). */
export async function signPreviewToken(secret: string, claims: PreviewClaims): Promise<string> {
  const body = toBase64Url(JSON.stringify(claims));
  return `${body}.${await hmacHex(secret, body)}`;
}

/** Checks a token's signature and expiry, and returns its claims. */
export async function verifyPreviewToken(
  secret: string,
  token: string | null | undefined,
  now: number = Date.now(),
): Promise<PreviewVerifyResult> {
  if (!token) return { ok: false, reason: 'missing token' };
  const [body, signature, ...rest] = token.split('.');
  if (!body || !signature || rest.length) return { ok: false, reason: 'malformed token' };
  if (!safeEqual(await hmacHex(secret, body), signature))
    return { ok: false, reason: 'bad signature' };
  let claims: Partial<PreviewClaims>;
  try {
    claims = JSON.parse(fromBase64Url(body)) as Partial<PreviewClaims>;
  } catch {
    return { ok: false, reason: 'malformed token' };
  }
  if (
    !isId(claims.pageId) ||
    !isId(claims.siteId) ||
    !isId(claims.userId) ||
    !Number.isFinite(claims.exp) ||
    (claims.collection !== undefined && claims.collection !== 'authors')
  ) {
    return { ok: false, reason: 'malformed token' };
  }
  if (Number(claims.exp) <= now / 1000) return { ok: false, reason: 'token expired' };
  return { ok: true, claims: claims as PreviewClaims };
}

/** The collection a token's document is in. */
export const previewCollectionOf = (claims: PreviewClaims): PreviewCollection =>
  claims.collection ?? 'pages';
