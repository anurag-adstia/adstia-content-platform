import {
  HomeHeroSectionView,
  LogoCarouselView,
  TabsItemView,
  TabsView,
} from '@/components/bloks/lazy';
import { keepsOldLayout, listLayout } from '@/components/bloks/listLayout';
import PageSectionView from '@/components/bloks/PageSectionView';
import { RichText } from '@/components/rich-text/RichText';
import { asMedia } from '@/lib/content/media';
import { hasRichText } from '@/lib/content/richText';

import { BlockRenderer } from './BlockRenderer';
import { nestedContext, type BlockProps } from './types';

/**
 * pageSection: title, intro text and inner blocks (logo carousel, tabs). Its intro text gets no
 * page context, as on Storyblok (see nestedContext in ./types). Inner blocks stack one per row,
 * as before, until its Layout is set; then they sit in a wrapping row (studio-admin.md §28).
 */
export function PageSectionBlock({ block, context }: BlockProps<'pageSection'>) {
  const inner = block.innerSection ?? [];
  const layout = { columns: block.cardGrid, gap: block.gap, align: block.itemsAlign };
  const row = keepsOldLayout(layout, [null]) ? null : listLayout(layout, '1');
  return (
    <PageSectionView
      bgColor={block.bgColor}
      padding={block.padding}
      title={block.title}
      paragraph={
        hasRichText(block.paragraph) ? (
          <RichText value={block.paragraph} context={nestedContext(context)} />
        ) : undefined
      }
      inner={row ? { className: row.container, style: row.style } : undefined}
    >
      {/* Always passed (even empty), so the inner wrapper renders as on Storyblok, where every
          live page section has an innerSection list. */}
      {inner.map((child, index) => (
        <div key={child.id ?? index} className={row ? row.item : 'flex-1'}>
          <BlockRenderer block={child} context={context} />
        </div>
      ))}
    </PageSectionView>
  );
}

export function LogoCarouselBlock({ block }: BlockProps<'logoCarousel'>) {
  return <LogoCarouselView vertical={block.vertical} />;
}

/** The index of the tab to open: the chosen one (1 is the first) if it exists, else the first. */
export function initialTab(defaultTab: number | null | undefined, count: number): number {
  const chosen = Math.trunc(defaultTab ?? 1) - 1;
  return chosen > 0 && chosen < count ? chosen : 0;
}

/**
 * tabs. Opens the chosen default tab (1 is the first), else the first. The values imported from
 * Storyblok, which never read them, were cleared (studio-admin.md §28).
 */
export function TabsBlock({ block, context }: BlockProps<'tabs'>) {
  const initial = initialTab(block.defaultTab, block.items?.length ?? 0);
  return (
    <TabsView
      // A new default (in the studio's preview) opens that tab.
      key={initial}
      initialIndex={initial}
      items={(block.items ?? []).map((item, index) => ({
        key: item.id ?? String(index),
        label: item.label,
        content: (
          <TabsItemView>
            <RichText value={item.content} context={nestedContext(context)} />
          </TabsItemView>
        ),
      }))}
    />
  );
}

/** homeHeroSection: the homepage hero (heading, insurance type tabs, ZIP form). */
export function HomeHeroSectionBlock({ block }: BlockProps<'homeHeroSection'>) {
  const image = asMedia(block.image);
  return (
    <HomeHeroSectionView
      heading={block.heading}
      subheading={block.subheading}
      image={image?.url ? { url: image.url, alt: image.alt } : null}
    />
  );
}
