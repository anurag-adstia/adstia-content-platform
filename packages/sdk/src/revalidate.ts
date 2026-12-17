/**
 * Signed cache revalidation: the worker asks the web app to drop cached content. The request
 * body is signed with HMAC-SHA256 over "<timestamp>.<body>" using a shared secret, and the web
 * app rejects signatures older than five minutes (design §10). Web Crypto only, so this runs
 * in Node and edge runtimes alike.
 */

export const SIGNATURE_HEADER = 'x-adstia-signature';

/** How old a signature may be, in seconds. */
export const SIGNATURE_MAX_AGE_SECONDS = 5 * 60;

export interface RevalidateRequest {
  tags: string[];
  /** Paths to revalidate as well (optional; tags are the main mechanism). */
  paths?: string[];
}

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

/** Constant-time comparison of two hex strings. */
const safeEqual = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index++) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
};

/** The signature header value for a body: "t=<unix seconds>,v1=<hex hmac>". */
export async function signBody(
  secret: string,
  body: string,
  now: number = Date.now(),
): Promise<string> {
  const timestamp = Math.floor(now / 1000);
  return `t=${timestamp},v1=${await hmacHex(secret, `${timestamp}.${body}`)}`;
}

export type VerifyResult = { ok: true } | { ok: false; reason: string };

/** Checks a signature header against the raw body. */
export async function verifyBody(
  secret: string,
  body: string,
  header: string | null | undefined,
  now: number = Date.now(),
): Promise<VerifyResult> {
  if (!header) return { ok: false, reason: 'missing signature' };
  const parts = Object.fromEntries(
    header.split(',').map((part) => {
      const [key, ...rest] = part.trim().split('=');
      return [key, rest.join('=')];
    }),
  );
  const timestamp = Number(parts.t);
  if (!Number.isInteger(timestamp) || !parts.v1)
    return { ok: false, reason: 'malformed signature' };
  if (Math.abs(now / 1000 - timestamp) > SIGNATURE_MAX_AGE_SECONDS) {
    return { ok: false, reason: 'signature expired' };
  }
  const expected = await hmacHex(secret, `${timestamp}.${body}`);
  return safeEqual(expected, parts.v1) ? { ok: true } : { ok: false, reason: 'bad signature' };
}

/** Sends signed revalidate requests to the web app's /api/revalidate. */
export function createRevalidateClient(options: {
  /** Full URL of the endpoint, e.g. http://localhost:3000/api/revalidate */
  url: string;
  secret: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}) {
  const doFetch = options.fetch ?? fetch;
  return {
    async revalidate(request: RevalidateRequest): Promise<void> {
      const body = JSON.stringify(request);
      const response = await doFetch(options.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [SIGNATURE_HEADER]: await signBody(options.secret, body),
        },
        body,
        signal: AbortSignal.timeout(options.timeoutMs ?? 10_000),
      });
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(`Revalidate failed with ${response.status}: ${text.slice(0, 200)}`);
      }
    },
  };
}
