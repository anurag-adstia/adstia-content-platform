import { parseEnv } from '@adstia/config/env';
import { z } from 'zod';

const optionalUrl = z
  .url()
  .optional()
  .or(z.literal('').transform(() => undefined));

/** Read lazily so `next build` does not need runtime-only variables. */
export const getEnv = () =>
  parseEnv(
    'studio',
    z.object({
      /** backend/cms root, reachable from this server. */
      CMS_URL: z.url().default('http://localhost:3001'),
      /**
       * Where the preview loads pages from, e.g. http://localhost:3000. Unset: each site's primary
       * domain over https. The web app must list this studio's origin as its STUDIO_ORIGIN.
       */
      WEB_URL: optionalUrl.transform((value) => (value ? new URL(value).origin : undefined)),
      NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    }),
  );
