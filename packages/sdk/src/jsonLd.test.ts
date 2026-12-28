import { describe, expect, it } from 'vitest';

import { JSON_LD_MAX, parseJsonLd, validateJsonLd } from './jsonLd.js';

const howTo = { '@type': 'HowTo', name: 'File a claim' };

describe('parseJsonLd', () => {
  it('reads an object or a list, and adds the schema.org context', () => {
    expect(parseJsonLd(JSON.stringify(howTo))).toEqual({
      items: [{ '@context': 'https://schema.org', ...howTo }],
      error: null,
    });
    const list = parseJsonLd(JSON.stringify([howTo, { '@type': 'VideoObject' }]));
    expect(list.items.map((item) => item['@type'])).toEqual(['HowTo', 'VideoObject']);
    // A context of its own is kept; a @graph needs no @type.
    expect(parseJsonLd('{"@context":"https://schema.org/","@graph":[]}').items[0]).toEqual({
      '@context': 'https://schema.org/',
      '@graph': [],
    });
  });

  it('takes JSON-LD pasted inside its script tags', () => {
    const pasted = `<script type="application/ld+json">${JSON.stringify(howTo)}</script>
      <script type="Application/LD+JSON">{"@type":"Event"}</script>`;
    expect(parseJsonLd(pasted).items.map((item) => item['@type'])).toEqual(['HowTo', 'Event']);
  });

  it('is empty for an empty field', () => {
    expect(parseJsonLd('  ')).toEqual({ items: [], error: null });
    expect(parseJsonLd(null)).toEqual({ items: [], error: null });
  });

  it('refuses code, broken JSON and objects that are not schema.org items', () => {
    expect(parseJsonLd('<script>alert(1)</script>').error).toMatch(/Only JSON-LD/);
    expect(parseJsonLd('<script src="https://x.test/a.js"></script>').error).toMatch(
      /Only JSON-LD/,
    );
    expect(parseJsonLd('<div>{}</div>').error).toMatch(/Only JSON-LD/);
    expect(parseJsonLd('<script type="application/ld+json">{}</script> hi').error).toMatch(
      /remove the text/,
    );
    expect(parseJsonLd('{"@type": "HowTo",}').error).toMatch(/^Not valid JSON/);
    expect(parseJsonLd('{"name": "x"}').error).toMatch(/needs an "@type"/);
    expect(parseJsonLd('["HowTo"]').error).toMatch(/JSON object/);
    expect(parseJsonLd('"x".repeat').error).toMatch(/^Not valid JSON/);
    expect(parseJsonLd(`{"@type":"x","a":"${'a'.repeat(JSON_LD_MAX)}"}`).error).toMatch(/Too long/);
  });
});

describe('validateJsonLd', () => {
  it('passes valid or empty values and names the problem otherwise', () => {
    expect(validateJsonLd(JSON.stringify(howTo))).toBe(true);
    expect(validateJsonLd(undefined)).toBe(true);
    expect(validateJsonLd('{')).toMatch(/^Not valid JSON/);
  });
});
