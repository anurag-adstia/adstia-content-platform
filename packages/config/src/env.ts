import type { z } from 'zod';

export class EnvValidationError extends Error {
  constructor(
    readonly service: string,
    readonly problems: string[],
  ) {
    super(
      `[${service}] invalid environment:\n${problems.map((p) => `  - ${p}`).join('\n')}\n` +
        `Check the .env.example of this app.`,
    );
    this.name = 'EnvValidationError';
  }
}

/**
 * Validates environment variables against a Zod schema and returns the typed result.
 * Lists every problem at once so a misconfigured deploy fails fast with a clear message.
 */
export function parseEnv<TSchema extends z.ZodType>(
  service: string,
  schema: TSchema,
  source: Record<string, string | undefined> = process.env,
): z.infer<TSchema> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => {
    const key = issue.path.join('.') || '(root)';
    return `${key}: ${issue.message}`;
  });
  throw new EnvValidationError(service, problems);
}
