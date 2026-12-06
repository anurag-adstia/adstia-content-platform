import type { HealthStatus } from '@adstia/types';
import { createContentApi } from './content.js';
import { createHttp, type ClientOptions } from './http.js';
import { createStudioApi } from './studioApi.js';

export { HttpError } from './http.js';
export type { ClientOptions } from './http.js';
export { toQueryString } from './query.js';
export { CACHE_TAGS } from './tags.js';
export {
  createRevalidateClient,
  SIGNATURE_HEADER,
  SIGNATURE_MAX_AGE_SECONDS,
  signBody,
  verifyBody,
  type RevalidateRequest,
  type VerifyResult,
} from './revalidate.js';
export {
  PREVIEW_PARAM,
  PREVIEW_TOKEN_SECONDS,
  signPreviewToken,
  verifyPreviewToken,
  type PreviewClaims,
  type PreviewVerifyResult,
} from './preview.js';
export {
  parsePreviewMessage,
  parseStudioMessage,
  type PreviewBlock,
  type PreviewMessage,
  type StudioMessage,
} from './studio.js';
export type {
  StudioBlock,
  StudioCollection,
  StudioField,
  StudioFieldType,
  StudioOption,
  StudioSchema,
  StudioTab,
} from './studioSchema.js';
export { saveErrors } from './studioApi.js';
export type {
  ContentAction,
  ContentActionResult,
  ContentCrumb,
  ContentFilters,
  ContentItem,
  ContentList,
  ContentParams,
  ContentSort,
  ContentStatus,
  FolderRow,
  LastEditor,
  PageRow,
} from './studioContent.js';
export type {
  ActivityEntry,
  FieldError,
  LivePage,
  SaveResult,
  SiteSummary,
  LoginResult,
  PageListItem,
  PreviewTokenResponse,
  StudioApi,
  StudioSession,
} from './studioApi.js';
export type {
  ArticleSummary,
  CacheOptions,
  ContentApi,
  PageMatch,
  PaginatedDocs,
  RoutableCollection,
  SitemapEntry,
} from './content.js';

/** Client for backend/cms (Payload REST API). The only way frontend code reads content. */
export function createCmsClient(options: ClientOptions) {
  const request = createHttp(options);
  return {
    health: () => request<HealthStatus>('/health', { cache: 'no-store' }),
    content: createContentApi(request),
  };
}

/**
 * Client for the studio's calls to backend/cms. Create one per request with the editor's JWT
 * (`authorization: 'JWT <token>'`); only `login` works without it.
 */
export function createStudioClient(options: ClientOptions) {
  return createStudioApi(createHttp(options));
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
