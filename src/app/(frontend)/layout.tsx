import "@/styles/globals.css";
import StoryblokProvider from "@/components/StoryblokProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";
import { Inter, Roboto } from "next/font/google";
import { SEO_CONFIG } from "@/lib/seo.config";
import SchemaJson from "@/components/ui/SchemaJson";
import JsonLd from "@/components/ui/JsonLd";
import { headers } from "next/headers";
import Script from "next/script";
import { generatePageSchemas } from "@/lib/page-schemas";
import InitScript from "@/components/InitScript";
import LivePreviewListener from "@/components/LivePreviewListener";
import { getPageByPath, isDraftMode } from "@/cms";
import { buildPageSchemas } from "@/lib/content/pageSchemas";
import ClarityTracker from "@/components/ClarityTracker";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-heading",
});

export const metadata = SEO_CONFIG;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headersList = await headers();
  const url = headersList.get("x-url") || "";
  let storySlug = "home";
  const JITUS_EVENT_URL = process.env.NEXT_PUBLIC_JITSU_URL;
  const GTM_CONTAINER_ID = process.env.NEXT_PUBLIC_GTM_CONTAINER_ID;
  const IP_ADDRESS_API_KEY = process.env.NEXT_PUBLIC_IP_ADDRESS_API_KEY;

  try {
    const urlObj = new URL(url);
    const path = urlObj.pathname;
    storySlug = path === "/" ? "home" : path.replace(/^\//, "");
  } catch (e) {
    // Fallback to home if URL parsing fails
  }

  // Detect _storyblok param to decide version (draft vs published)
  const isDraft = url.includes("_storyblok=");
  const version = isDraft ? "draft" : "published";

  // Disable analytics (GTM / Google Analytics) on Storyblok preview URLs and localhost
  let hostname = "";
  try {
    hostname = new URL(url).hostname;
  } catch (e) {
    // ignore
  }
  const isStoryblokPreview = url.includes("_storyblok");
  const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";
  // Payload live preview / draft mode (enabled via /next/preview)
  const isPayloadPreview = await isDraftMode();
  const enableTracking = !isStoryblokPreview && !isLocalhost && !isPayloadPreview;

  // Fetch navigation data and the page's structured data in parallel
  const [navData, pageSchemas] = await Promise.all([
    fetchSiteNavigation(version),
    fetchPageSchemas(storySlug, version),
  ]);

  const siteNavigation = navData?.siteNavigation || null;
  const siteSchema = navData?.siteSchema || null;

  return (
    <StoryblokProvider>
      <html lang="en" suppressHydrationWarning>
        <head>
          {/* UA Parser */}
          <script
            id="ua-parser"
            src="https://cdn.jsdelivr.net/npm/ua-parser-js/dist/ua-parser.min.js"
          ></script>
          <script
            id="cf-variables"
            dangerouslySetInnerHTML={{
              __html: `
            window.cf_variable = {
             JITSU_EVENT_URL: "${JITUS_EVENT_URL}",
              GTM_ID: "${GTM_CONTAINER_ID}",
              IP_ADDRESS_API_KEY: "${IP_ADDRESS_API_KEY}"
            }
            `,
            }}
          ></script>

          <SchemaJson data={siteSchema} />
          {pageSchemas.map((schema: any, index: number) => (
            <JsonLd key={`page-schema-${index}`} data={schema} />
          ))}

          {/* Jitsu Script */}
          <script src="https://adstia-scripts.netlify.app/jitsu-script.js" />

          {/* Adstia Script */}
          <script src="https://adstia-scripts.netlify.app/adstia-scripts.js" />

          {/* GTM + Google Analytics — disabled on Storyblok preview URLs and localhost */}
          {enableTracking && (
            <>
              {/* GTAG */}
              <noscript>
                <iframe
                  src={`https://www.googletagmanager.com/ns.html?id=${GTM_CONTAINER_ID}`}
                  height="0"
                  width="0"
                  style={{ display: "none", visibility: "hidden" }}
                />
              </noscript>
              <script
                id="gtm-script"
                dangerouslySetInnerHTML={{
                  __html: `
                            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
                            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
                            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
                            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
                            })(window,document,'script','dataLayer', "${GTM_CONTAINER_ID}");
                          `,
                }}
              />

              <script
                id="google-analytics"
                dangerouslySetInnerHTML={{
                  __html: `
                        window.dataLayer = window.dataLayer || [];
                        function gtag(){window.dataLayer.push(arguments);}
                        gtag('js', new Date());
                        gtag('config', '${GTM_CONTAINER_ID}');
                      `,
                }}
              />

              {/* Ahrefs Web Analytics */}
              <Script
                src="https://analytics.ahrefs.com/analytics.js"
                data-key="6j5rPcl3zLinkEShmAwn1Q"
                strategy="afterInteractive"
              />
            </>
          )}
        </head>
        <body id="root" className={`${inter.variable} ${roboto.variable}`}>
          <Header data={siteNavigation} />
          {children}
          <Footer data={siteNavigation} />
          <InitScript />
          <ClarityTracker />
          {isPayloadPreview && <LivePreviewListener />}
        </body>
      </html>
    </StoryblokProvider>
  );
}

/**
 * The page's JSON-LD: from the Payload document when the page is in Payload (same lookup as
 * the page route), otherwise from the Storyblok story (until the cutover).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Storyblok JSON
async function fetchPageSchemas(slug: string, version: "draft" | "published"): Promise<any[]> {
  // Ignore system/well-known paths
  if (slug.startsWith(".well-known/") || slug.startsWith("api/")) {
    return [];
  }

  const match = await getPageByPath(slug, { draft: await isDraftMode() });
  if (match) return buildPageSchemas(match);

  const story = await fetchStoryblokStory(slug, version);
  return story ? generatePageSchemas(story) : [];
}

async function fetchStoryblokStory(slug: string, version: "draft" | "published") {
  const storyblokApi = getStoryblokApi();
  try {
    const { data } = await storyblokApi.get(`cdn/stories/${slug}`, {
      version: version,
      resolve_relations:
        "insurancePage.author,insurancePage.editor,insurancePage.reviewer,insurancePage.dataReviewer",
    });
    return data.story;
  } catch (error) {
    return null;
  }
}

async function fetchSiteNavigation(version: "draft" | "published" = "published") {
  const storyblokApi = getStoryblokApi();
  try {
    const { data: navData } = await storyblokApi.get(`cdn/stories/site-navigation`, {
      version: version,
    });
    const { data: schemaData } = await storyblokApi.get(`cdn/stories/site-schema`, {
      version: version,
    });
    return {
      siteNavigation: navData.story,
      siteSchema: schemaData.story,
    };
  } catch (error) {
    console.error("Could not fetch siteNavigation from Storyblok:", error);
    return null;
  }
}
