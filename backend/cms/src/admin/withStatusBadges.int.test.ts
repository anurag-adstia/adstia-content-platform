import { describe, expect, it } from 'vitest';

import configPromise from '../payload.config';

describe('withStatusBadges', () => {
  it('puts the badge cell on _status without duplicating its options', async () => {
    const config = await configPromise;
    for (const slug of ['pages', 'authors']) {
      const field = config.collections
        .find((c) => c.slug === slug)!
        .fields.find((f) => 'name' in f && f.name === '_status');
      expect(field?.admin?.components?.Cell).toBe('/admin/StatusBadgeCell#StatusBadgeCell');
      expect(field && 'options' in field && field.options).toHaveLength(2);
    }
  });
});
