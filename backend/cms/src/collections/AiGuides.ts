import type { CollectionConfig, FilterOptions } from 'payload';

import { siteAdminAccess, siteMember, studioOnly } from '../access/roles';
import { ADMIN_GROUPS } from './groups';

export const AI_GUIDE_INSTRUCTIONS_MAX = 8000;
export const AI_GUIDE_EXAMPLES_MAX = 3;

/** Only the guide's own site's documents can be picked. */
export const sameSite: FilterOptions = ({ data }) =>
  data?.site
    ? { site: { equals: typeof data.site === 'object' ? data.site.id : data.site } }
    : true;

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
