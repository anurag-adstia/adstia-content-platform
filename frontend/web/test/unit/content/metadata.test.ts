import { describe, expect, it } from 'vitest';

import { buildPageMetadata, endsWithSiteName } from '@/lib/content/metadata';

const site = { siteName: 'Affordable Plans', origin: 'https://x.test', canonical: 'https://x.test/' };

describe('endsWithSiteName', () => {
  it('matches a title that already ends with " | <site>", ignoring case and spacing', () => {
    expect(endsWithSiteName('Car Insurance Quotes | Affordable Plans', 'Affordable Plans')).toBe(true);
    expect(endsWithSiteName('Car Insurance Quotes - affordable plans ', 'Affordable Plans')).toBe(true);
  });

  it('does not match the site name inside a title, or a bare site name', () => {
    expect(endsWithSiteName('Who Needs SR-22 Insurance?', 'Affordable Plans')).toBe(false);
    expect(endsWithSiteName('Why Affordable Plans', 'Affordable Plans')).toBe(false);
    expect(endsWithSiteName('Anything', '')).toBe(false);
  });
});

describe('buildPageMetadata title', () => {
  it('keeps a title that already carries the site name as is', () => {
    const meta = buildPageMetadata(
      { name: 'home', metaTitle: 'Car Insurance Quotes | Affordable Plans' },
      site,
    );
    expect(meta.title).toEqual({ absolute: 'Car Insurance Quotes | Affordable Plans' });
  });

  it('leaves other titles to the layout template', () => {
    expect(buildPageMetadata({ name: 'Who Needs SR-22' }, site).title).toBe('Who Needs SR-22');
  });
});
