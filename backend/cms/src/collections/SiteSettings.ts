import { validateHeadCode } from '@adstia/sdk/head-code';
import type { ArrayField, CollectionConfig } from 'payload';

import { siteAdminAccess } from '../access/roles';
import { linkField } from '../fields/link';
import { richText } from '../fields/richText';
import { listItemsField } from '../fields/shared';
import { validateRobotsTxt } from '../lib/robotsTxt';
import { ADMIN_GROUPS } from './groups';
import { siteSettingsChangeEvent, snapshotLiveRow } from '../hooks/outbox';

const navLinksField = (name: string, label?: string, dbName?: string): ArrayField => ({
  name,
  label,
  type: 'array',
  dbName,
  labels: { singular: 'Link', plural: 'Links' },
  fields: [{ name: 'label', type: 'text', required: true }, linkField({ name: 'link' })],
});

const menuColumnsField = (name: string, label: string, dbName: string): ArrayField => ({
  name,
  label,
  type: 'array',
  dbName,
  labels: { singular: 'Column', plural: 'Columns' },
  fields: [{ name: 'heading', type: 'text' }, navLinksField('links', undefined, `${dbName}_links`)],
});

/**
 * One document per site (the plugin's `isGlobal` mode): navigation, organization schema and
 * tracking. Replaces the legacy SiteNavigation and SiteSchema globals.
 */
