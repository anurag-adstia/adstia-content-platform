import { writeFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import {
  collectRichText,
  roundTripDifference,
  type Normalization,
} from '@/studio/lib/richtext/serialize';

/**
 * The rich-text round-trip over real content (studio.md §8, milestone 5): every rich-text value
 * of every page, author and site settings document the user can read, loaded into the studio's
 * editor and written back, must come back as it was (after the normalizations Lexical itself
 * applies, which are counted). Run against a CMS:
 *
 *   CMS_URL=http://localhost:3011 STUDIO_EMAIL=… STUDIO_PASSWORD=… \
 *     pnpm --filter @adstia/cms rich-text:roundtrip [-- --report=out.md]
 */
const env = (name: string) => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}`);
  return value;
};

it(
  'loads and writes back every rich text unchanged',
  async () => {
    const base = env('CMS_URL').replace(/\/$/, '');
    const login = await fetch(`${base}/api/users/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: env('STUDIO_EMAIL'), password: env('STUDIO_PASSWORD') }),
    });
    if (!login.ok) throw new Error(`Login refused: ${login.status}`);
    const { token } = (await login.json()) as { token: string };

    const values: { where: string; value: Record<string, unknown> }[] = [];
    for (const collection of ['pages', 'authors', 'site-settings']) {
      const response = await fetch(
        `${base}/api/${collection}?depth=0&draft=true&pagination=false`,
        { headers: { authorization: `JWT ${token}` } },
      );
      if (!response.ok) throw new Error(`${collection}: ${response.status}`);
      const { docs } = (await response.json()) as { docs: { id: unknown }[] };
      for (const doc of docs)
        values.push(...collectRichText(doc, `${collection}/${String(doc.id)}`));
    }

    const seen = new Map<Normalization, number>();
    const failures = values.flatMap(({ where, value }) => {
      const difference = roundTripDifference(value, seen);
      return difference ? [`- ${where}: ${difference}`] : [];
    });
    const report = [
      `# Rich-text round-trip: ${values.length - failures.length} of ${values.length} unchanged`,
      '',
      `Normalizations applied by Lexical: ${JSON.stringify(Object.fromEntries(seen))}`,
      '',
      ...failures,
    ].join('\n');
    const out = process.env.ROUNDTRIP_REPORT;
    if (out) writeFileSync(out, report);
    console.info(report.split('\n')[0]);

    expect(values.length).toBeGreaterThan(0);
    expect(failures).toEqual([]);
  },
  10 * 60_000,
);
