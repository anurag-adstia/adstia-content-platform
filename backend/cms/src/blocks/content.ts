import { blockDbName, fittedEnumName } from './dbName';
import type { Block, Field } from 'payload';

import { listLayout } from '../fields/layout';
import { linkField } from '../fields/link';
import {
  bgColorOptions,
  buttonVariantOptions,
  buttonWidthOptions,
  calculatorThemeOptions,
  cardsStyleOptions,
  ctaBoxLayoutOptions,
  ctaBoxVariantOptions,
  illustratedCardColorOptions,
  illustratedCardLayoutOptions,
  tableColumnTypeOptions,
  textAlignOptions,
  verticalOptions,
} from '../fields/options';
import { richText } from '../fields/richText';
import { listItemsField, zipcodeFormField } from '../fields/shared';
import { showWhen } from '../lib/showWhen';

/** Anchor id + "include in table of contents", shared by content sections. */
const anchorRow: Field = {
  type: 'row',
  fields: [
    {
      name: 'anchor',
      type: 'text',
      admin: { width: '50%', description: 'Anchor id used by the table of contents.' },
    },
    {
      name: 'includeTableContent',
      label: 'Include in table of contents',
      type: 'checkbox',
      admin: { width: '50%', style: { alignSelf: 'flex-end' } },
    },
  ],
};

export const ContentSection: Block = {
  slug: 'contentSection',
  dbName: blockDbName('content_sec'),
  interfaceName: 'ContentSectionBlock',
  labels: { singular: 'Content Section', plural: 'Content Sections' },
  fields: [anchorRow, richText({ name: 'content', blocks: 'full' })],
};

/**
 * A contentSection embedded inside rich text (Storyblok contentSection used as a richtext blok).
 * Same fields as contentSection, but its content can only embed leaf blocks. See blocks/slugs.ts.
 */
export const NestedContentSection: Block = {
  ...ContentSection,
  slug: 'nestedContentSection',
  dbName: blockDbName('nested_sec'),
  interfaceName: 'NestedContentSectionBlock',
  labels: { singular: 'Content Section (nested)', plural: 'Content Sections (nested)' },
  fields: [anchorRow, richText({ name: 'content', blocks: 'leaf' })],
};

export const Button: Block = {
  slug: 'button',
  interfaceName: 'ButtonBlock',
  fields: [
    { name: 'ButtonText', label: 'Button text', type: 'text', required: true },
    linkField({ name: 'ButtonUrl', label: 'Button URL' }),
    {
      type: 'row',
      fields: [
        { name: 'variant', type: 'select', options: buttonVariantOptions, admin: { width: '50%' } },
        {
          name: 'buttonWidth',
          type: 'select',
          options: buttonWidthOptions,
          admin: { width: '50%' },
        },
      ],
    },
  ],
};

/** The file types a File block accepts: PDFs, which browsers can show inside the page. */
export const FILE_BLOCK_MIME_TYPE = 'application/pdf';

/**
 * A PDF on the page: shown inside it with a Download button, or as a card with Open and Download.
 * The site serves the file from its own domain (frontend/web src/app/files). Lives in rich text
 * only (blocks/slugs.ts), so its data is part of the rich text's JSON.
 */
