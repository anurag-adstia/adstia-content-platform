import { APIError, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload';

import { siteAdminAccess, siteMember, studioOnly } from '../access/roles';
import { DOCUMENT_TYPES, extractDocument, MAX_DOCUMENT_BYTES } from '../lib/documentText';
import { ADMIN_GROUPS } from './groups';

/**
 * Reads the text of a newly uploaded (or replaced) file into the document: its chunks, pages,
 * characters and a status. A file whose text cannot be read is kept, marked Failed.
 */
const readText: CollectionBeforeChangeHook = async ({ data, req }) => {
  const file = req.file;
  if (!file?.data) return data;
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new APIError('The file is larger than 20 MB.', 413, undefined, true);
  }
  if (!data.title && file.name) data.title = file.name.replace(/\.[a-z0-9]+$/i, '');
  try {
    const extracted = await extractDocument(file.data, file.mimetype);
    return {
      ...data,
      status: extracted.status,
      pages: extracted.pages,
      characters: extracted.characters,
      chunks: extracted.chunks,
      preview: extracted.chunks[0]?.text.slice(0, 600) ?? '',
    };
  } catch (error) {
    req.payload.logger.warn({ err: error, msg: 'ai-documents: text could not be read' });
    return { ...data, status: 'failed', pages: 0, characters: 0, chunks: [], preview: '' };
  }
};

/**
 * Reference documents for the studio's AI (studio-ai-knowledge.md §3.3): PDFs and text files
 * whose text the AI may draw facts from, linked to AI topics. Never public: only the site's
 * members can read them; site-admins upload and delete.
 */
export const AiDocuments: CollectionConfig = {
  slug: 'ai-documents',
  labels: { singular: 'AI document', plural: 'AI documents' },
  admin: {
    useAsTitle: 'title',
    group: ADMIN_GROUPS.content,
    hidden: studioOnly,
    defaultColumns: ['title', 'status', 'pages', 'updatedAt'],
  },
  access: { read: siteMember, ...siteAdminAccess },
  // Stored like media: S3 when configured, else backend/cms/ai-documents.
  upload: { mimeTypes: [...DOCUMENT_TYPES] },
  hooks: { beforeChange: [readText] },
  fields: [
    { name: 'title', type: 'text', maxLength: 200 },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'ready',
      options: [
        { label: 'Ready', value: 'ready' },
        { label: 'No text found (scanned?)', value: 'no-text' },
        { label: 'Failed', value: 'failed' },
      ],
      admin: { readOnly: true },
    },
    { name: 'pages', type: 'number', admin: { readOnly: true } },
    { name: 'characters', type: 'number', admin: { readOnly: true } },
    { name: 'preview', type: 'textarea', admin: { readOnly: true } },
    // The text, in chunks with their page: what the AI is sent (§4.4).
    { name: 'chunks', type: 'json', admin: { hidden: true } },
  ],
};
