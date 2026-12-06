import { parseEnv } from '@adstia/config/env';
import { z } from 'zod';

/** Read lazily so `next build` does not need runtime-only variables. */
export const getEnv = () =>
  parseEnv(
    'web',
    z.object({
      CMS_URL: z.url().default('http://localhost:3001'),
    }),
  );
