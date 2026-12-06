import { parseEnv } from '@adstia/config/env';
import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );

/** Read lazily so `next build` does not need runtime-only variables. */
export const getEnv = () =>
  parseEnv(
    'web',
    z.object({
      /** backend/cms root, reachable from this server. */
      CMS_URL: z.url().default('http://localhost:3001'),
      /** Seconds a cached CMS read lives before it is refetched (until phase 3 revalidation). */
      CMS_CACHE_SECONDS: z.coerce.number().int().min(0).default(60),
      /** Hosts /api/proxy-image may fetch from, besides the CMS (comma separated). */
      IMAGE_PROXY_HOSTS: csv,
    }),
  );
