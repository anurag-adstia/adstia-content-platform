import type { PageMatch } from '@adstia/sdk';
import { parseJsonLd } from '@adstia/sdk/json-ld';
import type { Author, Page } from '@adstia/types';

import { absoluteImageUrl } from '@/lib/carriers/schema';
import { generateBreadcrumbSchema, type BreadcrumbItem } from '@/lib/schema.utils';

import { linkHref, type LinkValue } from './links';
import { hasBody, legalTextOf } from './pageParts';
import { pageTypeOf } from './pageType';
import { mediaUrl } from './media';
import { pagePath } from './paths';
import { richTextPlainText } from './richText';

/**
 * The page's structured data (JSON-LD): Article for articles, Person for authors, AboutPage,
 * CollectionPage for the knowledge hub and archive, WebPage for legal pages, WebSite for the home
 * page, and a BreadcrumbList for pages with breadcrumbs. Per site origin.
 */

type Schema = Record<string, unknown>;

export type SchemaSite = { name: string; origin: string };

const image = (value: unknown): string | undefined => {
  const url = mediaUrl(value);
  return url ? absoluteImageUrl(url) : undefined;
};

const pageUrl = (origin: string, path?: string | null) => {
  const normalized = pagePath(path) ?? '/';
  return normalized === '/' ? `${origin}/` : `${origin}${normalized}`;
};

const organization = (origin: string) => ({ '@id': `${origin}/#organization` });

type HeroBlock = Extract<NonNullable<Page['body']>[number], { blockType: 'hero' }>;

/** The page's Hero image: its body's first Hero block's, or its hero group's. */
const heroImage = (doc: Page): string | undefined =>
  image(
    hasBody(doc)
      ? doc.body?.find((block): block is HeroBlock => block.blockType === 'hero')?.image
      : doc.heroSection?.image,
  );

