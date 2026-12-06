import type { Where } from 'payload';

/**
 * A relationship's `filterOptions` query, also kept where the studio can read it. The
 * multi-tenant plugin wraps the filter of every relationship to a site-scoped collection in a
 * function (to offer only documents of the same site), which hides the query from the schema
 * endpoint. Spread this into the field: `{ type: 'relationship', ...studioFilter({ … }) }`.
 */
export const studioFilter = (query: Where) => ({
  filterOptions: query,
  custom: { studio: { filterOptions: query } },
});
