import type { HealthStatus } from '@adstia/types';
import { createHttp, type ClientOptions } from './http.js';

export { HttpError } from './http.js';
export type { ClientOptions } from './http.js';

/** Client for backend/cms (Payload REST API). The only way frontend code reads content. */
export function createCmsClient(options: ClientOptions) {
  const request = createHttp(options);
  return {
    health: () => request<HealthStatus>('/health', { cache: 'no-store' }),
  };
}

/** Client for backend/api (NestJS). */
export function createApiClient(options: ClientOptions) {
  const request = createHttp(options);
  return {
    health: () => request<HealthStatus>('/health', { cache: 'no-store' }),
  };
}

export type CmsClient = ReturnType<typeof createCmsClient>;
export type ApiClient = ReturnType<typeof createApiClient>;
