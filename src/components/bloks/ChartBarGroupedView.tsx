"use client";

import type { ReactNode } from "react";

import type { chartLayout } from "@/types/select";

/** A grouped-bar row. Values are text, as stored in Storyblok (shown verbatim). */
export type ChartBarGroupedRow = {
  key: string;
  label?: string | null;
  seriesOneValue?: string;
  seriesTwoValue?: string;
  seriesOneColor?: string | null;
  seriesTwoColor?: string | null;
};

export type ChartBarGroupedData = {
  title?: string | null;
  specialSymbol?: string | null;
  chartLayout?: chartLayout | null;
  seriesOneLabel?: string | null;
  seriesTwoLabel?: string | null;
  footnote?: string | null;
  items?: ChartBarGroupedRow[];
};

/** Grouped bar chart (two series). Neutral props, shared by Storyblok and the CMS. */
export default function ChartBarGroupedView({
  chart,
  description,
  editable = {},
}: {
  chart: ChartBarGroupedData;
  /** Rendered rich text; undefined when there is none. */
  description?: ReactNode;
  editable?: Record<string, string>;
}) {
  const symbol = chart.specialSymbol ?? "";

  // Parse values and find max
  const allValues = (chart.items || []).flatMap((row) => [
    parseFloat(String(row.seriesOneValue || "0")),
    parseFloat(String(row.seriesTwoValue || "0")),
  ]);
  const maxValue = Math.max(...allValues, 0);

  // Determine maxScale (round up to a nice number)
  let maxScale = 5;
  if (maxValue > 5) {
    maxScale = Math.ceil(maxValue / 5) * 5; // e.g., if 25, stay 25. if 22, 25.
  }
  if (maxValue > 50) {
    maxScale = Math.ceil(maxValue / 10) * 10;
  }
  if (maxValue > 100) {
    maxScale = Math.ceil(maxValue / 20) * 20;
  }

  const steps = 5;
  const labelValues = Array.from({ length: steps + 1 }, (_, i) =>
    ((maxScale / steps) * i).toFixed(maxValue <= 5 ? 1 : 0)
  );

  const getColorStyle = (color?: string | null) => {
    if (!color || typeof color !== "string") return undefined;
    return `var(--${color.replace("_", "-")})`;
  };

  const isVertical = chart.chartLayout === "vertical";

  return (
    <section
      {...editable}
      className="mb-8 overflow-hidden rounded-3xl bg-white p-6 shadow-[0px_4px_20px_rgba(0,0,0,0.05)] md:p-8"
    >
      <h3 className="headingSM text-neutrals-900 mb-4 md:mb-[24px]">{chart.title}</h3>

      {description !== undefined && (
        <div className="text-neutrals-500 mb-4 md:mb-[24px]">{description}</div>
      )}

      {!isVertical ? (
        /* HORIZONTAL LAYOUT */
        <div className="flex flex-col gap-6 md:gap-0">
          {chart.items?.map((row) => (
            <div
              key={row.key}
              className="flex flex-col md:grid md:grid-cols-[180px_1fr] md:items-center"
            >
              <span className="paragraphSM text-neutrals-500 mb-2 text-left md:mb-0 md:pr-6 md:text-right">
                {row.label}
              </span>

              <div className="relative w-full py-4 md:py-4">
                {/* Vertical axis line */}
                <div className="absolute top-0 bottom-0 left-0 z-2 w-[2px] bg-[#E5E7EB] md:top-[-12px] md:bottom-[-12px]" />

                {/* Grid lines */}
                <div className="pointer-events-none absolute inset-0 z-1 bg-[repeating-linear-gradient(to_right,transparent,transparent_calc(20%-1px),#F1F5F9_20%)] md:inset-[-12px_0]" />

                <div className="relative z-3 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-5 rounded-r-[4px] transition-all duration-300"
                      style={{
                        width: `${(parseFloat(row.seriesOneValue || "0") / maxScale) * 100}%`,
                        backgroundColor: getColorStyle(row.seriesOneColor) || "#CFE0FF",
                      }}
                    />
                    <span className="paragraphSM-bold text-neutrals-900 min-w-[40px]">
                      {row.seriesOneValue}
                      {symbol}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className="h-5 rounded-r-[4px] transition-all duration-300"
                      style={{
                        width: `${(parseFloat(row.seriesTwoValue || "0") / maxScale) * 100}%`,
                        backgroundColor: getColorStyle(row.seriesTwoColor) || "#2563EB",
                      }}
                    />
                    <span className="paragraphSM-bold text-neutrals-900 min-w-[40px]">
                      {row.seriesTwoValue}
                      {symbol}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* X-Axis Labels */}
          <div className="mt-2 flex flex-col md:mt-5 md:grid md:grid-cols-[180px_1fr] md:items-center">
            <div className="hidden md:block" />
            <div className="w-full">
              <div className="relative flex w-full justify-between">
                {labelValues.map((val, idx) => (
                  <span
                    key={idx}
                    className="paragraphSM text-neutrals-500 w-8 shrink-0 text-center first:ml-[-16px] last:mr-[-16px] md:w-10 md:first:ml-[-20px] md:last:mr-[-20px]"
                  >
                    {val}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* VERTICAL LAYOUT */
        <div className="flex flex-col">
          <div className="relative h-[300px] w-full pt-8">
            {/* Horizontal grid lines */}
            <div className="pointer-events-none absolute inset-0 z-1 bg-[repeating-linear-gradient(to_top,#F1F5F9,#F1F5F9_1px,transparent_1px,transparent_20%)]" />
            {/* Bottom axis line */}
            <div className="absolute right-0 bottom-0 left-0 z-2 h-[2px] bg-[#E5E7EB]" />

            {/* Bars container */}
            <div className="absolute inset-0 z-3 flex items-end justify-around px-4 md:px-8">
              {chart.items?.map((row) => (
                <div
                  key={row.key}
                  className="flex h-full w-full max-w-[100px] flex-col items-center justify-end"
                >
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div
                      className="group relative w-3 rounded-t-[4px] transition-all duration-300 md:w-5"
                      style={{
                        height: `${(parseFloat(String(row.seriesOneValue || "0")) / maxScale) * 100}%`,
                        backgroundColor: getColorStyle(row.seriesOneColor) || "#CFE0FF",
                      }}
                    >
                      <span className="paragraphXS text-neutrals-900 border-neutrals-100 absolute -top-8 left-1/2 z-10 -translate-x-1/2 rounded border bg-white px-2 py-1 font-bold whitespace-nowrap opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                        {row.seriesOneValue}
                        {symbol}
                      </span>
                    </div>
                    <div
                      className="group relative w-3 rounded-t-[4px] transition-all duration-300 md:w-5"
                      style={{
                        height: `${(parseFloat(String(row.seriesTwoValue || "0")) / maxScale) * 100}%`,
                        backgroundColor: getColorStyle(row.seriesTwoColor) || "#2563EB",
                      }}
                    >
                      <span className="paragraphXS text-neutrals-900 border-neutrals-100 absolute -top-8 left-1/2 z-10 -translate-x-1/2 rounded border bg-white px-2 py-1 font-bold whitespace-nowrap opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                        {row.seriesTwoValue}
                        {symbol}
                      </span>
                    </div>
                  </div>
                  <div className="flex h-[60px] w-full items-start justify-center pt-3 text-center">
                    <span className="paragraphXS md:paragraphSM text-neutrals-500 leading-tight">
                      {row.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Y-Axis Labels (Left) */}
            <div className="pointer-events-none absolute top-0 bottom-[60px] left-0 flex flex-col-reverse justify-between py-0">
              {labelValues.map((val, idx) => (
                <span key={idx} className="paragraphXS text-neutrals-400 pr-3">
                  {val}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div
        className={`flex flex-wrap justify-center gap-4 pt-6 md:gap-8 ${chart.chartLayout === "vertical" ? "" : "mt-8 border-t border-dashed border-[#E5E7EB]"}`}
      >
        <div className="text-neutrals-700 flex items-center gap-2 text-sm font-medium">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{
              backgroundColor: getColorStyle(chart.items?.[0]?.seriesOneColor) || "#CFE0FF",
            }}
          />
          <span>{chart.seriesOneLabel}</span>
        </div>
        <div className="text-neutrals-700 flex items-center gap-2 text-sm font-medium">
          <span
            className="h-3 w-3 shrink-0 rounded-full"
            style={{
              backgroundColor: getColorStyle(chart.items?.[0]?.seriesTwoColor) || "#2563EB",
            }}
          />
          <span>{chart.seriesTwoLabel}</span>
        </div>
      </div>

      {chart.footnote && <p className="disclaimerFootNote mt-4">{chart.footnote}</p>}
    </section>
  );
}
