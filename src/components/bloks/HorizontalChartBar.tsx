"use client";

import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import HorizontalChartBarView from "./HorizontalChartBarView";
import type { colorsMode, chartLayout } from "@/types/select";

/* -----------------------------
   Types
------------------------------ */

interface chartBarRowBlok extends SbBlokData {
  _uid: string;
  label?: string;
  value?: string;
  color?: colorsMode;
  component: "chartBarRow";
}

interface chartBarHorizontalBlok extends SbBlokData {
  component: "chartBarHorizontal";
  title?: string;
  description?: any;
  chartLayout?: chartLayout;
  xAxisLabel?: string;
  showValues?: boolean;
  footnote?: string;
  specialSymbol?: string;
  items?: chartBarRowBlok[];
}

/* -----------------------------
   Component
------------------------------ */

/** Storyblok component: maps the Storyblok data onto HorizontalChartBarView. */
export default function HorizontalChartBar({ blok }: { blok: chartBarHorizontalBlok }) {
  return (
    <HorizontalChartBarView
      chart={{ ...blok, items: blok.items?.map(({ _uid, ...row }) => ({ ...row, key: _uid })) }}
      description={blok.description ? <RichTextRenderer content={blok.description} /> : undefined}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
