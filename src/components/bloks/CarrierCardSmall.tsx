"use client";

import { useState, useEffect, useTransition } from "react";
import Button from "@/components/ui/Button";
import { storyblokEditable } from "@storyblok/react/rsc";
import { CarrierStats, CarrierCard } from "@/lib/db_queries";

import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { getStoryblokHref } from "@/utils/storyblokLink";
import { proxyImage } from "@/utils/proxyImage";

// Map productType → quiz redirect URL
const QUIZ_URLS: Record<string, string> = {
  car: "/quiz/car-insurance-quiz",
  auto: "/quiz/car-insurance-quiz",
  home: "/quiz/home-insurance-quiz",
  life: "/quiz/life-insurance-quiz",
  pet: "/quiz/pet-insurance-quiz",
  health: "/quiz/health-insurance-quiz",
  medicare: "/quiz/medicare-quiz",
  renters: "/quiz/renter-insurance-quiz",
};

interface CarrierCardSmallProps {
  blok: any;
  stats: CarrierStats | null;
  card?: CarrierCard | null;
  productType?: string;
  isCarrierPage?: boolean;
}

export default function CarrierCardSmall({
  blok,
  stats: propStats,
  card: propCard,
  productType: propProductType,
  isCarrierPage,
}: CarrierCardSmallProps) {
  const [mounted, setMounted] = useState(false);
  const initialStats = propStats || blok.stats || null;
  const productType = propProductType || blok.productType || "auto";
  const [stats, setStats] = useState<CarrierStats | null>(initialStats);
  const [card, setCard] = useState<CarrierCard | null>(propCard || blok.card || null);
  const [isPending, startTransition] = useTransition();

  // The component structure for 'carrierCardSmall' uses 'carrierName' for the plugin field
  const carrierConfig = blok.carrierName;
  const carrierSlug = carrierConfig?.carrier;
  const vertical = carrierConfig?.vertical || "auto";
  const stateList: string | undefined = blok.stateList;
  const logoFile = blok.logo?.filename;

  useEffect(() => {
    setMounted(true);

    if (carrierSlug) {
      const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";

      // Fetch stats if not already available
      if (!stats) {
        const fetchStats = async () => {
          try {
            const params = new URLSearchParams({ page_slug: carrierSlug });
            const response = await fetch(`${API_BASE_URL}/api/carriers/stats?${params.toString()}`);
            if (response.ok) {
              const data = await response.json();
              if (data.stats) setStats(data.stats);
            }
          } catch (error) {
            console.error("[CarrierCardSmall] Client stats fetch failed:", error);
          }
        };
        fetchStats();
      }

      // Fetch card data if not already available
      if (!card) {
        const fetchCard = async () => {
          try {
            const params = new URLSearchParams({ page_slug: carrierSlug });
            if (stateList) {
              params.append("state_code", stateList);
            }
            const response = await fetch(`${API_BASE_URL}/api/carriers/cards-small?${params.toString()}`);
            if (response.ok) {
              const data = await response.json();
              if (data.cards?.[0]) setCard(data.cards[0]);
            }
          } catch (error) {
            console.error("[CarrierCardSmall] Client card fetch failed:", error);
          }
        };
        fetchCard();
      }
    }
  }, [carrierSlug, stats, card]);

  if (!stats && mounted && !isPending) {
    // Fallback or empty state could go here
  }

  // Price: use card price first, then stats, then fallback
  const price = card?.liability_price
    ? Math.round(Number(card.liability_price))
    : stats?.avg_liability_price
      ? Math.round(Number(stats.avg_liability_price))
      : 0;

  // Logo: use card logo_url first, then Storyblok logo
  const logoSrc = card?.logo_url || logoFile;
  const carrierName = card?.carrier_name || stats?.name || carrierSlug;

  // Quoted date: use card quoted_date, formatted nicely
  const quotedDate = card?.quoted_date
    ? new Date(card.quoted_date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    : mounted
      ? (() => {
        const date = new Date();
        date.setDate(date.getDate() - 14);
        return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      })()
      : "recent";

  // Description: use card mini_description if available, otherwise Storyblok description
  const description = card?.mini_description || null;

  return (
    <div
      {...storyblokEditable(blok)}
      suppressHydrationWarning
      className="bg-neutrals-100 mx-auto flex h-full max-w-full md:max-w-md flex-col justify-between rounded-3xl border border-neutral-200 p-2"
      data-section="carrierCardSmall"
    >
      <div>
        {/* Header: Centered Logo */}
        <div className="flex items-center justify-center py-4">
          {logoSrc ? (
            <img
              src={proxyImage(logoSrc)}
              alt={carrierName || "Carrier Logo"}
              suppressHydrationWarning
              className="max-h-full max-w-[200px] object-contain"
              style={{ width: "auto", height: "40px" }}
            />
          ) : (
            <div className="text-primary-600 text-2xl font-bold" suppressHydrationWarning>
              {carrierName}
            </div>
          )}
        </div>

        {/* Content Box */}
        <div className="rounded-4xl border border-neutral-100 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-baseline gap-0.5">
                <span className="headingSM text-primary-400" suppressHydrationWarning>
                  ${price}
                </span>
                <span className="paragraphSM-bold text-primary-400">/mo*</span>
              </div>
            </div>
            <div className="text-right">
              <p className="paragraphSM noMargin">
                Quoted{" "}
                <span className="paragraphSM-bold" suppressHydrationWarning>
                  {quotedDate}
                </span>
              </p>
            </div>
          </div>

          {/* Show card description from API, fallback to Storyblok rich text */}
          <div className="customParagraph mb-4">
            {description ? (
              <p>{description}</p>
            ) : (
              <RichTextRenderer content={blok.description} />
            )}
          </div>
          <hr className="border-neutral-200" />
          <div className="flex justify-center pt-6">
            <Button
              href={isCarrierPage && productType ? (QUIZ_URLS[productType.toLowerCase()] ?? card?.page_slug ?? stats?.page_slug ?? "/") : (card?.page_slug || stats?.page_slug || "/")}
              text={blok.ButtonText || "Compare Quotes"}
              variant="primary"
              width="full"
              className="paragraphMD-bold shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
