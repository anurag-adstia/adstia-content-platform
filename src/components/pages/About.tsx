import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { AboutBlok } from "./About.types";
import { generateBreadcrumbSchema, BreadcrumbItem } from "@/lib/schema.utils";
import JsonLd from "@/components/ui/JsonLd";

export default async function Page({ blok }: { blok: AboutBlok }) {
  const breadcrumbItems: BreadcrumbItem[] =
    blok.breadcrumbs?.[0]?.items?.map((item) => ({
      label: item.label,
      url: `/${item.link?.cached_url || ""}`,
    })) || [];

  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbItems);

  const aboutPageSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    mainEntity: {
      "@id": "https://affordableplans.net/#organization",
    },
  };

  return (
    <>
      <article itemScope itemType="https://schema.org/AboutPage" className="aboutPage">
        {blok.heroSection?.length && (
          <header className="heroSection">
            {blok.heroSection.map((hero: any) => (
              <StoryblokServerComponent
                key={hero._uid}
                blok={hero}
                breadcrumbs={blok.breadcrumbs}
              />
            ))}
          </header>
        )}

        {(blok.sections || blok.sectionsWrapper)?.map((section: any) => (
          <StoryblokServerComponent blok={section} key={section._uid} story={{ content: blok }} />
        ))}
      </article>
    </>
  );
}
