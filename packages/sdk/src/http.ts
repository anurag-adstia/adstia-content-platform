export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    readonly body: string,
  ) {
    super(`Request to ${url} failed with ${status}`);
    this.name = 'HttpError';
  }
}

export interface ClientOptions {
  /** Service root, e.g. http://localhost:3001 */
  baseUrl: string;
  /** Sent as `Authorization`, e.g. `users API-Key <key>` for Payload API-key users. */
  authorization?: string;
  /** Injected in tests; defaults to global fetch. */
  fetch?: typeof fetch;
  /** Per-request timeout. Default 10 s. */
  timeoutMs?: number;
}

export type RequestInit_ = Omit<RequestInit, 'signal'> & {
  next?: { tags?: string[]; revalidate?: number | false };
};

export function createHttp(options: ClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const doFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? 10_000;

  return async function request<T>(path: string, init: RequestInit_ = {}): Promise<T> {
    const url = `${baseUrl}${path}`;
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    if (options.authorization) headers.set('Authorization', options.authorization);

    const response = await doFetch(url, {
      ...init,
      headers,
      signal: AbortSignal.timeout(timeoutMs),
    } as RequestInit);

    if (!response.ok) {
      throw new HttpError(response.status, url, await response.text().catch(() => ''));
    }
    return (await response.json()) as T;
  };
}
