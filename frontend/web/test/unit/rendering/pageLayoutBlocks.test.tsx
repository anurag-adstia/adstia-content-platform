import type { ArticleSummary } from '@adstia/sdk';
import type { Page } from '@adstia/types';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import {
  ArticleArchiveBlock,
  ArticleBodyBlock,
  ArticleHubBlock,
  ColumnSectionBlock,
  HeroBlock,
  LegalTextBlock,
} from '@/components/blocks/pageLayout';
import type { BlockContext, BlockData } from '@/components/blocks/types';
import { ArticleTemplate, pageContext } from '@/components/templates/ArticleTemplate';
import { LegalTemplate } from '@/components/templates/LegalTemplate';
import {
  AboutTemplate,
  ArchiveTemplate,
  KnowledgeTemplate,
} from '@/components/templates/SitePageTemplate';
import type { ListingSource } from '@/lib/content/listings';

/**
 * The section blocks render exactly what the templates they replace render (dynamic-pages.md
 * §3), so moving a page onto them (Phase 3) leaves its HTML unchanged.
 */

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const summaries: ArticleSummary[] = [1, 2, 3].map(
  (n) =>
    ({
      id: 10 + n,
      name: `Article ${n}`,
      template: 'insurance',
      path: `/car-insurance/a${n}`,
      productType: 'car',
    }) as ArticleSummary,
);
const sources: ListingSource[] = [1, 2, 3, 4].map((n) => ({
  key: `s${n}`,
  path: `/car-insurance/s${n}`,
  title: `Source ${n}`,
  collection: n % 2 ? 'insurance' : 'carrier',
  tags: n % 2 ? ['reviews'] : ['guides'],
  authorIds: [],
  lastUpdated: `2026-01-0${n}T00:00:00.000Z`,
}));

vi.mock('@/cms', () => ({
  articleKey: (doc: { id: number; legacyId?: string | null }) => doc.legacyId || `page-${doc.id}`,
  getArticleSummaries: async () => summaries,
  getListingSources: async () => sources,
}));

const page = (data: Partial<Page>): Page =>
  ({
    id: 7,
    name: 'Page',
    path: '/car-insurance/gap',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2026-02-02T00:00:00.000Z',
    ...data,
  }) as Page;

type RichTextValue = NonNullable<Page['content']>;
const text = (value: string) =>
  ({
    root: {
      type: 'root',
      children: [{ type: 'paragraph', children: [{ type: 'text', text: value, format: 0 }] }],
    },
  }) as unknown as RichTextValue;

const html = async (node: ReactNode | Promise<ReactNode>) =>
  renderToStaticMarkup(<>{await node}</>).replace(/<link rel="preload"[^>]*\/>/g, '');

const block = <K extends BlockData['blockType']>(blockType: K, fields: object) =>
  ({ blockType, ...fields }) as BlockData<K>;

const hero = {
  heroType: 'hero-1',
  heading: 'Gap insurance',
  subheading: 'What it covers',
  heroBreadcrumb: true,
} as const;
const breadcrumbs = {
  items: [{ id: 'b1', label: 'Car insurance', link: { type: 'custom', url: '/car-insurance' } }],
} as Page['breadcrumbs'];

describe('section blocks render what the templates render', () => {
  it('about: hero and column sections give the same page', async () => {
    const columns = [
      {
        id: 'c1',
        type: 'row',
        layout: '1',
        bgColor: 'light',
        sectionWrapper: [{ id: 'i1', headline: 'Who we are', paragraph: text('We help.') }],
      },
    ] as NonNullable<Page['aboutSections']>;
    const doc = page({ template: 'about', heroSection: hero, breadcrumbs, aboutSections: columns });
    const context: BlockContext = { page: { doc, params: { page: 1 } } };

    const fromBlocks = await html(
      <article itemScope itemType="https://schema.org/AboutPage" className="aboutPage">
        <HeroBlock block={block('hero', hero)} context={context} />
        {columns.map((group) => (
          <ColumnSectionBlock
            key={group.id}
            block={block('columnSection', group)}
            context={context}
          />
        ))}
      </article>,
    );
    expect(fromBlocks).toBe(await html(<AboutTemplate doc={doc} />));
    expect(fromBlocks).toContain('Who we are');
    expect(fromBlocks).toContain('Car insurance');
  });

  it('legal: the legal text gives the same page', async () => {
    const fields = {
      title: 'Privacy policy',
      subtitle: 'How we use data',
      effectiveDate: '2025-05-01T00:00:00.000Z',
      content: text('We collect little.'),
    };
    const doc = page({ template: 'legal', ...fields });
    const fromBlocks = await html(
      <article className="legalPage" itemScope itemType="https://schema.org/WebPage">
        <LegalTextBlock
          block={block('legalText', fields)}
          context={{ page: { doc, params: { page: 1 } } }}
        />
      </article>,
    );
    expect(fromBlocks).toBe(await html(<LegalTemplate doc={doc} />));
    expect(fromBlocks).toContain('Last updated: February 2, 2026');
  });

  it('article: the article body renders the content groups exactly', async () => {
    const groups = [
      {
        id: 'g1',
        bgColor: 'light',
        contentSection: [
          {
            id: 'cs1',
            blockType: 'contentSection',
            anchor: 'what',
            includeTableContent: true,
            content: text('What gap covers'),
          },
        ],
      },
    ] as NonNullable<Page['contentSections']>;
    const related = { relatedMode: 'auto', relatedCardLayout: 'list' } as const;
    const doc = page({
      template: 'insurance',
      productType: 'car',
      heroSection: hero,
      contentSections: groups,
      showLastUpdatedBelowHero: true,
      ...related,
    });
    const body = await html(
      ArticleBodyBlock({
        block: block('articleBody', { groups, showLastUpdatedBelowHero: true, ...related }),
        context: { ...pageContext(doc), page: { doc, params: { page: 1 } } },
      }),
    );
    expect(body).toContain('What gap covers');
    expect(body).toContain('Article 2');
    expect(await html(ArticleTemplate({ doc }))).toContain(body);
  });

  it('knowledge hub: the hub renders the lists and grid exactly', async () => {
    const lists = [{ id: 'l1', title: 'Reviews', tag: 'reviews', layout: 'grid' }] as NonNullable<
      Page['articleListing']
    >;
    const doc = page({ template: 'blog', path: '/knowledge', articleListing: lists });
    for (const params of [{ page: 1 }, { tag: 'guides', page: 1 }]) {
      const hub = await html(
        ArticleHubBlock({
          block: block('articleHub', { lists }),
          context: { page: { doc, params } },
        }),
      );
      expect(await html(KnowledgeTemplate({ doc, params }))).toContain(hub);
      expect(hub).toContain(params.tag ? 'Source 2' : 'Reviews');
    }
  });

  it('archive: the archive renders the articles exactly, and its hero the same header', async () => {
    const doc = page({ template: 'archive', path: '/archive', heroSection: hero, breadcrumbs });
    const params = { tag: 'reviews', page: 1 };
    const context: BlockContext = { page: { doc, params } };
    const template = await html(ArchiveTemplate({ doc, params }));
    const archive = await html(
      ArticleArchiveBlock({
        block: block('articleArchive', { onlyTemplate: 'insurance', perPage: 10 }),
        context,
      }),
    );
    expect(template).toContain(archive);
    expect(archive).toContain('Source 3');
    expect(archive).not.toContain('Source 2');
    expect(template).toContain(
      await html(<HeroBlock block={block('hero', hero)} context={context} />),
    );
  });
});
