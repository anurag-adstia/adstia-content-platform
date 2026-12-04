"use client";

import { storyblokEditable } from "@storyblok/react";

import { InsuranceCalculatorProps } from "@/types/calculator";

import InsuranceCalculatorView from "./InsuranceCalculatorView";

/** Storyblok insuranceCalculator. */
export default function InsuranceCalculator({ blok, productType }: InsuranceCalculatorProps) {
  return (
    <InsuranceCalculatorView
      calculator={blok}
      ctaHref={blok.ctaUrl?.cached_url || blok.ctaUrl?.url || "/"}
      productType={productType}
      editable={
        storyblokEditable(blok as Parameters<typeof storyblokEditable>[0]) as Record<string, string>
      }
    />
  );
}
