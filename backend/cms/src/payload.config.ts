import { postgresAdapter } from '@payloadcms/db-postgres';
import { multiTenantPlugin } from '@payloadcms/plugin-multi-tenant';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { s3Storage } from '@payloadcms/storage-s3';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildConfig } from 'payload';
import sharp from 'sharp';

import { isSuperAdminUser, SITE_ROLE_OPTIONS, superAdminField } from './access/roles';
import { withStatusBadges } from './admin/withStatusBadges';
import { blocks } from './blocks';
import { Activity } from './collections/Activity';
import { Authors } from './collections/Authors';
import { Folders } from './collections/Folders';
import { Media } from './collections/Media';
import { Pages } from './collections/Pages';
import { PageTypes } from './collections/PageTypes';
import { Redirects } from './collections/Redirects';
import { SavedSections } from './collections/SavedSections';
import { AiDocuments } from './collections/AiDocuments';
import { AiGuides } from './collections/AiGuides';
import { Sites } from './collections/Sites';
import { SiteSettings } from './collections/SiteSettings';
import { Users } from './collections/Users';
import { aiFileEndpoints } from './endpoints/aiFiles';
import { studioEndpoints } from './endpoints/studio';
import { env } from './env';
import { migrations } from './migrations';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default withStatusBadges(
  buildConfig({
    serverURL: env.CMS_PUBLIC_URL,
    secret: env.PAYLOAD_SECRET,
    cors: env.CORS_ORIGINS,
    csrf: env.CORS_ORIGINS,
    admin: {
      user: Users.slug,
      importMap: { baseDir: path.resolve(dirname) },
      meta: { titleSuffix: ' · Adstia CMS' },
      components: {
        // The studio's mark on Payload's own screens (login, header).
        graphics: {
          Logo: '/admin/Brand#BrandLogo',
          Icon: '/admin/Brand#BrandIcon',
        },
        // "Studio" at the top of Payload's sidebar (studio-in-admin.md §1).
        beforeNavLinks: ['/studio/components/StudioNavLink#StudioNavLink'],
        // The studio (docs/architecture/studio-in-admin.md): full-screen views of their own, which
        // Payload renders without its sidebar and header.
        views: {
          studioSites: {
            Component: '/studio/views/SitesPage#SitesPage',
            path: '/studio',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioDashboard: {
            Component: '/studio/views/DashboardPage#DashboardPage',
            path: '/studio/sites/:slug',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioContent: {
            Component: '/studio/views/ContentPage#ContentPage',
            // Any folder depth: /studio/sites/a/content, …/content/car-insurance/types.
            path: '/studio/sites/:slug/content/:folder*',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioBlocks: {
            Component: '/studio/views/BlockLibraryPage#BlockLibraryPage',
            path: '/studio/sites/:slug/blocks',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioAssets: {
            Component: '/studio/views/AssetsPage#AssetsPage',
            path: '/studio/sites/:slug/assets',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioSettings: {
            Component: '/studio/views/SettingsPage#SettingsPage',
            // Settings, and its sections: …/settings/members.
            path: '/studio/sites/:slug/settings/:section*',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioEditor: {
            Component: '/studio/views/EditorPage#EditorPage',
            path: '/studio/sites/:slug/pages/:id',
            exact: true,
            meta: { title: 'Studio' },
          },
          studioPage: {
            Component: '/studio/views/PageAddress#PageAddress',
            path: '/studio/pages/:id',
            exact: true,
            meta: { title: 'Studio' },
          },
        },
      },
    },
    collections: [
      Pages,
      PageTypes,
      Folders,
      Authors,
      Media,
      SavedSections,
      AiGuides,
      AiDocuments,
      SiteSettings,
      Redirects,
      Sites,
      Users,
      Activity,
    ],
    // Registered once and referenced by slug (blockReferences): keeps the admin fast and lets
    // blocks nest (contentSection inside an accordion inside a contentSection).
    blocks,
    editor: lexicalEditor(),
    endpoints: [...studioEndpoints, ...aiFileEndpoints],
    // Scheduled publish (design §8.2): Payload queues a job per schedule, and this server's
    // background loop (src/background) runs due jobs every minute. Publishing then goes through
    // the normal hooks, so the outbox revalidates the site. The REST runner stays super-admin only.
    jobs: {
      access: { run: ({ req }) => isSuperAdminUser(req.user) },
      tasks: [],
    },
    // REST only (design decision D8).
    graphQL: { disable: true },
    db: postgresAdapter({
      pool: { connectionString: env.DATABASE_URL },
      // Payload owns schema "payload"; the outbox (@adstia/ops) owns schema "ops".
      schemaName: 'payload',
      // Schema changes go through committed migrations only, never dev auto-push.
      push: false,
      migrationDir: path.resolve(dirname, 'migrations'),
      prodMigrations: migrations,
    }),
    plugins: [
      multiTenantPlugin({
        tenantsSlug: 'sites',
        tenantField: {
          name: 'site',
          // Moving a document to another site is a super-admin action.
          access: { update: superAdminField },
        },
        tenantsArrayField: {
          includeDefaultField: true,
          arrayFieldName: 'sites',
          arrayTenantFieldName: 'site',
          arrayFieldAccess: { create: superAdminField, update: superAdminField },
          rowFields: [
            {
              name: 'role',
              type: 'select',
              required: true,
              defaultValue: 'editor',
              options: SITE_ROLE_OPTIONS,
            },
          ],
        },
        userHasAccessToAllTenants: (user) => isSuperAdminUser(user),
        collections: {
          pages: {},
          'page-types': {},
          folders: {},
          authors: {},
          media: {},
          redirects: {},
          activity: {},
          'saved-sections': {},
          'ai-guides': {},
          'ai-documents': {},
          'site-settings': { isGlobal: true },
        },
        i18n: {
          translations: {
            en: {
              'nav-tenantSelector-label': 'Site',
              'assign-tenant-button-label': 'Move to another site',
              'field-assignedTenant-label': 'Site',
            },
          },
        },
      }),
      // Media goes to S3 when a bucket is configured; otherwise to backend/cms/media (local dev).
      s3Storage({
        enabled: Boolean(env.S3_BUCKET),
        collections: { media: true, 'ai-documents': true },
        bucket: env.S3_BUCKET ?? '',
        config: {
          region: env.S3_REGION,
          endpoint: env.S3_ENDPOINT,
          forcePathStyle: Boolean(env.S3_ENDPOINT),
          credentials:
            env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
              ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
              : undefined,
        },
      }),
    ],
    sharp,
    typescript: {
      // Shared with the frontend through @adstia/types. The `declare module 'payload'`
      // augmentation lives in src/payload-generated.d.ts so the frontend doesn't need payload.
      outputFile: path.resolve(dirname, '../../../packages/types/src/payload-types.ts'),
      declare: false,
    },
    telemetry: false,
  }),
);