export const FileEmbed: Block = {
  slug: 'file',
  interfaceName: 'FileBlock',
  labels: { singular: 'File', plural: 'Files' },
  fields: [
    {
      name: 'file',
      label: 'PDF file',
      type: 'upload',
      relationTo: 'media',
      required: true,
      filterOptions: { mimeType: { equals: FILE_BLOCK_MIME_TYPE } },
      admin: { description: 'Choose a PDF from Assets, or upload one.' },
    },
    {
      name: 'title',
      type: 'text',
      admin: { description: "Shown above the file. Empty: the file's name." },
    },
    { name: 'description', type: 'text', admin: { description: 'One optional line under the title.' } },
    {
      type: 'row',
      fields: [
        {
          name: 'display',
          type: 'select',
          // The file stays hidden by default: Preview opens it in a new tab.
          defaultValue: 'card',
          options: [
            { label: 'Preview + Download buttons', value: 'card' },
            { label: 'Show the file in the page', value: 'preview' },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'previewHeight',
          label: 'Height in the page',
          type: 'select',
          defaultValue: 'auto',
          options: [
            { label: 'Auto', value: 'auto' },
            { label: 'Short', value: 'short' },
            { label: 'Tall', value: 'tall' },
          ],
          admin: {
            width: '50%',
            condition: showWhen({ field: 'display', from: 'siblings', notIn: ['card'] }),
          },
        },
      ],
    },
  ],
};

export const Accordion: Block = {
  slug: 'accordian', // Storyblok component name (sic)
  interfaceName: 'AccordionBlock',
  labels: { singular: 'Accordion', plural: 'Accordions' },
  fields: [
    {
      name: 'accordianItem',
      label: 'Items',
      type: 'array',
      labels: { singular: 'Item', plural: 'Items' },
      fields: [
        { name: 'Title', label: 'Title', type: 'text', required: true },
        richText({ name: 'answer', blocks: 'mid' }),
      ],
    },
  ],
};

export const Faq: Block = {
  slug: 'faq',
  interfaceName: 'FaqBlock',
  labels: { singular: 'FAQ', plural: 'FAQs' },
  fields: [
    {
      name: 'faqItem',
      label: 'Questions',
      type: 'array',
      labels: { singular: 'Question', plural: 'Questions' },
      fields: [{ name: 'question', type: 'text', required: true }, richText({ name: 'answer' })],
    },
  ],
};

export const CardsWrapper: Block = {
  slug: 'cardsWrapper',
  dbName: blockDbName('cards'),
  interfaceName: 'CardsWrapperBlock',
  labels: { singular: 'Cards', plural: 'Cards' },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'cardsStyle', type: 'select', options: cardsStyleOptions, admin: { width: '34%' } },
        { name: 'bgColor', type: 'select', options: bgColorOptions, admin: { width: '33%' } },
        { name: 'textAlign', type: 'select', options: textAlignOptions, admin: { width: '33%' } },
      ],
    },
    listLayout({
      columnsDescription: 'Default: 2 on tablets, 4 on wide screens.',
      enumNames: { gap: fittedEnumName('gap'), align: fittedEnumName('items_align') },
    }),
    {
      name: 'cards',
      type: 'array',
      labels: { singular: 'Card', plural: 'Cards' },
      fields: [
        { name: 'title', type: 'text' },
        { name: 'highlight', type: 'text' },
        { name: 'icon', type: 'upload', relationTo: 'media' },
        richText({ name: 'paragraph', blocks: 'leaf' }),
      ],
    },
  ],
};

export const CtaBox: Block = {
  slug: 'ctaBox',
  interfaceName: 'CtaBoxBlock',
  labels: { singular: 'CTA Box', plural: 'CTA Boxes' },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'variant', type: 'select', options: ctaBoxVariantOptions, admin: { width: '50%' } },
        {
          name: 'ctaLayout',
          type: 'select',
          options: ctaBoxLayoutOptions,
          admin: { width: '50%' },
        },
      ],
    },
    { name: 'customHeading', type: 'text' },
    { name: 'customSubheading', type: 'textarea' },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'logos', type: 'upload', relationTo: 'media', hasMany: true },
    zipcodeFormField('form'),
    { name: 'button', type: 'blocks', blocks: [], blockReferences: ['button'] },
    {
      name: 'trustItems',
      type: 'array',
      labels: { singular: 'Trust item', plural: 'Trust items' },
      fields: [
        { name: 'icon', type: 'upload', relationTo: 'media' },
        { name: 'text', type: 'text' },
      ],
    },
  ],
};

export const IllustratedCard: Block = {
  slug: 'illustratedCard',
  dbName: blockDbName('illus_card'),
  interfaceName: 'IllustratedCardBlock',
  labels: { singular: 'Illustrated Cards', plural: 'Illustrated Cards' },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'cardLayout',
          type: 'select',
          options: illustratedCardLayoutOptions,
          admin: { width: '50%' },
        },
        {
          name: 'cardColor',
          type: 'select',
          options: illustratedCardColorOptions,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'illustratedCardItem',
      label: 'Items',
      type: 'array',
      labels: { singular: 'Item', plural: 'Items' },
      fields: [
        { name: 'title', type: 'text' },
        { name: 'icon', type: 'upload', relationTo: 'media' },
        richText({ name: 'paragraph' }),
      ],
    },
  ],
};

export const LogoCarousel: Block = {
  slug: 'logoCarousel',
  dbName: blockDbName('logos'),
  interfaceName: 'LogoCarouselBlock',
  labels: { singular: 'Logo Carousel', plural: 'Logo Carousels' },
  fields: [
    { name: 'vertical', type: 'select', options: verticalOptions },
    {
      name: 'logoCarouselItem',
      label: 'Logos',
      type: 'array',
      labels: { singular: 'Logo', plural: 'Logos' },
      fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
    },
  ],
};

export const ProsCons: Block = {
  slug: 'prosconsBlok',
  dbName: blockDbName('pros_cons'),
  interfaceName: 'ProsConsBlock',
  labels: { singular: 'Pros & Cons', plural: 'Pros & Cons' },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'prosTitle', type: 'text', defaultValue: 'Pros', admin: { width: '50%' } },
        { name: 'consTitle', type: 'text', defaultValue: 'Cons', admin: { width: '50%' } },
      ],
    },
    listItemsField('pros'),
    listItemsField('cons'),
  ],
};

