import CarrierCardSmallView from "@/components/bloks/CarrierCardSmallView";
import CarrierCardWrapperView from "@/components/bloks/CarrierCardWrapperView";
import ComparisonCarrierCardView, {
  type ComparedCarrier,
} from "@/components/bloks/ComparisonCarrierCardView";
import DetailedCarrierCardView from "@/components/bloks/DetailedCarrierCardView";
import MapCarrierCardView from "@/components/bloks/MapCarrierCardView";
import ReviewsCarrierCardView from "@/components/bloks/ReviewsCarrierCardView";
import ShortCarrierCardView from "@/components/bloks/ShortCarrierCardView";
import SmallCarrierCardGridView from "@/components/bloks/SmallCarrierCardGridView";
import { RichText } from "@/components/rich-text/RichText";
import JsonLd from "@/components/ui/JsonLd";
import {
  fetchCarrierQuoteCard,
  fetchCarrierReviews,
  fetchCarrierStatePrices,
  fetchCarrierStats,
} from "@/lib/carriers/api";
import { linesOf, prosConsOf } from "@/lib/carriers/cards";
import { detailedCardSchema, reviewsCardSchema, shortCardSchema } from "@/lib/carriers/schema";
import { mediaUrl } from "@/lib/content/media";
import { hasRichText } from "@/lib/content/richText";
import type { CarrierPage } from "@/payload/payload-types";

import { BlockRenderer } from "./BlockRenderer";
import { nestedContext, type BlockContext, type BlockProps } from "./types";

/**
 * Carrier card blocks. Each is a server component that fetches the carrier data (stats, reviews,
 * prices) from the carrier API and passes it to the card's view, so the browser renders the same
 * card as the server and does not fetch it again (known issue K1, design doc §6.2).
 *
 * Cards get the context of the block they are in: the wrappers pass theirs through unchanged,
 * as the Storyblok wrappers passed their props.
 */

/** Rendered rich text from inside a card, or undefined when empty. */
const richText = (value: unknown, context: BlockContext) =>
  hasRichText(value) ? <RichText value={value} context={nestedContext(context)} /> : undefined;

/** The carrier's page, when the reference is populated (its widget holds the editorial content). */
const carrierPageOf = (refs: (number | CarrierPage)[] | null | undefined): CarrierPage | null => {
  const first = refs?.[0];
  return first && typeof first === "object" ? first : null;
};

export function CarrierCardWrapperBlock({ block, context }: BlockProps<"carrierCardWrapper">) {
  return (
    <CarrierCardWrapperView
      headline={block.headline}
      description={block.description}
      cards={(block.carrierCard ?? []).map((card, index) => ({
        key: card.id ?? String(index),
        node: <BlockRenderer block={card} context={context} />,
      }))}
    />
  );
}

export function SmallCarrierCardGridBlock({ block, context }: BlockProps<"smallCarrierCardGrid">) {
  return (
    <SmallCarrierCardGridView
      cards={(block.smallCarrierCard ?? []).map((card, index) => ({
        key: card.id ?? String(index),
        node: <BlockRenderer block={card} context={context} />,
      }))}
    />
  );
}

export async function CarrierCardSmallBlock({ block, context }: BlockProps<"carrierCardSmall">) {
  const carrier = block.carrierName?.carrier;
  const [stats, card] = carrier
    ? await Promise.all([
        fetchCarrierStats(carrier),
        fetchCarrierQuoteCard(carrier, context.stateList),
      ])
    : [null, null];

  return (
    <CarrierCardSmallView
      carrier={carrier}
      stateList={context.stateList}
      logoUrl={mediaUrl(block.logo)}
      description={richText(block.description, context)}
      buttonText={block.ButtonText}
      productType={context.productType || "auto"}
      isCarrierPage={context.isCarrierPage}
      stats={stats}
      card={card}
    />
  );
}

