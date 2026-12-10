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

const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined);

export const env = parseEnv(
  'cms',
  z
    .object({
      NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
      DATABASE_URL: z.url(),
      PAYLOAD_SECRET: z.string().min(32, 'must be at least 32 characters'),
      CMS_PUBLIC_URL: z.url().default('http://localhost:3001'),
      CORS_ORIGINS: csv,
      // Shared with the api worker, which runs due scheduled-publish jobs. Unset: only
      // super-admins can run jobs (scheduled publishing then needs a manual run).
      JOBS_RUN_SECRET: z
        .string()
        .min(32)
        .optional()
        .or(z.literal('').transform(() => undefined)),
      // Shared with the web app: signs studio preview tokens. Unset: no studio preview.
      PREVIEW_SECRET: z
        .string()
        .min(32)
        .optional()
        .or(z.literal('').transform(() => undefined)),
      // Where the studio's preview loads pages from, e.g. http://localhost:3000 (was the studio
      // app's WEB_URL). Unset: each site's primary domain over https. The web app must list this
      // CMS's public origin as its STUDIO_ORIGIN.
      STUDIO_WEB_URL: z
        .url()
        .optional()
        .or(z.literal('').transform(() => undefined))
        .transform((value) => (value ? new URL(value).origin : undefined)),
      // AI in the studio (docs/architecture/studio-ai.md). Off: no AI UI, and the AI server
      // actions refuse. Answers come from a mock until the AI backend exists.
      STUDIO_AI: z
        .enum(['on', 'off'])
        .default('off')
        .transform((value) => value === 'on'),
      // The AI backend (docs/architecture/studio-ai-knowledge.md §6). Unset: the studio's AI
      // answers with samples (the mock). Server-only: never sent to the browser.
      OPENROUTER_API_KEY: optional,
      // Models to ask, in order (OpenRouter falls back down the list), e.g. a paid one such as
      // "anthropic/claude-sonnet-5.5". Default: the one free model that lays out a whole brief
      // reliably (tested 2026-12-10). The other free models with structured outputs were too
      // slow (over 90 s), too small, or no longer free, so they are not fallbacks: a busy model
      // is retried instead (openrouter.ts).
      AI_MODELS: csv.transform((models) =>
        models.length ? models : ['meta/muse-ember-1.1:free'],
      ),
      // The most characters of site knowledge (guides, examples, documents) sent with one AI
      // request (studio-ai-knowledge.md §4).
      AI_CONTEXT_CHARS: z.coerce.number().int().min(1000).max(500_000).default(60_000),
      // The API's Redis. Files attached in the AI tab are kept there, encrypted, in database 1,
      // for hours only (studio-ai-attachments.md). Unset: no attaching. Never PostgreSQL.
      REDIS_URL: z
        .url()
        .optional()
        .or(z.literal('').transform(() => undefined)),
      // Media storage. Unset in local dev: files go to backend/cms/media.
      S3_BUCKET: optional,
      S3_REGION: z.string().default('us-east-1'),
      S3_ENDPOINT: optional,
      S3_ACCESS_KEY_ID: optional,
      S3_SECRET_ACCESS_KEY: optional,
    })
    .refine((env) => !env.S3_BUCKET || (env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY), {
      message: 'S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are required when S3_BUCKET is set',
      path: ['S3_BUCKET'],
    }),
);
