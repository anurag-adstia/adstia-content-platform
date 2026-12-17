import type { SiteSetting } from '@adstia/types';

import { RichText } from '@/components/rich-text/RichText';
import type { NavColumn, NavImage, NavLink, SiteNavigation } from '@/types/layout';

import { linkHref, type LinkValue } from './links';
import { asMedia } from './media';
import { hasRichText } from './richText';

type Row = { id?: string | null };

const keyOf = (row: Row, index: number) => row.id ?? String(index);

const image = (value: unknown): NavImage | null => {
  const media = asMedia(value);
  return media?.url ? { url: media.url, alt: media.alt } : null;
};

const links = (rows: ({ label: string; link?: unknown } & Row)[] | null | undefined): NavLink[] =>
  (rows ?? []).map((row, index) => ({
    key: keyOf(row, index),
    label: row.label,
    href: linkHref(row.link as LinkValue | undefined),
  }));

const columns = (
  rows:
    ({ heading?: string | null; links?: Parameters<typeof links>[0] } & Row)[] | null | undefined,
): NavColumn[] =>
  (rows ?? []).map((row, index) => ({
    key: keyOf(row, index),
    heading: row.heading,
    links: links(row.links),
  }));

/** The site's `site-settings` document → the header and footer's navigation. */
export const buildNavigation = (
  settings: SiteSetting | null,
  siteName: string,
): SiteNavigation | null => {
  if (!settings) return null;
  const footer = settings.mainFooter;

  return {
    siteName,
    logo: image(settings.logo),
    mainMenu: (settings.mainMenu ?? []).map((item, index) => {
      const mega = item.megaMenu?.[0];
      const promo = mega?.promo?.[0];
      return {
        key: keyOf(item, index),
        label: item.label,
        href: linkHref(item.link as LinkValue | undefined),
        megaMenu: mega
          ? {
              columns: columns(mega.Columns),
              promo: promo
                ? {
                    title: promo.title,
                    description: promo.description,
                    image: image(promo.image),
                    ctaText: promo.ctaText,
                    ctaHref: linkHref(promo.ctaLink as LinkValue | undefined),
                  }
                : null,
            }
          : null,
      };
    }),
    footer: {
      logo: image(footer?.logo),
      columns: columns(footer?.footerItemBlocks),
      legal: links(footer?.footerLegalMenu),
      disclaimer: hasRichText(footer?.footerDisclaimer) ? (
        <RichText value={footer?.footerDisclaimer} />
      ) : undefined,
    },
  };
};
