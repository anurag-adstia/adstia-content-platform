import type { AdminViewServerProps } from 'payload';
import { notFound } from 'next/navigation';

import { DocumentTitle } from '@/studio/components/DocumentTitle';
import { Editor } from '@/studio/components/editor/Editor';
import {
  GeneralSettings,
  MembersSettings,
  RedirectsSettings,
  SettingsView,
} from '@/studio/components/settings/SettingsView';
import { SiteFrame } from '@/studio/components/shell/SiteFrame';
import {
  AiKnowledgeSettings,
  type AiDocumentRow,
} from '@/studio/components/settings/AiKnowledgeSettings';
import { siteKnowledge } from '@/studio/lib/ai/knowledge-server';
import { aiEnabled } from '@/studio/lib/ai/provider';
import { schemaFor } from '@/studio/lib/docRef';
import type { PreviewResult } from '@/studio/lib/preview';
import { collectReferences } from '@/studio/lib/references';
import { lookupReferences } from '@/studio/lib/references-server';
import { studioSegments } from '@/studio/lib/route';
import { getSchema } from '@/studio/lib/schema-server';
import { mayOpenSettings, SECTION_LABELS, sectionOf, settingsHref } from '@/studio/lib/settings';
import { requireSite } from '@/studio/lib/site-server';

const NO_PREVIEW: PreviewResult = { ok: false, reason: 'not-found' };

/** A site's Settings (studio-editor-in-content.md §8): site admins and super-admins only. */
export async function SettingsPage(props: AdminViewServerProps) {
  const [, slug, , ...rest] = studioSegments(props);
  const section = slug ? sectionOf(rest) : null;
  if (!slug || !section) notFound();
  const { cms, site, user } = await requireSite(slug, settingsHref(slug, section));
  if (!mayOpenSettings(site.role)) notFound();
  // AI knowledge (studio-ai-knowledge.md §7): only while the studio's AI is on.
  if (section === 'ai' && !aiEnabled()) notFound();
  const superAdmin = site.role === 'super-admin';
  const title = `${site.name} · ${SECTION_LABELS[section]}`;

  if (section === 'site') {
    // The site's settings document, in the studio's editor (form view, like an author).
    const id = await cms.siteSettingsId(site.id);
    const ref = { collection: 'site-settings' as const, id: id ?? 0 };
    const [doc, fullSchema] = await Promise.all([id ? cms.page(ref) : null, getSchema(cms)]);
    if (!id || !doc) notFound();
    const schema = schemaFor(fullSchema, 'site-settings');
    const values = doc as unknown as Record<string, unknown>;
    const [references, live] = await Promise.all([
      lookupReferences(cms, schema, collectReferences(schema, values)),
      cms.livePage(ref),
    ]);
    return (
      <SiteFrame site={site} user={user} compact>
        <DocumentTitle title={title} />
        <Editor
          key={`site-settings:${id}`}
          pageId={id}
          collection="site-settings"
          superAdmin={superAdmin}
          site={{ id: site.id, slug: site.slug, name: site.name, domain: site.domain }}
          doc={values}
          live={{ status: String(live?._status ?? 'draft'), path: null }}
          schema={schema}
          preview={NO_PREVIEW}
          references={references}
          folders={[]}
          place={{
            crumbs: [{ name: 'Settings', href: settingsHref(site.slug) }],
            title: SECTION_LABELS.site,
            closeHref: settingsHref(site.slug),
          }}
        />
      </SiteFrame>
    );
  }

  const content =
    section === 'general' ? (
      await (async () => {
        const record = await cms.siteRecord(site.id);
        if (!record) notFound();
        return <GeneralSettings key={record.slug} site={record} superAdmin={superAdmin} />;
      })()
    ) : section === 'ai' ? (
      await (async () => {
        const [knowledge, folders, pages, documents] = await Promise.all([
          siteKnowledge(cms, site.id),
          cms.findDocuments('folders', {
            where: { site: { equals: site.id } },
            select: ['name', 'path'],
            sort: 'path',
            limit: 1000,
          }),
          // Example pages (§4.3): pages of the article types AI writes (dynamic-pages.md §7).
          cms.findDocuments('pages', {
            where: {
              and: [{ site: { equals: site.id } }, { 'pageType.article': { equals: true } }],
            },
            select: ['name', 'path', 'isTemplate'],
            sort: 'name',
            limit: 2000,
          }),
          // Reference documents (§3.3); their extracted chunks stay on the server.
          cms.findDocuments('ai-documents', {
            where: { site: { equals: site.id } },
            select: ['title', 'filename', 'status', 'pages', 'characters', 'preview'],
            sort: 'title',
            limit: 500,
          }),
        ]);
        return (
          <AiKnowledgeSettings
            siteId={site.id}
            writingGuide={knowledge.writingGuide}
            writingGuideHref={settingsHref(site.slug, 'site')}
            topics={knowledge.guides}
            folders={folders.map((folder) => ({
              id: Number(folder.id),
              name: String(folder.name),
              path: String(folder.path ?? ''),
            }))}
            pages={pages.map((page) => ({
              id: Number(page.id),
              name: String(page.name ?? ''),
              path: String(page.path ?? ''),
            }))}
            templates={pages
              .filter((page) => page.isTemplate === true)
              .map((page) => ({
                id: Number(page.id),
                name: String(page.name ?? ''),
                path: String(page.path ?? ''),
              }))}
            documents={documents.map((doc) => ({
              id: Number(doc.id),
              title: String(doc.title || doc.filename || `Document ${doc.id}`),
              status: (doc.status as AiDocumentRow['status']) ?? 'failed',
              pages: Number(doc.pages ?? 0),
              characters: Number(doc.characters ?? 0),
              preview: String(doc.preview ?? ''),
            }))}
          />
        );
      })()
    ) : section === 'members' ? (
      await (async () => {
        const members = await cms.members(site.id);
        if (!members) notFound();
        return <MembersSettings members={members} superAdmin={superAdmin} />;
      })()
    ) : (
      <RedirectsSettings redirects={await cms.redirects(site.id)} />
    );

  return (
    <SiteFrame site={site} user={user}>
      <DocumentTitle title={title} />
      <SettingsView siteSlug={site.slug} section={section} hidden={aiEnabled() ? [] : ['ai']}>
        {content}
      </SettingsView>
    </SiteFrame>
  );
}
