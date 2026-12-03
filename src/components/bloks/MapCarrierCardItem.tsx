"use client";

import { useState, useMemo, useEffect } from "react";
import { storyblokEditable } from "@storyblok/react";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { scaleLinear } from "d3-scale";
import { StatePrice } from "@/lib/db_queries";
import { FIPS_TO_STATE, STATE_NAME_TO_CODE } from "@/lib/state-mapping";

const geoUrl = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

interface MapCarrierCardItemProps {
  blok: any;
  statePrices: StatePrice[];
  productType?: string;
}

type CoverageType = "liability" | "full";

export default function MapCarrierCardItem({
  blok,
  statePrices: initialPrices,
  productType,
}: MapCarrierCardItemProps) {
  const [mounted, setMounted] = useState(false);
  const [coverageType, setCoverageType] = useState<CoverageType>("full");
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [statePrices, setStatePrices] = useState<StatePrice[]>(initialPrices || []);
  const [isLoading, setIsLoading] = useState(!initialPrices);

  useEffect(() => {
    setMounted(true);

    // If we don't have prices from server (e.g. in Storyblok Preview), fetch them client-side
    if (!initialPrices || initialPrices.length === 0) {
      const carrierSlug = blok.carrier_config?.carrier;
      if (carrierSlug) {
        setIsLoading(true);
        const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:4000";
        const params = new URLSearchParams({ page_slug: carrierSlug });
        fetch(`${API_BASE_URL}/api/carriers/state-prices?${params.toString()}`)
          .then((res) => res.json())
          .then((data) => {
            if (Array.isArray(data.prices)) {
              setStatePrices(data.prices);
            }
          })
          .catch((err) => {
            /* Client-side fetch failed */
          })
          .finally(() => setIsLoading(false));
      }
    } else {
      setStatePrices(initialPrices);
      setIsLoading(false);
    }
  }, [initialPrices, blok.carrier_config?.carrier]);

  // Performance monitor (removed console)
  useEffect(() => { }, [statePrices, mounted]);

  const pricesByState = useMemo(() => {
    const map: Record<string, StatePrice> = {};
    if (statePrices && Array.isArray(statePrices)) {
      statePrices.forEach((sp) => {
        map[sp.state_code.trim().toUpperCase()] = sp;
      });
    }
    return map;
  }, [statePrices]);

  const stats = useMemo(() => {
    const prices = Array.isArray(statePrices) ? statePrices : [];
    const values = prices
      .map((sp) =>
        parseFloat(coverageType === "full" ? sp.full_coverage_price : sp.liability_price)
      )
      .filter((v) => !isNaN(v));

    if (values.length === 0) return { min: 0, max: 0, avg: 0 };

    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b, 0) / values.length,
    };
  }, [statePrices, coverageType]);

  const colorScale = useMemo(() => {
    return scaleLinear<string>()
      .domain([stats.min, stats.avg, stats.max])
      .range(["#DBEAFE", "#3B82F6", "#1E40AF"]);
  }, [stats]);

  const getColor = (stateCode: string) => {
    const priceObj = pricesByState[stateCode];
    if (!priceObj) return "#F1F5F9"; // Light gray for no data

    const price = parseFloat(
      coverageType === "full" ? priceObj.full_coverage_price : priceObj.liability_price
    );
    if (isNaN(price)) return "#F1F5F9";

    return colorScale(price);
  };

  const handleMouseMove = (e: React.MouseEvent, stateName: string, price: number | null) => {
    setHoveredState(stateName + (price ? `: $${Math.round(price).toLocaleString()}` : ""));
    setTooltipPos({ x: e.clientX, y: e.clientY });
  };

  if (!mounted)
    return (
      <div
        {...storyblokEditable(blok)}
        className="bg-neutrals-50 min-h-10 animate-pulse rounded-3xl"
      />
    );

  return (
    <div
      {...storyblokEditable(blok)}
      className="border-neutrals-200 mx-auto mb-8 w-full rounded-4xl border bg-white p-4 font-sans shadow-sm md:p-6"
    >
      <div className="flex flex-col items-start justify-center gap-4 md:flex-row md:items-center">
        <div className="bg-neutrals-100 border-neutrals-200 flex rounded-full border p-1">
          <button
            onClick={() => setCoverageType("liability")}
            className={`cursor-pointer rounded-full px-5 py-2 text-sm font-bold transition-all duration-200 ${coverageType === "liability" ? "text-primary-500 bg-white shadow-sm" : "text-neutrals-500 hover:text-neutrals-700"}`}
          >
            Liability Only
          </button>
          <button
            onClick={() => setCoverageType("full")}
            className={`cursor-pointer rounded-full px-5 py-2 text-sm font-bold transition-all duration-200 ${coverageType === "full" ? "text-primary-500 bg-white shadow-sm" : "text-neutrals-500 hover:text-neutrals-700"}`}
          >
            Full Coverage
          </button>
        </div>
      </div>

      <div className="bg-neutrals-50/50 relative mx-auto w-full max-w-[900px] overflow-visible rounded-2xl">
        <ComposableMap projection="geoAlbersUsa" className="h-auto w-full">
          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => {
                // Try lookup by FIPS first, then by name
                const stateCode = FIPS_TO_STATE[geo.id] || STATE_NAME_TO_CODE[geo.properties.name];

                if (!stateCode) {
                  // console.warn(`[Map] No state code found for geo.id: ${geo.id}, name: ${geo.properties.name}`);
                  return null;
                }

                const priceObj = pricesByState[stateCode];
                const price = priceObj
                  ? parseFloat(
                    coverageType === "full"
                      ? priceObj.full_coverage_price
                      : priceObj.liability_price
                  )
                  : null;

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={getColor(stateCode)}
                    stroke="#FFFFFF"
                    strokeWidth={0.5}
                    style={{
                      default: { outline: "none" },
                      hover: { fill: "#FBBF24", outline: "none", cursor: "pointer" },
                      pressed: { outline: "none" },
                    }}
                    onMouseMove={(e) => handleMouseMove(e, geo.properties.name, price)}
                    onMouseLeave={() => setHoveredState(null)}
                  />
                );
              })
            }
          </Geographies>
        </ComposableMap>

        {hoveredState && (
          <div
            className="text-neutrals-900 border-neutrals-200 pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+12px)] transform rounded-lg border bg-white px-3 py-2 shadow-xl transition-transform duration-75"
            style={{ left: tooltipPos.x, top: tooltipPos.y }}
          >
            <p className="m-0 text-xs font-bold">{hoveredState}</p>
          </div>
        )}
      </div>

      <div className="border-neutrals-100 flex flex-col items-center justify-between gap-8 border-t pt-4 md:flex-row">
        <div className="flex flex-col gap-3">
          <span className="text-neutrals-400 text-[10px] font-bold tracking-widest uppercase">
            Price Spectrum
          </span>
          <div className="flex items-center gap-3">
            <span className="text-neutrals-500 text-xs font-bold">
              ${Math.round(stats.min).toLocaleString()}
            </span>
            <div className="flex h-3 w-48 overflow-hidden rounded-full shadow-inner">
              <div className="h-full w-full bg-gradient-to-r from-[#DBEAFE] via-[#3B82F6] to-[#1E40AF]"></div>
            </div>
            <span className="text-neutrals-500 text-xs font-bold">
              ${Math.round(stats.max).toLocaleString()}
            </span>
          </div>
        </div>

        {/*<div className="flex items-center gap-4 bg-primary-50 px-6 py-4 rounded-2xl border border-primary-100">
                    <div>
                        <p className="paragraphSM-bold text-neutrals-900 noMargin">National Average</p>
                        <p className="paragraphLG-bold text-primary-600 noMargin">${Math.round(stats.avg).toLocaleString()}</p>
                    </div>
                    <button className="ml-4 bg-primary-500 text-white px-6 py-2 rounded-full text-sm font-bold hover:bg-primary-600 transition-all shadow-md active:scale-95">
                        Compare Rates
                    </button>
                </div>
                */}
      </div>

      <p className="text-neutrals-400 mt-6 text-center text-[11px] italic">
        * Rates based on available insurance data for {(statePrices || []).length} states. Actual
        premiums may vary based on individual factors.
      </p>
    </div>
  );
}
