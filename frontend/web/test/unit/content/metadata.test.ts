import { describe, expect, it } from 'vitest';

import { buildPageMetadata, endsWithSiteName, snippet } from '@/lib/content/metadata';

const site = {
  siteName: 'Affordable Plans',
  origin: 'https://x.test',
  canonical: 'https://x.test/',
};

describe('endsWithSiteName', () => {
  it('matches a title that already ends with " | <site>", ignoring case and spacing', () => {
    expect(endsWithSiteName('Car Insurance Quotes | Affordable Plans', 'Affordable Plans')).toBe(
      true,
    );
    expect(endsWithSiteName('Car Insurance Quotes - affordable plans ', 'Affordable Plans')).toBe(
      true,
    );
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

describe('buildPageMetadata title length', () => {
  it('leaves the site name off a title that would not fit in search results', () => {
    const long = 'Car Insurance Explained: Coverage Types and 2026 Rates';
    expect(`${long} | Affordable Plans`.length).toBeGreaterThan(60);
    expect(buildPageMetadata({ name: 'x', metaTitle: long }, site).title).toEqual({
      absolute: long,
    });
  });
});

describe('buildPageMetadata description', () => {
  const bio = {
    root: {
      children: [
        { type: 'paragraph', children: [{ text: 'Greg is a seasoned insurance researcher.' }] },
        { type: 'paragraph', children: [{ text: 'He lives in Chicago.' }] },
      ],
    },
  };

  it('prefers the meta description', () => {
    expect(
      buildPageMetadata(
        { name: 'x', metaDescription: 'Own.', heroSection: { subheading: 'Hero.' } },
        site,
      ).description,
    ).toBe('Own.');
  });

  it("falls back on the hero's subheading, then the author's short bio", () => {
    expect(
      buildPageMetadata({ name: 'x', heroSection: { subheading: ' Hero  text. ' } }, site)
        .description,
    ).toBe('Hero text.');
    expect(buildPageMetadata({ name: 'Greg', shortBio: bio }, site).description).toBe(
      'Greg is a seasoned insurance researcher. He lives in Chicago.',
    );
  });

  it('uses the site default when there is nothing else', () => {
    const description = buildPageMetadata({ name: 'x' }, site).description;
    expect(description).toBeTruthy();
    expect(description).not.toBe('');
  });
});

describe('snippet', () => {
  it('cuts long text at a word, within the limit', () => {
    const text = 'word '.repeat(60);
    const cut = snippet(text);
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut).toMatch(/word…$/);
    expect(snippet('short')).toBe('short');
  });
});
