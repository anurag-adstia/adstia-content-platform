import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { EnvValidationError, parseEnv } from './env.js';

const schema = z.object({
  DATABASE_URL: z.url(),
  PORT: z.coerce.number().int().default(4000),
});

describe('parseEnv', () => {
  it('returns typed values and applies defaults', () => {
    const env = parseEnv('test', schema, { DATABASE_URL: 'postgres://localhost/db' });
    expect(env).toEqual({ DATABASE_URL: 'postgres://localhost/db', PORT: 4000 });
  });

  it('reports every invalid variable at once', () => {
    try {
      parseEnv('test', schema, { DATABASE_URL: 'not a url', PORT: 'abc' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const problems = (error as EnvValidationError).problems;
      expect(problems).toHaveLength(2);
      expect(problems[0]).toMatch(/^DATABASE_URL:/);
      expect(problems[1]).toMatch(/^PORT:/);
    }
  });
});