export const SiteSettings: CollectionConfig = {
  slug: 'site-settings',
  labels: { singular: 'Site settings', plural: 'Site settings' },
  admin: {
    useAsTitle: 'id',
    group: ADMIN_GROUPS.site,
    description: 'Navigation, organization details and tracking for the selected site.',
  },
  hooks: {
    beforeChange: [snapshotLiveRow('site-settings')],
    afterChange: [siteSettingsChangeEvent],
  },
  access: {
    read: () => true,
    ...siteAdminAccess,
  },
  versions: { drafts: { autosave: false }, maxPerDoc: 50 },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Navigation',
          fields: [
            { name: 'logo', type: 'upload', relationTo: 'media' },
            {
              name: 'mainMenu',
              type: 'array',
              dbName: 'nav_menu',
              labels: { singular: 'Menu item', plural: 'Menu items' },
              fields: [
                { name: 'label', type: 'text', required: true },
                linkField({ name: 'link' }),
                {
                  name: 'megaMenu',
                  type: 'array',
                  dbName: 'nav_mega',
                  maxRows: 1,
                  labels: { singular: 'Mega menu', plural: 'Mega menu' },
                  fields: [
                    menuColumnsField('Columns', 'Columns', 'nav_mega_cols'),
                    {
                      name: 'promo',
                      type: 'array',
                      dbName: 'nav_mega_promo',
                      labels: { singular: 'Promo', plural: 'Promos' },
                      fields: [
                        { name: 'title', type: 'text' },
                        { name: 'description', type: 'textarea' },
                        { name: 'image', type: 'upload', relationTo: 'media' },
                        { name: 'ctaText', type: 'text' },
                        linkField({ name: 'ctaLink', label: 'CTA link' }),
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: 'mainFooter',
              label: 'Footer',
              type: 'group',
              fields: [
                { name: 'logo', type: 'upload', relationTo: 'media' },
                menuColumnsField('footerItemBlocks', 'Footer columns', 'nav_footer_cols'),
                navLinksField('footerLegalMenu', 'Legal menu', 'nav_footer_legal'),
                richText({ name: 'footerDisclaimer' }),
              ],
            },
          ],
        },
        {
          name: 'organization',
          label: 'Organization',
          description: 'Published as Organization structured data (JSON-LD) for search engines.',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', admin: { width: '50%' } },
                { name: 'legalName', type: 'text', admin: { width: '50%' } },
              ],
            },
            { name: 'url', type: 'text' },
            { name: 'description', type: 'textarea' },
            { name: 'logo', type: 'upload', relationTo: 'media' },
            { name: 'foundingDate', type: 'text', admin: { description: 'Year, e.g. 2025' } },
            {
              type: 'collapsible',
              label: 'Address',
              fields: [
                { name: 'streetAddress', type: 'text' },
                {
                  type: 'row',
                  fields: [
                    { name: 'addressLocality', type: 'text', admin: { width: '25%' } },
                    { name: 'addressRegion', type: 'text', admin: { width: '25%' } },
                    { name: 'postalCode', type: 'text', admin: { width: '25%' } },
                    { name: 'addressCountry', type: 'text', admin: { width: '25%' } },
                  ],
                },
              ],
            },
            {
              name: 'contactPointBlock',
              label: 'Contact points',
              type: 'array',
              dbName: 'org_contacts',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'contactType', type: 'text', admin: { width: '50%' } },
                    { name: 'telephone', type: 'text', admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'contactOption', type: 'text', admin: { width: '33%' } },
                    { name: 'areaServed', type: 'text', admin: { width: '33%' } },
                    { name: 'availableLanguage', type: 'text', admin: { width: '33%' } },
                  ],
                },
                { name: 'description', type: 'text' },
              ],
            },
            {
              name: 'founderBlock',
              label: 'Founders',
              type: 'array',
              dbName: 'org_founders',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', admin: { width: '50%' } },
                    { name: 'jobTitle', type: 'text', admin: { width: '50%' } },
                  ],
                },
              ],
            },
            { ...listItemsField('sameAsBlock', 'Same as (profile URLs)'), dbName: 'org_same_as' },
          ],
        },
        {
          name: 'tracking',
          label: 'Tracking',
          description: 'Public IDs sent to browsers. Never put secrets here.',
          fields: [
            {
              name: 'gtmContainerId',
              label: 'GTM container ID',
              type: 'text',
              admin: { placeholder: 'GTM-XXXXXXX' },
            },
            { name: 'clarityProjectId', label: 'Microsoft Clarity project ID', type: 'text' },
            {
              name: 'jitsuHost',
              label: 'Jitsu script URL',
              type: 'text',
              admin: {
                placeholder: 'https://tracking.adstiacms.com/p.js',
                description:
                  'Leave empty to use Adstia’s Jitsu server (https://tracking.adstiacms.com/p.js). A host alone gets /p.js added.',
              },
            },
            {
              name: 'ahrefsKey',
              label: 'Ahrefs Web Analytics key',
              type: 'text',
            },
          ],
        },
        {
          name: 'seo',
          label: 'SEO',
          description: 'Site-wide search and social settings.',
          fields: [
            {
              name: 'twitterHandle',
              label: 'X / Twitter handle',
              type: 'text',
              admin: {
                placeholder: '@affordableplans',
                description: 'Shown to X as the site and creator of every page (twitter:site).',
              },
            },
            {
              name: 'googleSiteVerification',
              label: 'Google site verification (meta tag)',
              type: 'text',
              admin: { description: 'The content of the google-site-verification meta tag.' },
            },
            {
              name: 'googleVerificationFiles',
              label: 'Google verification files',
              type: 'text',
              hasMany: true,
              validate: (value: unknown) =>
                !Array.isArray(value) ||
                value.every((file) => /^google[0-9a-f]+\.html$/.test(String(file))) ||
                'Use the file name Google gives, e.g. google1234abcd.html',
              admin: {
                description:
                  'HTML verification files Google asks for, e.g. google1234abcd.html. The site serves each at its root.',
              },
            },
            {
              name: 'robotsTxt',
              label: 'robots.txt',
              type: 'textarea',
              validate: validateRobotsTxt,
              admin: {
                rows: 12,
                placeholder: 'User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /',
                description:
                  'The site’s /robots.txt. Leave empty for the default rules (every crawler may crawl the whole site). A Sitemap line is added when the text has none.',
              },
            },
          ],
        },
        {
          name: 'head',
          label: 'Head',
          description:
            'Added to the <head> of every page on the site’s domains. For GTM, Clarity, Jitsu and Ahrefs use the Tracking tab instead.',
          fields: [
            {
              name: 'metaTags',
              label: 'Meta tags',
              type: 'array',
              dbName: 'head_meta',
              labels: { singular: 'Meta tag', plural: 'Meta tags' },
              admin: {
                description:
                  'e.g. name "facebook-domain-verification" with the code Facebook gives, or property "fb:app_id".',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'attribute',
                      type: 'select',
                      required: true,
                      defaultValue: 'name',
                      options: [
                        { label: 'name', value: 'name' },
                        { label: 'property', value: 'property' },
                        { label: 'http-equiv', value: 'http-equiv' },
                      ],
                      admin: { width: '20%' },
                    },
                    {
                      name: 'key',
                      type: 'text',
                      required: true,
                      admin: { width: '35%', placeholder: 'facebook-domain-verification' },
                    },
                    {
                      name: 'content',
                      type: 'text',
                      required: true,
                      admin: { width: '45%' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'customCode',
              label: 'Custom head code',
              type: 'textarea',
              validate: validateHeadCode,
              admin: {
                rows: 10,
                placeholder: '<script async src="https://widget.example.com/loader.js"></script>',
                description:
                  'HTML a service asks you to add to the <head>, e.g. a widget’s <script>. Only <script>, <meta>, <link>, <style> and <noscript> are allowed. It runs on every page of the live site, so add only code you trust. Not run in the studio preview.',
              },
            },
          ],
        },
        {
          name: 'ai',
          label: 'AI',
          description:
            'What the studio’s AI should know about this site. Sent with every AI request on the site (docs/architecture/studio-ai-knowledge.md).',
          fields: [
            {
              name: 'writingGuide',
              label: 'Writing guide',
              type: 'textarea',
              maxLength: 5000,
              admin: {
                rows: 12,
                placeholder:
                  'Brand: Affordable Plans. Readers: US consumers comparing insurance.\nCall to action: call the licensed agent line or get a free quote.\nNever promise exact prices or guaranteed savings.',
                description:
                  'Who the site is for, the brand name, the call to action, words and claims to avoid, required disclaimers.',
              },
            },
          ],
        },
      ],
    },
  ],
};
