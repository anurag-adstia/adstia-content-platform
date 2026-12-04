import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { AboutTemplate, HomeTemplate } from "@/components/templates/SitePageTemplate";
import type { Page } from "@/payload/payload-types";

/** Home and About templates of the pages collection. */

// The hero's ZIP form uses the app router.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const page = (data: Partial<Page>): Page =>
  ({
    id: 1,
    name: "Page",
    createdAt: "2025-01-01T00:00:00.000Z",
    updatedAt: "2026-02-02T00:00:00.000Z",
    ...data,
  }) as Page;

type RichTextValue = NonNullable<
  NonNullable<NonNullable<Page["aboutSections"]>[number]["sectionWrapper"]>[number]["paragraph"]
>;

const text = (value: string) =>
  ({
    root: {
      type: "root",
      children: [{ type: "paragraph", children: [{ type: "text", text: value, format: 0 }] }],
    },
  }) as unknown as RichTextValue;

const html = (node: React.ReactNode) =>
  renderToStaticMarkup(<>{node}</>).replace(/<link rel="preload"[^>]*\/>/g, "");

describe("HomeTemplate", () => {
  it("renders the homepage hero and its sections in order", () => {
    const markup = html(
      <HomeTemplate
        doc={page({
          pageType: "home",
          sections: [
            {
              blockType: "homeHeroSection",
              heading: "Compare insurance",
              subheading: "Save today",
            },
            { blockType: "pageSection", title: "Why us" },
          ],
        })}
      />
    );

    expect(markup).toMatch(/^<div class="homePage"><section/);
    expect(markup).toContain('<h1 itemProp="headline"');
    expect(markup).toContain("Compare insurance");
    expect(markup).toContain("Save today");
    expect(markup.indexOf("Compare insurance")).toBeLessThan(markup.indexOf("Why us"));
  });
});

describe("AboutTemplate", () => {
  const about = page({
    pageType: "about",
    heroSection: {
      heroType: "hero-1",
      heroStyle: "dark",
      heading: "About us",
      heroBreadcrumb: true,
    },
    breadcrumbs: {
      position: "both",
      items: [{ id: "b", label: "About", link: { type: "custom", url: "/about" } }],
    },
    aboutSections: [
      {
        id: "g1",
        type: "row",
        layout: "2",
        bgColor: "medium",
        sectionWrapper: [
          {
            id: "s1",
            headline: "Our story",
            headlineSize: "headingMD",
            subheadline: text("Since 2020"),
            paragraph: text("We compare plans."),
          },
          { id: "s2", textAlign: "center", paragraph: text("No subheadline.") },
        ],
      },
    ],
  });

  it("renders the hero with breadcrumbs but no bylines or dates", () => {
    const markup = html(<AboutTemplate doc={about} />);
    expect(markup).toMatch(
      /^<article itemScope="" itemType="https:\/\/schema.org\/AboutPage" class="aboutPage"><header class="heroSection">/
    );
    expect(markup).toContain("About us");
    expect(markup).toContain('<span class="text-neutrals-50">About</span>');
    expect(markup).not.toContain("Written By");
    expect(markup).not.toContain("Updated");
  });

  it("renders each group of sections like the Storyblok sectionsWrapper", () => {
    const markup = html(<AboutTemplate doc={about} />);
    expect(markup).toContain('<section class="bg-neutrals-200">');
    expect(markup).toContain("sectionWrapper grid gap-6 items-center md:grid-cols-2");
    expect(markup).toContain('<h4 class="headingMD mb-4">Our story</h4><p>Since 2020</p>');
    // Space above the paragraph only when there is a subheadline.
    expect(markup).toContain('<div class="leading-relaxed mt-[32px]"><p>We compare plans.</p>');
    expect(markup).toContain('<div class="leading-relaxed "><p>No subheadline.</p>');
    expect(markup).toContain("text-center items-center");
  });

  it("omits the hero when the page has none", () => {
    expect(html(<AboutTemplate doc={page({ pageType: "about" })} />)).toBe(
      '<article itemScope="" itemType="https://schema.org/AboutPage" class="aboutPage"></article>'
    );
  });
});
