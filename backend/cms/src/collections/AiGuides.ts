import type { CollectionConfig, FilterOptions, Where } from 'payload';

import { siteAdminAccess, siteMember, studioOnly } from '../access/roles';
import { ADMIN_GROUPS } from './groups';

export const AI_GUIDE_INSTRUCTIONS_MAX = 8000;
export const AI_GUIDE_EXAMPLES_MAX = 3;

/** The site id a document is being edited for, if known. */
const siteOf = (data: { site?: unknown } | undefined): unknown =>
  data?.site && typeof data.site === 'object' ? (data.site as { id?: unknown }).id : data?.site;

/** Only the guide's own site's documents can be picked. */
export const sameSite: FilterOptions = ({ data }) => {
  const site = siteOf(data);
  return site ? { site: { equals: site } } : true;
};

/** A page marked "Use as a template", of the guide's site. */
const siteTemplate: FilterOptions = ({ data }) => {
  const site = siteOf(data);
  const isTemplate: Where = { isTemplate: { equals: true } };
  return site ? { and: [{ site: { equals: site } }, isTemplate] } : isTemplate;
};

/**
 * AI topic guides (studio-ai-knowledge.md §3.2): what the AI should know when it writes a page
 * of one insurance type (Car insurance, Pet insurance…). Sent with every AI request for a page
 * of that topic. Site-admins edit them in the studio (Settings → AI knowledge); editors use them.
 */
export const AiGuides: CollectionConfig = {
  slug: 'ai-guides',
  labels: { singular: 'AI topic', plural: 'AI topics' },
  admin: {
    useAsTitle: 'name',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    defaultColumns: ['name', 'folders', 'updatedAt'],
  },
  access: { read: siteMember, ...siteAdminAccess },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 80 },
    {
      name: 'instructions',
      type: 'textarea',
      maxLength: AI_GUIDE_INSTRUCTIONS_MAX,
      admin: {
        rows: 14,
        description:
          'What pages on this topic must cover, key facts, wording to use or avoid, required disclaimers.',
      },
    },
    {
      name: 'folders',
      type: 'relationship',
      relationTo: 'folders',
      hasMany: true,
      filterOptions: sameSite,
      admin: {
        description: 'Pages in these folders (and their sub-folders) use this topic automatically.',
      },
    },
    {
      name: 'template',
      label: 'Template',
      type: 'relationship',
      relationTo: 'pages',
      filterOptions: siteTemplate,
      admin: {
        description:
          'New AI pages on this topic start as a copy of this template: same blocks and layout, with the text rewritten for the new page.',
      },
    },
    {
      name: 'documents',
      label: 'Documents',
      type: 'relationship',
      relationTo: 'ai-documents',
      hasMany: true,
      filterOptions: sameSite,
      admin: {
        description: 'PDFs and text files the AI may take facts from (Settings → AI knowledge).',
      },
    },
    {
      name: 'examples',
      label: 'Example pages',
      type: 'relationship',
      relationTo: 'pages',
      hasMany: true,
      maxRows: AI_GUIDE_EXAMPLES_MAX,
      filterOptions: sameSite,
      admin: {
        description:
          'Up to 3 of your best pages on this topic. The AI follows their tone, depth and structure (it does not copy them).',
      },
    },
  ],
};
