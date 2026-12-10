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
      /**
       * Seconds a CDN may keep a page (s-maxage; src/lib/cdn.ts). A publish shows at the edge
       * within this, plus CDN_STALE_SECONDS for a page nobody asked for meanwhile. 0: off.
       */
      CDN_CACHE_SECONDS: z.coerce.number().int().min(0).default(10),
      /** Seconds after that a CDN may serve the page while it fetches a fresh one. */
      CDN_STALE_SECONDS: z.coerce.number().int().min(0).default(20),
      /** Shared with the CMS (which delivers the outbox): verifies signed POST /api/revalidate calls. */
      REVALIDATE_SECRET: z
        .string()
        .min(32)
        .optional()
        .or(z.literal('').transform(() => undefined)),
      /** Shared with the CMS: verifies studio preview tokens. Unset: no studio preview. */
      PREVIEW_SECRET: z
        .string()
        .min(32)
        .optional()
        .or(z.literal('').transform(() => undefined)),
      /**
       * The studio's origin (e.g. https://studio.example.com). The preview only talks to a
       * parent window at this origin. Unset: previews render, without click-to-edit.
       */
      STUDIO_ORIGIN: z
        .url()
        .optional()
        .or(z.literal('').transform(() => undefined))
        .transform((value) => (value ? new URL(value).origin : undefined)),
      /** Hosts /api/proxy-image may fetch from, besides the CMS (comma separated). */
      IMAGE_PROXY_HOSTS: csv,
    }),
  );
