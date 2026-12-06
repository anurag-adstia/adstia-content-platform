import { parseEnv } from '@adstia/config/env';
import { z } from 'zod';

/** A 32+ character secret, or unset (empty counts as unset). */
const optionalSecret = z
  .string()
  .min(32, 'must be at least 32 characters')
  .optional()
  .or(z.literal('').transform(() => undefined));

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  PAYLOAD_SECRET: z.string().min(32, 'must be at least 32 characters'),
  /** backend/cms root (scheduled publish runs through its jobs endpoint). */
  CMS_URL: z.url().default('http://localhost:3001'),
  /** The web app's revalidate endpoint (design §8.1). */
  WEB_REVALIDATE_URL: z.url().default('http://localhost:3000/api/revalidate'),
  /** Shared with frontend/web: signs revalidate calls. Unset: the outbox is not delivered. */
  REVALIDATE_SECRET: optionalSecret,
  /** Shared with backend/cms: lets the worker run due scheduled-publish jobs. */
  JOBS_RUN_SECRET: optionalSecret,
  /** How often the worker looks for new outbox rows when idle. */
  OUTBOX_POLL_MS: z.coerce.number().int().min(100).default(1000),
  /** How often due scheduled publishes are run. */
  SCHEDULED_PUBLISH_EVERY_MS: z.coerce.number().int().min(5000).default(60_000),
});

export type Env = z.infer<typeof envSchema>;

export const loadEnv = (source: Record<string, string | undefined> = process.env): Env =>
  parseEnv('api', envSchema, source);
