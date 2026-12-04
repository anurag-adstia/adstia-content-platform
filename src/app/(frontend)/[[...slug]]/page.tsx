import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";
import { StoryblokServerComponent, StoryblokStory } from "@storyblok/react/rsc";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SEO_CONFIG } from "@/lib/seo.config";
import { replaceShortcodes } from "@/utils/replaceShortcodes";
import { proxyImage } from "@/utils/proxyImage";
import { headers } from "next/headers";
import { getPageByPath, isDraftMode } from "@/cms";
import { renderTemplate } from "@/components/templates";
import { buildPageMetadata } from "@/lib/content/metadata";
import { getPayloadStory } from "@/lib/payload/pages";

interface PageProps {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const headerList = await headers();
  const { slug } = await params;
  const storySlug = slug && slug.length > 0 ? slug.join("/") : "home";

  // Ignore system/well-known paths
  if (storySlug.startsWith(".well-known/")) {
    return { title: "404 - Page Not Found" };
  }

  // CMS pages: metadata straight from the document.
  const match = await getPageByPath(storySlug, { draft: await isDraftMode() });
  if (match) {
    return buildPageMetadata(replaceShortcodes(match.doc, {}), {
      host: headerList.get("host"),
      canonical: headerList.get("x-url") || "",
    });
  }

  try {
    const { data: rawData } = await fetchStory(storySlug);
    const data = replaceShortcodes(rawData, {});
    const story = data.story;
    const content = story.content;

    const title = content?.metaTitle || story.name;
    const description = content?.metaDescription || "Find affordable plans for your needs";
    const image = proxyImage(content?.seoImage?.filename);
    const imageAlt = content?.seoImage?.alt;
    const noIndex = content?.preventIndex === true;

    return {
      ...SEO_CONFIG,
      title,
      description,
      openGraph: {
        ...SEO_CONFIG.openGraph,
        title,
        description,
        images: image
          ? [{ url: `https://${headerList.get("host")}${image}`, alt: imageAlt || title }]
          : SEO_CONFIG.openGraph?.images,
      },
      twitter: {
        ...SEO_CONFIG.twitter,
        // @ts-ignore - Twitter metadata has slightly different structure in native API
        title,
        description,
        images: image ? [`https://${headerList.get("host")}${image}`] : SEO_CONFIG.twitter?.images,
      },
      robots: {
        index: !noIndex,
        follow: !noIndex,
      },
      alternates: {
        canonical: headerList.get("x-url") || "",
      },
    };
  } catch (error) {
    return SEO_CONFIG;
  }
}

export default async function Page({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const storySlug = slug && slug.length > 0 ? slug.join("/") : "home";

  // Ignore system/well-known paths
  if (storySlug.startsWith(".well-known/")) {
    notFound();
  }

  // CMS pages with a native template (P2: ported template by template).
  const match = await getPageByPath(storySlug, { draft: await isDraftMode() });
  const native = match
    ? renderTemplate(
        { ...match, doc: replaceShortcodes(match.doc, resolvedSearchParams) },
        resolvedSearchParams
      )
    : null;
  if (native) return <main id="main-content">{native}</main>;

  // Everything else: CMS pages through the Storyblok adapter, then Storyblok itself.
  try {
    const { data: rawData, source } = await fetchStory(storySlug);
    const data = replaceShortcodes(rawData, resolvedSearchParams);

    // Inject story metadata into content so components can access it via 'blok'
    if (data.story && data.story.content) {
      data.story.content.first_published_at = data.story.first_published_at;
      data.story.content.lastEditorialUpdate = data.story.updated_at;
      data.story.content.published_at = data.story.published_at;
      data.story.content.updated_at = data.story.updated_at;
      data.story.content.uuid = data.story.uuid;
      data.story.content.vertical = data.story.content.productType;
      data.story.content.fullSlug = data.story.full_slug;
      data.story.content._name = data.story.name;
    }

    return (
      <main id="main-content">
        {source === "payload" ? (
          <StoryblokServerComponent blok={data.story.content} searchParams={resolvedSearchParams} />
        ) : (
          <StoryblokStory story={data.story} searchParams={resolvedSearchParams} />
        )}
      </main>
    );
  } catch (error) {
    console.error(`Error fetching story for slug: ${storySlug}`, error);
    notFound();
  }
}

/**
 * Payload first, then Storyblok. Pages created in Payload (or migrated to it) win; everything
 * else keeps coming from Storyblok until the migration is done. Payload stories are converted
 * to Storyblok's shape (see src/lib/payload/toStoryblok.ts) so the same components render them.
 */
async function fetchStory(
  slug: string
): Promise<{ data: { story: any }; source: "payload" | "storyblok" }> {
  const payloadStory = await getPayloadStory(slug);
  if (payloadStory) return { data: { story: payloadStory }, source: "payload" };
  const { data } = await fetchData(slug);
  return { data, source: "storyblok" };
}

async function fetchData(slug: string) {
  const storyblokApi = getStoryblokApi();
  return await storyblokApi.get(`cdn/stories/${slug}`, {
    version: STORYBLOK_VERSION,
    resolve_relations:
      "carrierPage.author,carrierPage.editor,carrierPage.reviewer,carrierPage.dataReviewer,insurancePage.author,insurancePage.editor,insurancePage.reviewer,insurancePage.dataReviewer,DetailedCarrierCardItem.carrierReference,shortCarrierCardItem.carrierReference",
  });
}