export const QuickFacts: Block = {
  slug: 'quickFacts',
  dbName: blockDbName('quick_facts'),
  interfaceName: 'QuickFactsBlock',
  labels: { singular: 'Quick Facts', plural: 'Quick Facts' },
  fields: [
    { name: 'title', type: 'text' },
    { name: 'ariaLabel', type: 'text' },
    { name: 'excludeFromFeed', type: 'checkbox' },
    richText({ name: 'items' }),
  ],
};

export const SimpleTable: Block = {
  slug: 'simpleTable',
  dbName: blockDbName('table'),
  interfaceName: 'SimpleTableBlock',
  labels: { singular: 'Table', plural: 'Tables' },
  fields: [
    { name: 'title', type: 'text' },
    richText({ name: 'description' }),
    {
      // Storyblok's native table field: { thead: [{ value }], tbody: [{ body: [{ value }] }] }
      name: 'table_data',
      label: 'Table',
      type: 'group',
      fields: [
        {
          name: 'thead',
          label: 'Header cells',
          type: 'array',
          labels: { singular: 'Header cell', plural: 'Header cells' },
          fields: [{ name: 'value', type: 'text' }],
        },
        {
          name: 'tbody',
          label: 'Rows',
          type: 'array',
          labels: { singular: 'Row', plural: 'Rows' },
          fields: [
            {
              name: 'body',
              label: 'Cells',
              type: 'array',
              labels: { singular: 'Cell', plural: 'Cells' },
              fields: [{ name: 'value', type: 'textarea' }],
            },
          ],
        },
      ],
    },
    {
      // Structured "comparison" variant (tableColumn / tableRow components in Storyblok). The
      // site has never shown it, so it is hidden from editors; imported data is kept (§28).
      type: 'collapsible',
      label: 'Comparison columns & rows',
      admin: { initCollapsed: true, hidden: true },
      fields: [
        {
          name: 'columns',
          type: 'array',
          fields: [
            { name: 'columnTitle', type: 'text' },
            { name: 'columnType', type: 'select', options: tableColumnTypeOptions },
          ],
        },
        {
          name: 'rows',
          type: 'array',
          fields: [
            { name: 'rowLabel', type: 'text' },
            { name: 'Badge', label: 'Badge', type: 'text' },
            linkField({ name: 'Link', label: 'Link' }),
            { name: 'valueOne', type: 'text' },
            { name: 'valueTwo', type: 'text' },
            { name: 'valueThree', type: 'text' },
            { name: 'valueFour', type: 'text' },
            { name: 'valueFive', type: 'text' },
            { name: 'valueSix', type: 'text' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        // Never read by the site (rows are always striped): hidden from editors (§28).
        { name: 'highlightEven', type: 'checkbox', admin: { width: '50%', hidden: true } },
        { name: 'variation', type: 'text', admin: { width: '50%', hidden: true } },
      ],
    },
    { name: 'footnote', type: 'textarea' },
  ],
};

export const Sources: Block = {
  slug: 'sources',
  interfaceName: 'SourcesBlock',
  labels: { singular: 'Sources', plural: 'Sources' },
  fields: [
    { name: 'title', type: 'text', defaultValue: 'Sources' },
    { name: 'hideAuthor', type: 'checkbox' },
    richText({ name: 'content' }),
  ],
};

export const Tabs: Block = {
  slug: 'tabs',
  interfaceName: 'TabsBlock',
  labels: { singular: 'Tabs', plural: 'Tabs' },
  fields: [
    {
      name: 'defaultTab',
      type: 'number',
      min: 1,
      admin: { description: 'Which tab is open when the page loads: 1 is the first. Default: 1.' },
    },
    {
      name: 'items',
      type: 'array',
      labels: { singular: 'Tab', plural: 'Tabs' },
      fields: [
        { name: 'label', type: 'text', required: true },
        richText({ name: 'content', blocks: 'leaf' }),
      ],
    },
  ],
};

export const InsuranceCalculator: Block = {
  slug: 'insuranceCalculator',
  dbName: blockDbName('calculator'),
  interfaceName: 'InsuranceCalculatorBlock',
  labels: { singular: 'Insurance Calculator', plural: 'Insurance Calculators' },
  fields: [
    { name: 'title', type: 'text' },
    { name: 'subtitle', type: 'text' },
    {
      type: 'row',
      fields: [
        { name: 'vertical', type: 'select', options: verticalOptions, admin: { width: '50%' } },
        {
          name: 'theme',
          type: 'select',
          options: calculatorThemeOptions,
          admin: { width: '50%' },
        },
      ],
    },
    { name: 'showChart', type: 'checkbox' },
    { name: 'ctaText', type: 'text' },
    linkField({ name: 'ctaUrl', label: 'CTA URL' }),
    { name: 'carrierLogos', type: 'upload', relationTo: 'media', hasMany: true },
  ],
};
