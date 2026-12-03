"use client";

import { useState } from "react";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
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

/* -----------------------------
   Helpers
------------------------------ */

const polarToCartesian = (cx: number, cy: number, r: number, angle: number) => {
  const rad = (angle - 90) * (Math.PI / 180);
  return {
    x: Math.round((cx + r * Math.cos(rad)) * 100) / 100,
    y: Math.round((cy + r * Math.sin(rad)) * 100) / 100,
  };
};

/* -----------------------------
   Component
------------------------------ */

export default function ChartCircle({ blok }: { blok: chartCircleBlok }) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const thickness = 50;
  const viewWidth = 500;
  const viewHeight = 500;
  const centerX = viewWidth / 2;
  const centerY = viewHeight / 2;
  const radius = 140; // Large chart radius

  const items = blok.items || [];
  const total = items.reduce((sum, i) => sum + parseFloat(i.value || "0"), 0);

  const getColorStyle = (color?: any) =>
    color && typeof color === "string" ? `var(--${color.replace("_", "-")})` : "#CFE0FF";

  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <section
      {...storyblokEditable(blok)}
      className="mb-8 overflow-hidden rounded-3xl bg-white p-6 shadow-[0_4px_10px_rgba(0,0,0,0.03)] md:p-10"
    >
      {/* Title */}
      {blok.title && <h3 className="headingSM text-neutrals-900 mb-2 px-2">{blok.title}</h3>}

      {/* Description */}
      {blok.description && (
        <div className="text-neutrals-500 mb-6 px-2 opacity-80 md:mb-10">
          <RichTextRenderer content={blok.description} />
        </div>
      )}

      {/* Chart Container */}
      <div className="flex flex-col items-center gap-10 md:gap-14">
        {/* SVG Chart */}
        <div className="relative w-full max-w-[360px] md:max-w-[420px]">
          <svg
            viewBox={`0 0 ${viewWidth} ${viewHeight}`}
            className="h-auto w-full overflow-visible select-none"
          >
            {/* Center Summary */}
            <g className="pointer-events-none">
              <text
                x={centerX}
                y={centerY - 12}
                textAnchor="middle"
                className="fill-neutrals-500 text-[14px] font-medium md:text-[16px]"
              >
                Total
              </text>
              <text
                x={centerX}
                y={centerY + 22}
                textAnchor="middle"
                className="fill-neutrals-900 text-[28px] font-bold md:text-[36px]"
              >
                {blok.specialSymbol}
                {total}
              </text>
            </g>

            {/* Background Circle */}
            <circle
              cx={centerX}
              cy={centerY}
              r={radius}
              fill="none"
              stroke="#F8FAFC"
              strokeWidth={thickness}
            />

            {/* Segments */}
            <g transform={`rotate(-90 ${centerX} ${centerY})`}>
              {items.map((item) => {
                const value = parseFloat(item.value || "0");
                const fraction = value / total;
                const dash = Math.round(fraction * circumference * 100) / 100;
                const dashArray = `${dash} ${Math.round((circumference - dash) * 100) / 100}`;
                const dashOffset = Math.round(-cumulativeOffset * 100) / 100;
                const isHovered = hoveredId === item._uid;

                cumulativeOffset += dash;

                return (
                  <circle
                    key={item._uid}
                    cx={centerX}
                    cy={centerY}
                    r={radius}
                    fill="none"
                    stroke={getColorStyle(item.color)}
                    strokeWidth={isHovered ? thickness + 10 : thickness}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                    onMouseEnter={() => setHoveredId(item._uid)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer"
                    style={{
                      transition:
                        "stroke-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease",
                      opacity: hoveredId && !isHovered ? 0.3 : 1,
                    }}
                  />
                );
              })}
            </g>

            {/* Separators */}
            <g transform={`rotate(-90 ${centerX} ${centerY})`} className="pointer-events-none">
              {(() => {
                let sepCumulative = 0;
                return items.map((item, idx) => {
                  const value = parseFloat(item.value || "0");
                  sepCumulative += value;
                  const angle = (sepCumulative / total) * 360;

                  const p1 = polarToCartesian(
                    centerX,
                    centerY,
                    radius - thickness / 2 - 5,
                    angle + 90
                  );
                  const p2 = polarToCartesian(
                    centerX,
                    centerY,
                    radius + thickness / 2 + 5,
                    angle + 90
                  );

                  return (
                    <line
                      key={`sep-${idx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="white"
                      strokeWidth="3"
                    />
                  );
                });
              })()}
            </g>
          </svg>
        </div>

        {/* Grid Legend */}
        <div className="grid w-full max-w-[800px] grid-cols-2 gap-x-12 gap-y-6 px-2 md:grid-cols-3 md:gap-x-5 md:gap-y-10 lg:grid-cols-4">
          {items.map((item) => {
            const isHovered = hoveredId === item._uid;
            const percentage = Math.round((parseFloat(item.value || "0") / total) * 100);

            return (
              <div
                key={`legend-${item._uid}`}
                className="group flex cursor-pointer items-center gap-4 transition-all duration-300"
                onMouseEnter={() => setHoveredId(item._uid)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  opacity: hoveredId && !isHovered ? 0.3 : 1,
                  transform: isHovered ? "translateX(6px)" : "none",
                }}
              >
                <div
                  className="h-4 w-4 shrink-0 rounded-full shadow-sm transition-transform duration-300 group-hover:scale-125"
                  style={{ backgroundColor: getColorStyle(item.color) }}
                />
                <div className="flex flex-col">
                  <span className="text-neutrals-500 text-[14px] leading-tight font-bold">
                    {item.label}
                  </span>
                  <span className="text-neutrals-500 text-[13px] font-medium">{percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footnote */}
      {blok.footnote && (
        <p className="disclaimerFootNote mt-12 border-t border-dashed border-[#E5E7EB] px-2 pt-8 italic opacity-60">
          {blok.footnote}
        </p>
      )}
    </section>
  );
}
