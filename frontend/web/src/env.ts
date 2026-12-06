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
      /**
       * Safety net: seconds a cached CMS read lives even if no revalidation arrives. Publishes
       * clear the cache through POST /api/revalidate within seconds.
       */
      CMS_CACHE_SECONDS: z.coerce.number().int().min(0).default(3600),
      /**
       * Seconds proxy.ts keeps sites and redirects in memory. Revalidation clears it on the
       * instance that receives it; other instances catch up within this time.
       */
      PROXY_CACHE_SECONDS: z.coerce.number().int().min(0).default(30),
      /** Shared with the api worker: verifies signed POST /api/revalidate calls. */
      REVALIDATE_SECRET: z
        .string()
        .min(32)
        .optional()
        .or(z.literal('').transform(() => undefined)),
      /** Hosts /api/proxy-image may fetch from, besides the CMS (comma separated). */
      IMAGE_PROXY_HOSTS: csv,
    }),
  );