/** DetailedCarrierCardItem. The advice comes from the referenced carrier page's widget. */
export async function DetailedCarrierCardBlock({
  block,
  context,
}: BlockProps<"DetailedCarrierCardItem">) {
  const { carrier, vertical } = block.carrier_config ?? {};
  if (!carrier) return null;

  const [{ reviews, total }, stats] = await Promise.all([
    fetchCarrierReviews(carrier, vertical, context.stateList),
    fetchCarrierStats(carrier),
  ]);
  const carrierPage = carrierPageOf(block.carrierReference);
  const widget = carrierPage?.widgetContent;
  const prosCons = prosConsOf(widget?.prosCons?.[0]);
  const logoUrl = mediaUrl(block.carrierLogo);
  const productSchema = detailedCardSchema({
    reviews,
    vertical: vertical || "auto",
    stats,
    description: carrierPage?.metaDescription,
    logoUrl,
    pros: prosCons?.pros ?? [],
    cons: prosCons?.cons ?? [],
  });

  return (
    <>
      {productSchema && <JsonLd data={productSchema} id={`product-schema-${carrier}`} />}
      <DetailedCarrierCardView
        uid={block.id ?? carrier}
        carrier={carrier}
        vertical={vertical}
        logoUrl={logoUrl}
        cardExpanded={!!block.cardExpanded}
        bestForTags={linesOf(block.bestForTags)}
        driverFeel={widget?.howDriverFeelContent}
        prosCons={prosCons}
        editorialReview={richText(widget?.editorialReview, context)}
        productType={context.productType}
        isCarrierPage={context.isCarrierPage}
        initialStats={stats}
        initialReviews={reviews}
        initialTotalReviews={total}
      />
    </>
  );
}

/** shortCarrierCardItem. Description, pros and cons come from the carrier page's widget. */
export async function ShortCarrierCardBlock({
  block,
  context,
}: BlockProps<"shortCarrierCardItem">) {
  const { carrier, vertical } = block.carrier_config ?? {};
  if (!carrier) return null;

  const stats = await fetchCarrierStats(carrier);
  const widget = carrierPageOf(block.carrierReference)?.widgetContent;
  const productSchema = shortCardSchema(vertical || "auto", stats);

  return (
    <>
      {productSchema && <JsonLd data={productSchema} id={`product-schema-short-${carrier}`} />}
      <ShortCarrierCardView
        carrier={carrier}
        logoUrl={mediaUrl(block.carrierLogo)}
        carrierDescription={richText(widget?.carrierDescription, context)}
        prosCons={prosConsOf(widget?.prosCons?.[0])}
        productType={context.productType}
        isCarrierPage={context.isCarrierPage}
        stats={stats}
      />
    </>
  );
}

export async function ReviewsCarrierCardBlock({
  block,
  context,
}: BlockProps<"reviewsCarrierCardItem">) {
  const { carrier, vertical } = block.carrier_config ?? {};
  if (!carrier) return null;

  // Stats give the carrier's real name for the JSON-LD.
  const [{ reviews, total }, stats] = await Promise.all([
    fetchCarrierReviews(carrier, vertical, context.stateList),
    fetchCarrierStats(carrier),
  ]);
  const reviewsSchema = reviewsCardSchema(reviews, vertical || "auto", stats);

  return (
    <>
      {reviewsSchema && <JsonLd data={reviewsSchema} id={`reviews-schema-${carrier}`} />}
      <ReviewsCarrierCardView
        uid={block.id ?? carrier}
        carrier={carrier}
        vertical={vertical}
        stateList={context.stateList}
        initialReviews={reviews}
        initialTotal={total}
      />
    </>
  );
}

export async function MapCarrierCardBlock({ block }: BlockProps<"mapCarrierCardItem">) {
  const carrier = block.carrier_config?.carrier;
  if (!carrier) return null;

  return (
    <MapCarrierCardView carrier={carrier} statePrices={await fetchCarrierStatePrices(carrier)} />
  );
}

export async function ComparisonCarrierCardBlock({
  block,
  context,
}: BlockProps<"comparisonCarrierCard">) {
  const carriers = block.comparsionItems?.carriers ?? [];
  if (carriers.length === 0) return null;

  const results = await Promise.all(
    carriers.map(async (slug) => ({ slug, stats: await fetchCarrierStats(slug) }))
  );

  return (
    <ComparisonCarrierCardView
      carriers={carriers}
      carriersData={results.filter((d): d is ComparedCarrier => d.stats !== null)}
      vertical={block.comparsionItems?.vertical || context.productType || "auto"}
      isCarrierPage={context.isCarrierPage}
    />
  );
}
