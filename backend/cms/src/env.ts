import { parseEnv } from '@adstia/config/env';
import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

export const env = parseEnv(
  'cms',
  z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: z.url(),
    PAYLOAD_SECRET: z.string().min(32, 'must be at least 32 characters'),
    CMS_PUBLIC_URL: z.url().default('http://localhost:3001'),
    CORS_ORIGINS: csv,
  }),
);
