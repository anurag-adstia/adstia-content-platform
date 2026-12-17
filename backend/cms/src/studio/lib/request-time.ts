import 'server-only';

import { cache } from 'react';

/**
 * The time of this request, read once: every "3 days ago" on a page is measured from the same
 * moment, and the browser is given it so its first render matches the server's.
 */
export const requestTime = cache(() => Date.now());
