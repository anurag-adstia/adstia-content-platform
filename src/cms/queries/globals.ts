import "server-only";

import type { DataFromGlobalSlug } from "payload";
import { cache } from "react";

import { CACHE_TAGS } from "@/payload/cacheTags";

import { cached } from "../cache";
import { getPayloadClient } from "../client";
import type { ReadOptions } from "./pages";

type SiteGlobal = "site-navigation" | "site-schema";

const readGlobal = <G extends SiteGlobal>(slug: G) =>
  cache(async ({ draft = false }: ReadOptions = {}): Promise<DataFromGlobalSlug<G>> => {
    const read = async () =>
      (await getPayloadClient()).findGlobal({ slug, draft, depth: 2 }) as Promise<
        DataFromGlobalSlug<G>
      >;
    if (draft) return read();
    return cached(["global", slug], [CACHE_TAGS.global(slug)], read);
  });

/** Header (mega menu) and footer. */
export const getSiteNavigation = readGlobal("site-navigation");

/** Organization data for the site-wide JSON-LD. */
export const getSiteSchema = readGlobal("site-schema");
