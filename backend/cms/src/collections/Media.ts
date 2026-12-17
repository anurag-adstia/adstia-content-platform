import type { CollectionConfig } from 'payload';

import { anyone, contentAccess } from '../access/roles';
import { legacyIdField } from '../fields/page';
import { ADMIN_GROUPS } from './groups';
import { liveEvents, siteOfField } from '../hooks/outbox';

/** A replaced or deleted file changes the pages using it (new uploads change nothing yet). */
const mediaEvents = liveEvents('media.changed', siteOfField, { onCreate: false });

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media', plural: 'Media' },
  admin: {
    group: ADMIN_GROUPS.content,
    description: 'Images and files used on the site.',
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'alt', 'mimeType', 'updatedAt'],
    listSearchableFields: ['filename', 'alt', 'title'],
    pagination: { defaultLimit: 50 },
  },
  hooks: {
    afterChange: [mediaEvents.afterChange],
    afterDelete: [mediaEvents.afterDelete],
  },
  access: {
    read: anyone,
    ...contentAccess,
  },
  upload: {
    mimeTypes: ['image/*', 'application/pdf'],
    focalPoint: true,
    displayPreview: true,
  },
  fields: [
    {
      name: 'alt',
      label: 'Alt text',
      type: 'text',
      // Required for new uploads. The migration sets `context.migration`: many legacy assets
      // have no alt text and must still import.
      validate: (
        value: unknown,
        { req, data }: { req: { context?: Record<string, unknown> }; data?: { mimeType?: unknown } },
      ) =>
        req.context?.migration || (typeof value === 'string' && value.trim())
          ? true
          : data?.mimeType === 'application/pdf'
            ? 'Describe the file, e.g. "2025 Medicare plan guide".'
            : 'Describe the image for screen readers and search engines.',
      admin: {
        description:
          'Images: what it shows, e.g. "GEICO logo" (not "image of…"). PDFs: what the file is.',
      },
    },
    { name: 'title', type: 'text', admin: { description: 'Optional tooltip text.' } },
    legacyIdField,
  ],
};
