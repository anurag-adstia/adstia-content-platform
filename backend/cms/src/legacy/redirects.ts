/**
 * The live affordableplans.net redirects, from its next.config.ts (they never were in Storyblok),
 * plus /home: the old site also served the home story there, a duplicate of "/" that some links
 * used. The load step writes them into the site's Redirects (source "migration"); the parity
 * crawler checks each one (pnpm --filter @adstia/web parity --paths-file=…/redirects.json).
 */
import { readFileSync } from 'node:fs';

export type LegacyRedirect = { from: string; to: string };

export const LEGACY_REDIRECTS: readonly LegacyRedirect[] = JSON.parse(
  readFileSync(new URL('./redirects.json', import.meta.url), 'utf8'),
) as LegacyRedirect[];
