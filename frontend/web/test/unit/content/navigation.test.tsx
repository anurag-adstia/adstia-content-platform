import type { SiteSetting } from '@adstia/types';
import { describe, expect, it } from 'vitest';

import { buildNavigation } from '@/lib/content/navigation';

const ref = (path: string) => ({
  type: 'reference',
  reference: { relationTo: 'pages', value: { id: 1, path } },
});

const settings = {
  id: 1,
  logo: { id: 2, url: 'https://cms.test/logo.png', alt: 'Logo' },
  mainMenu: [
    {
      id: 'm1',
      label: 'Car insurance',
      link: ref('/car-insurance'),
      megaMenu: [
        {
          Columns: [
            {
              id: 'c1',
              heading: 'Guides',
              links: [{ id: 'l1', label: 'Gap', link: ref('/car-insurance/gap') }],
            },
          ],
          promo: [{ title: 'Compare', ctaText: 'Go', ctaLink: { type: 'custom', url: '/quote' } }],
        },
      ],
    },
    { id: 'm2', label: 'About', link: ref('/about'), megaMenu: [] },
  ],
  mainFooter: {
    footerItemBlocks: [
      { id: 'f1', heading: 'Company', links: [{ id: 'fl', label: 'About', link: ref('/about') }] },
    ],
    footerLegalMenu: [{ id: 'lg', label: 'Privacy', link: ref('/privacy-policy') }],
    footerDisclaimer: null,
  },
} as unknown as SiteSetting;

describe('buildNavigation', () => {
  it('is null without a settings document', () => {
    expect(buildNavigation(null, 'Site')).toBeNull();
  });

  it('maps menus, mega menus and footer links to hrefs', () => {
    const nav = buildNavigation(settings, 'Affordable Plans');
    expect(nav).toMatchObject({
      siteName: 'Affordable Plans',
      logo: { url: 'https://cms.test/logo.png', alt: 'Logo' },
      mainMenu: [
        {
          key: 'm1',
          href: '/car-insurance',
          megaMenu: {
            columns: [
              {
                key: 'c1',
                heading: 'Guides',
                links: [{ key: 'l1', label: 'Gap', href: '/car-insurance/gap' }],
              },
            ],
            promo: { title: 'Compare', ctaText: 'Go', ctaHref: '/quote', image: null },
          },
        },
        { key: 'm2', href: '/about', megaMenu: null },
      ],
      footer: {
        columns: [{ heading: 'Company', links: [{ href: '/about' }] }],
        legal: [{ label: 'Privacy', href: '/privacy-policy' }],
        disclaimer: undefined,
      },
    });
  });

  it('renders the footer disclaimer when it has content', () => {
    const disclaimer = {
      root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Licensed.' }] }] },
    };
    const nav = buildNavigation(
      {
        ...settings,
        mainFooter: { ...settings.mainFooter, footerDisclaimer: disclaimer },
      } as unknown as SiteSetting,
      'Site',
    );
    expect(nav?.footer.disclaimer).toBeTruthy();
  });
});
