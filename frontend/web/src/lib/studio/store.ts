import 'server-only';

import { cache } from 'react';

/**
 * Per-request studio state for server components: set by the page when it renders a studio
 * preview, read by BlockRenderer. Null outside a preview, so public pages are never marked.
 */
export const studioRequest = cache((): { paths: WeakMap<object, string> | null } => ({
  paths: null,
}));
