import AccordionView from '@/components/bloks/AccordionView';
import CardsWrapperView from '@/components/bloks/CardsWrapperView';
import CtaBoxView from '@/components/bloks/CtaBoxView';
import FaqView from '@/components/bloks/FaqView';
import IllustratedBlockView, {
  IllustratedCardItemView,
} from '@/components/bloks/IllustratedBlockView';
import { ProsConsView } from '@/components/bloks/ProsConsBlok';
import QuickFactsView from '@/components/bloks/QuickFactsView';
import SimpleTableView from '@/components/bloks/SimpleTableView';
import { inlineNote, RichText, richTextTable } from '@/components/rich-text/RichText';
import { linkHref } from '@/lib/content/links';
import { asMedia } from '@/lib/content/media';
import { hasRichText } from '@/lib/content/richText';

import { nestedContext, type BlockContext, type BlockProps } from './types';

/**
 * Container blocks: their rich text renders with nestedContext, as on Storyblok (see ./types).
 * Each renders the same view as its Storyblok component in components/bloks.
 */

/** Rendered rich text, or undefined when empty (the views then leave out its wrapper). */
const richText = (value: unknown, context: BlockContext) =>
  hasRichText(value) ? <RichText value={value} context={nestedContext(context)} /> : undefined;

const image = (value: unknown) => {
  const media = asMedia(value);
  return media?.url ? { url: media.url, alt: media.alt } : null;
};

const key = (id: string | null | undefined, index: number) => id ?? String(index);

export function QuickFactsBlock({ block, context }: BlockProps<'quickFacts'>) {
  return (
    <QuickFactsView
      ariaLabel={block.ariaLabel}
      title={block.title}
      items={richText(block.items, context)}
    />
  );
}

export function FaqBlock({ block, context }: BlockProps<'faq'>) {
  return (
    <FaqView
      items={(block.faqItem ?? []).map((item, index) => ({
        key: key(item.id, index),
        question: item.question,
        answer: <RichText value={item.answer} context={nestedContext(context)} />,
      }))}
    />
  );
}

export function AccordionBlock({ block, context }: BlockProps<'accordian'>) {
  return (
    <AccordionView
      items={block.accordianItem?.map((item, index) => ({
        key: key(item.id, index),
        title: item.Title,
        answer: <RichText value={item.answer} context={nestedContext(context)} />,
      }))}
    />
  );
}

export function ProsConsBlock({ block }: BlockProps<'prosconsBlok'>) {
  const items = (list: { item: string; id?: string | null }[] | null | undefined) =>
    list?.map((entry, index) => ({ key: key(entry.id, index), item: entry.item }));
  return (
    <ProsConsView
      prosTitle={block.prosTitle}
      consTitle={block.consTitle}
      pros={items(block.pros)}
      cons={items(block.cons)}
    />
  );
}

export function IllustratedCardBlock({ block, context }: BlockProps<'illustratedCard'>) {
  return (
    <IllustratedBlockView layout={block.cardLayout} color={block.cardColor}>
      {(cardColorClass) =>
        block.illustratedCardItem?.map((item, index) => {
          const icon = image(item.icon);
          return (
            <IllustratedCardItemView
              key={key(item.id, index)}
              item={{
                key: key(item.id, index),
                title: item.title,
                iconUrl: icon?.url,
                iconAlt: icon?.alt,
                paragraph: richText(item.paragraph, context),
              }}
              cardColorClass={cardColorClass}
            />
          );
        })
      }
    </IllustratedBlockView>
  );
}

/** Old cells (`table_data`), for content saved before the table became rich text. */
type OldTableData = {
  thead?: { value?: string | null }[] | null;
  tbody?: { body?: { value?: string | null }[] | null }[] | null;
};

/** simpleTable: its rich-text table; the hidden comparison columns/rows are not shown, as before. */
export function SimpleTableBlock({ block, context }: BlockProps<'simpleTable'>) {
  const old = (block as { table_data?: OldTableData | null }).table_data;
  const table =
    richTextTable(block.table, context) ??
    (old
      ? {
          head: (old.thead ?? []).map((cell) => ({ content: cell.value ?? null })),
          rows: (old.tbody ?? []).map((row) =>
            (row.body ?? []).map((cell) => ({ content: cell.value ?? null })),
          ),
        }
      : null);
  return (
    <SimpleTableView
      title={block.title}
      description={richText(block.description, context)}
      table={table}
      footnote={inlineNote(block.footnote, context)}
    />
  );
}

/** ctaBox. Gets the page's product type and carrier flag (it is placed in content sections). */
export function CtaBoxBlock({ block, context }: BlockProps<'ctaBox'>) {
  const button = block.button?.[0];
  return (
    <CtaBoxView
      ctaLayout={block.ctaLayout}
      variant={block.variant}
      logo={image(block.logo)}
      logos={(block.logos ?? []).flatMap((logo) => {
        const img = image(logo);
        return img ? [img] : [];
      })}
      trustItems={block.trustItems?.map((item, index) => {
        const icon = image(item.icon);
        return {
          key: key(item.id, index),
          iconUrl: icon?.url,
          iconAlt: icon?.alt,
          text: item.text,
        };
      })}
      customHeading={block.customHeading}
      customSubheading={block.customSubheading}
      button={
        button
          ? {
              text: button.ButtonText,
              href: linkHref(button.ButtonUrl),
              width: button.buttonWidth ?? undefined,
              variant: button.variant ?? undefined,
            }
          : null
      }
      form={block.form?.[0]}
      productType={context.productType ?? undefined}
      isCarrierPage={context.isCarrierPage}
    />
  );
}

export function CardsWrapperBlock({ block, context }: BlockProps<'cardsWrapper'>) {
  return (
    <CardsWrapperView
      cardGrid={block.cardGrid}
      gap={block.gap}
      itemsAlign={block.itemsAlign}
      cardsStyle={block.cardsStyle}
      bgColor={block.bgColor}
      textAlign={block.textAlign}
      cards={(block.cards ?? []).map((card, index) => {
        const icon = image(card.icon);
        return {
          key: key(card.id, index),
          iconUrl: icon?.url,
          iconAlt: icon?.alt,
          highlight: card.highlight,
          title: card.title,
          paragraph: richText(card.paragraph, context),
        };
      })}
    />
  );
}
