"use client";

import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import ChartCircleView from "./ChartCircleView";
import type { colorsMode } from "@/types/select";

/* -----------------------------
   Types
------------------------------ */

interface chartCircleRowBlok extends SbBlokData {
  _uid: string;
  label?: string;
  value?: string;
  color?: colorsMode;
  component: "chartChartRow";
  [key: string]: any;
}

interface chartCircleBlok extends SbBlokData {
  component: "chartCircle";
  title?: string;
  description?: any;
  items?: chartCircleRowBlok[];
  footnote?: string;
  specialSymbol?: string;
  [key: string]: any;
}

/** Storyblok component: maps the Storyblok data onto ChartCircleView. */
export default function ChartCircle({ blok }: { blok: chartCircleBlok }) {
  return (
    <ChartCircleView
      chart={{ ...blok, items: blok.items?.map(({ _uid, ...row }) => ({ ...row, key: _uid })) }}
      description={blok.description ? <RichTextRenderer content={blok.description} /> : undefined}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
