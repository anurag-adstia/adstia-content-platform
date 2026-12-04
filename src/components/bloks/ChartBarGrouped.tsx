"use client";

import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import ChartBarGroupedView from "./ChartBarGroupedView";
import type { colorsMode, chartLayout } from "@/types/select";

/* -----------------------------
   Types
------------------------------ */

interface ChartBarGroupedRow {
  _uid: string;
  label?: string;
  seriesOneValue?: string;
  seriesTwoValue?: string;
  seriesOneColor?: colorsMode;
  seriesTwoColor?: colorsMode;
}

interface ChartBarGroupedBlok extends SbBlokData {
  component: "chartBarGrouped";
  title?: string;
  description?: any;
  seriesOneLabel?: string;
  seriesTwoLabel?: string;
  chartLayout?: chartLayout;
  xAxisLabel?: string;
  showValues?: boolean;
  footnote?: string;
  specialSymbol?: string;
  items?: ChartBarGroupedRow[];
}

/* -----------------------------
   Component
------------------------------ */

/** Storyblok component: maps the Storyblok data onto ChartBarGroupedView. */
export default function ChartBarGrouped({ blok }: { blok: ChartBarGroupedBlok }) {
  return (
    <ChartBarGroupedView
      chart={{ ...blok, items: blok.items?.map(({ _uid, ...row }) => ({ ...row, key: _uid })) }}
      description={blok.description ? <RichTextRenderer content={blok.description} /> : undefined}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
