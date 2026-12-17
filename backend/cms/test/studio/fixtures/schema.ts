import type { StudioField, StudioSchema } from '@adstia/sdk';

/** A small schema with the shapes of the real one (backend/cms Pages and blocks). */
const richText = (name: string, blocks: string[]): StudioField => ({
  type: 'richText',
  name,
  blocks,
});

export const schema: StudioSchema = {
  version: 'test',
  siteSettings: [],
  authors: [
    { type: 'text', name: 'name', required: true },
    { type: 'text', name: 'jobTitle' },
  ],
  collections: {
    authors: {
      slug: 'authors',
      labels: { singular: 'Author', plural: 'Authors' },
      useAsTitle: 'name',
      upload: false,
      siteScoped: true,
    },
    media: {
      slug: 'media',
      labels: { singular: 'Media', plural: 'Media' },
      useAsTitle: 'filename',
      upload: true,
      siteScoped: true,
    },
  },
  pages: [
    { type: 'relationship', name: 'site', hidden: true, system: 'set by the studio' },
    { type: 'text', name: 'name', label: 'Name', required: true },
    {
      type: 'select',
      name: 'template',
      position: 'sidebar',
      options: [
        { label: 'Home', value: 'home' },
        { label: 'Insurance', value: 'insurance' },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            {
              type: 'group',
              name: 'heroSection',
              label: 'Hero',
              showWhen: { field: 'template', in: ['insurance'] },
              fields: [{ type: 'text', name: 'heading' }],
            },
            {
              type: 'blocks',
              name: 'sections',
              blocks: ['homeHeroSection', 'pageSection'],
              showWhen: { field: 'template', in: ['home'] },
            },
            {
              type: 'array',
              name: 'contentSections',
              labels: { singular: 'Section group', plural: 'Section groups' },
              fields: [
                { type: 'text', name: 'title' },
                { type: 'blocks', name: 'blocks', blocks: ['tabs'] },
              ],
            },
          ],
        },
        {
          name: 'seo',
          label: 'SEO',
          fields: [{ type: 'text', name: 'metaTitle' }],
        },
      ],
    },
  ],
  blocks: {
    homeHeroSection: {
      slug: 'homeHeroSection',
      labels: { singular: 'Home hero', plural: 'Home heroes' },
      fields: [{ type: 'text', name: 'heading' }],
    },
    pageSection: {
      slug: 'pageSection',
      labels: { singular: 'Page section', plural: 'Page sections' },
      fields: [
        {
          type: 'row',
          fields: [{ type: 'text', name: 'title' }],
        },
        { type: 'blocks', name: 'innerSection', blocks: ['logoCarousel', 'tabs'] },
      ],
    },
    logoCarousel: {
      slug: 'logoCarousel',
      labels: { singular: 'Logo carousel', plural: 'Logo carousels' },
      fields: [{ type: 'select', name: 'vertical', options: [{ label: 'Auto', value: 'auto' }] }],
    },
    tabs: {
      slug: 'tabs',
      labels: { singular: 'Tabs', plural: 'Tabs' },
      fields: [
        {
          type: 'array',
          name: 'items',
          fields: [{ type: 'text', name: 'label' }, richText('content', ['logoCarousel'])],
        },
      ],
    },
  },
};

const paragraph = (text: string) => ({
  type: 'paragraph',
  children: [{ type: 'text', text }],
});

export const homeDoc = () => ({
  id: 1,
  name: 'Home',
  template: 'home',
  seo: { metaTitle: 'Compare' },
  sections: [
    { id: 's0', blockType: 'homeHeroSection', heading: 'Compare insurance' },
    {
      id: 's1',
      blockType: 'pageSection',
      title: 'Why us',
      innerSection: [
        { id: 'i0', blockType: 'logoCarousel', vertical: 'auto' },
        {
          id: 'i1',
          blockType: 'tabs',
          items: [
            {
              id: 't0',
              label: 'First',
              content: {
                root: {
                  type: 'root',
                  children: [
                    paragraph('Before the block.'),
                    { type: 'block', fields: { id: 'emb', blockType: 'logoCarousel' } },
                    paragraph('After.'),
                  ],
                },
              },
            },
          ],
        },
      ],
    },
  ],
  contentSections: [{ id: 'c0', title: 'Basics', blocks: [] }],
});
