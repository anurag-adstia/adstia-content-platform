import { LogoCarouselView } from "@/components/bloks/LogoCarousel";
import PageSectionView from "@/components/bloks/PageSectionView";
import { TabsItemView, TabsView } from "@/components/bloks/Tabs";
import { RichText } from "@/components/rich-text/RichText";
import { hasRichText } from "@/lib/content/richText";

import { BlockRenderer } from "./BlockRenderer";
import { nestedContext, type BlockProps } from "./types";

/**
 * pageSection: title, intro text and inner blocks (logo carousel, tabs). Its intro text gets no
 * page context, as on Storyblok (see nestedContext in ./types).
 */
export function PageSectionBlock({ block, context }: BlockProps<"pageSection">) {
  const inner = block.innerSection ?? [];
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
    >
      {inner.length
        ? inner.map((child, index) => (
            <div key={child.id ?? index} className="flex-1">
              <BlockRenderer block={child} context={context} />
            </div>
          ))
        : undefined}
    </PageSectionView>
  );
}

export function LogoCarouselBlock({ block }: BlockProps<"logoCarousel">) {
  return <LogoCarouselView vertical={block.vertical} />;
}

/**
 * tabs. Opens the first tab, as the live site does: Storyblok stored defaultTab as text, which
 * the component never read (design doc §6.1).
 */
export function TabsBlock({ block, context }: BlockProps<"tabs">) {
  return (
    <TabsView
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
