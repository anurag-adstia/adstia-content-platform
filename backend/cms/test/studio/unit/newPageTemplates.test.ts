import { describe, expect, it } from 'vitest';

import { newPageTemplates } from '@/studio/lib/content';
import { studioPageType } from '@/studio/lib/pageTypes';

const TYPES = [
  { id: 1, key: 'home', name: 'Home', homepage: true },
  { id: 2, key: 'about', name: 'About' },
  { id: 5, key: 'insurance', name: 'Insurance guide', article: true },
  { id: 6, key: 'carrier', name: 'Carrier review', article: true, carrierReview: true },
  { id: 7, key: 'legal', name: 'Legal' },
].map(studioPageType);

describe('newPageTemplates', () => {
  it('offers the page types by name and starts on the first article type', () => {
    const { templates, initial } = newPageTemplates(TYPES, []);
    expect(initial).toBe('5');
    expect(templates).toContainEqual({ value: '1', label: 'Home' });
  });

  it('leaves the homepage type out once the site has its homepage', () => {
    const { templates, initial } = newPageTemplates(TYPES, ['1']);
    expect(templates.map((t) => t.value)).not.toContain('1');
    expect(templates).toHaveLength(4);
    expect(initial).toBe('5');
  });

  it('falls back on the first type without an article type', () => {
    expect(newPageTemplates([TYPES[4]!, TYPES[1]!], []).initial).toBe('7');
    expect(newPageTemplates([], []).initial).toBe('');
  });
});