/** The author's profiles elsewhere (LinkedIn, X): full web addresses only. */
const profilesOf = (author: Author): string[] =>
  [author.linkedInURL, author.twitterURL]
    .map((link) => linkHref(link as LinkValue | undefined))
    .filter((href) => /^https?:\/\//i.test(href));

/**
 * A person (author, editor, reviewer) as schema.org Person: their own job title, else what they
 * did on the page (`role`); their profiles; one `@id` (their author page) wherever they appear.
 */
const person = (author: Author, role: string, origin: string): Schema => {
  const url = pageUrl(origin, author.path);
  const profiles = profilesOf(author);
  return {
    '@type': 'Person',
    ...(author.path ? { '@id': `${url}#person` } : {}),
    name: author.name,
    url,
    image: image(author.profileImage),
    jobTitle: author.jobTitle?.trim() || role,
    description: richTextPlainText(author.shortBio),
    ...(profiles.length ? { sameAs: profiles } : {}),
    worksFor: employerOf(author, origin),
  };
};

/** Who the person works for: their own employer when set (an outside expert), else the site. */
const employerOf = (author: Author, origin: string): Schema => {
  const name = author.worksForName?.trim();
  if (!name) return organization(origin);
  const url = author.worksForUrl?.trim();
  return {
    '@type': 'Organization',
    name,
    ...(url && /^https?:\/\//i.test(url) ? { url } : {}),
  };
};

const people = (
  list: (number | Author)[] | null | undefined,
  role: string,
  origin: string,
): Schema[] =>
  (list ?? [])
    .filter((item): item is Author => typeof item === 'object' && item !== null)
    .map((author) => person(author, role, origin));

/** "/car-insurance/" → "car-insurance" */
const bare = (path: string) => path.replace(/^\/+|\/+$/g, '');

const breadcrumbList = (doc: Page, origin: string): Schema | null => {
  const items: BreadcrumbItem[] = (doc.breadcrumbs?.items ?? []).map((item) => {
    const href = linkHref(item.link as LinkValue | undefined);
    let label = item.label ?? '';
    // Fixes two known label mix-ups, as the page's breadcrumbs do (ui/Breadcrumbs.tsx).
    if (bare(href) === 'car-insurance' && label.includes('Homeowners')) label = 'Car Insurance';
    else if (bare(href) === 'homeowners-insurance' && label.includes('Car')) {
      label = 'Homeowners Insurance';
    }
    // An item without a link is the page itself (usually the last crumb); "/" is the site root.
    const url =
      href === '/' ? `${origin}/` : href === '#' || !href ? pageUrl(origin, doc.path) : href;
    return { label, url: url.startsWith('/') ? `${origin}${url}` : url };
  });
  if (!items.length) return null;
  // The page shows "Home" first, before the trail it was given: so does its structured data.
  const home = `${origin}/`;
  const trail = items[0]?.url === home ? items : [{ label: 'Home', url: home }, ...items];
  return generateBreadcrumbSchema(trail, origin);
};

type StructuredData = NonNullable<Page['structuredData']>;

/** What the old templates gave, for pages saved before page types (until Phase 4b). */
const TEMPLATE_STRUCTURED_DATA: Record<string, StructuredData> = {
  insurance: 'article',
  carrier: 'article',
  legal: 'webPage',
  about: 'aboutPage',
  blog: 'collectionPage',
  archive: 'collectionPage',
};

/** The page's JSON-LD kind: its own setting, else its page type's default (dynamic-pages.md §7). */
export const structuredDataOf = (doc: Page): StructuredData =>
  doc.structuredData ??
  pageTypeOf(doc)?.defaults?.structuredData ??
  TEMPLATE_STRUCTURED_DATA[doc.template ?? ''] ??
  'none';

const pageSchemas = (doc: Page, { origin }: SchemaSite): Schema[] => {
  const context = { '@context': 'https://schema.org' };
  const org = organization(origin);
  const url = pageUrl(origin, doc.path);

  switch (structuredDataOf(doc)) {
    case 'article': {
      const title = doc.metaTitle || doc.name;
      // The SEO image, else the Hero image; no image at all leaves the field out.
      const articleImage = image(doc.seoImage) ?? heroImage(doc);
      const authors = people(doc.author, 'Expert Writer', origin);
      return [
        {
          ...context,
          '@type': 'Article',
          headline: title,
          description: doc.metaDescription ?? undefined,
          ...(articleImage ? { image: [articleImage] } : {}),
          datePublished: doc.firstPublishedAt ?? undefined,
          dateModified: doc.updatedAt || doc.publishedAt || doc.firstPublishedAt || undefined,
          author: authors.length ? authors : org,
          editor: people(doc.editor, 'Editor', origin),
          publisher: org,
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': url,
            reviewedBy: people(doc.reviewer, 'Reviewer', origin),
          },
        },
      ];
    }
    case 'webPage': {
      const legal = legalTextOf(doc);
      return [
        {
          ...context,
          '@type': 'WebPage',
          name: doc.metaTitle || legal?.title || doc.name,
          description: doc.metaDescription ?? undefined,
          url,
          dateModified: legal?.lastUpdated || doc.updatedAt,
          publisher: org,
        },
      ];
    }
    case 'aboutPage':
      return [{ ...context, '@type': 'AboutPage', mainEntity: org }];
    case 'collectionPage':
      return [
        {
          ...context,
          '@type': 'CollectionPage',
          name: doc.metaTitle || doc.name || 'Knowledge Center',
          description: doc.metaDescription ?? undefined,
          url,
        },
      ];
    default:
      return [];
  }
};

const webSite = ({ name, origin }: SchemaSite): Schema => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${origin}/#website`,
  name,
  url: `${origin}/`,
  publisher: organization(origin),
});

export function buildPageSchemas(match: PageMatch, site: SchemaSite): Schema[] {
  if (match.collection === 'authors') {
    return [
      { '@context': 'https://schema.org', ...person(match.doc, 'Expert Writer', site.origin) },
    ];
  }
  const schemas = pageSchemas(match.doc, site);
  // The home page names the site (Google's site name), published by the Organization.
  if (pagePath(match.doc.path) === '/') schemas.unshift(webSite(site));
  const list = breadcrumbList(match.doc, site.origin);
  if (list) schemas.push(list);
  // The page's own extra JSON-LD (SEO → Structured data & code); one that cannot be read is
  // left out (the CMS refuses it on publish).
  return [...schemas, ...parseJsonLd(match.doc.extraSchema).items];
}
