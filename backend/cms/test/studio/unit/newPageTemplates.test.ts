import { describe, expect, it } from 'vitest';

import { newPageTemplates } from '@/studio/lib/content';

const OPTIONS = ['home', 'about', 'blog', 'archive', 'insurance', 'carrier', 'legal'].map(
  (value) => ({ value, label: value }),
);

describe('newPageTemplates', () => {
  it('starts on Insurance guide, not Home', () => {
    const { templates, initial } = newPageTemplates(OPTIONS, []);
    expect(initial).toBe('insurance');
    expect(templates.map((t) => t.value)).toContain('home');
  });

  it('leaves Home out once the site has a home page', () => {
    const { templates, initial } = newPageTemplates(OPTIONS, ['home']);
    expect(templates.map((t) => t.value)).not.toContain('home');
    expect(templates).toHaveLength(6);
    expect(initial).toBe('insurance');
  });

  it('falls back on the first option without Insurance guide', () => {
    expect(newPageTemplates([{ value: 'legal' }, { value: 'about' }], []).initial).toBe('legal');
    expect(newPageTemplates([], []).initial).toBe('');
  });
});
