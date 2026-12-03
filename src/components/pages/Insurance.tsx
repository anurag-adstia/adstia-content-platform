import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { InsuranceBlok } from "./Insurance.types";
import { AuthorStory } from "./Author.types";
import { getStoryblokApi, STORYBLOK_VERSION } from "@/lib/storyblok";
import {
  extractTextFromRichText,
} from "@/lib/schema.utils";

export default async function Page({
  blok,
  author,
}: {
  blok: InsuranceBlok;
  author?: AuthorStory;
}) {
  const sections = blok.pageSection || (blok as any).page_section;

  const stateList = blok.stateList;
  const statePage = blok.statePage;
  if (stateList || statePage) {
    const inject = (obj: any) => {
      if (!obj || typeof obj !== "object") return;
      if (Array.isArray(obj)) return obj.forEach(inject);
      if (obj.component) {
        if (stateList) obj.stateList = stateList;
        if (statePage) obj.statePage = statePage;
      }
      Object.values(obj).forEach(inject);
    };
    inject(blok);
  }

  // Resolve authors, editors, and reviewers
  const rawAuthors = Array.isArray(blok.author) ? blok.author : [];
  const rawEditors = Array.isArray(blok.editor) ? blok.editor : [];
  const rawReviewers = Array.isArray(blok.reviewer) ? blok.reviewer : [];

  const resolvedAuthors = rawAuthors.filter((a): a is AuthorStory => typeof a === "object");
  const resolvedEditors = rawEditors.filter((e): e is AuthorStory => typeof e === "object");
  const resolvedReviewers = rawReviewers.filter((r): r is AuthorStory => typeof r === "object");

  // Helper to map an AuthorStory to a Schema.org Person object
  const mapPersonToSchema = (person: AuthorStory, defaultJobTitle: string) => ({
    "@type": "Person",
    name: person.name,
    url: `https://affordableplans.net/author/${person.full_slug}`,
    image: person.content.profileImage?.filename,
    jobTitle: defaultJobTitle,
    description: extractTextFromRichText(person.content.shortBio),
    worksFor: {
      "@id": "https://affordableplans.net/#organization",
    },
  });

  // Fetch all articles for RelatedArticles component
  const storyblokApi = getStoryblokApi();
  let allArticles: any[] = [];
  try {
    const { data } = await storyblokApi.get(`cdn/stories`, {
      version: STORYBLOK_VERSION,
      per_page: 100,
      resolve_relations: "insurancePage.author",
      filter_query: {
        component: {
          in: "insurancePage,page",
        },
      },
    });
    allArticles = data.stories
      .filter((s: any) => ["insurancePage", "page"].includes(s.content.component))
      .map((s: any) => ({
        ...s.content,
        uuid: s.uuid,
        fullSlug: s.full_slug,
        vertical: s.content.productType || s.content.vertical,
        featuredImage: s.content.featuredImage || s.content.seoImage,
        title: s.content.title || s.name,
        lastUpdated: s.content.lastEditorialUpdate || s.first_published_at || s.published_at,
      }));
  } catch (error) {
    console.error("Error fetching all articles:", error);
  }

  return (
    <>
      <article itemScope className="insurance-page">
        <header>
          <section className="heroSection" data-section="heroSection">
            {blok.heroSection?.map((nestedBlok) => (
              <StoryblokServerComponent
                blok={nestedBlok}
                key={nestedBlok._uid}
                breadcrumbs={blok.breadcrumbs}
                author={resolvedAuthors[0]}
                authors={resolvedAuthors}
                editors={resolvedEditors}
                reviewers={resolvedReviewers}
                lastEditorialUpdate={blok.lastEditorialUpdate}
                first_published_at={blok.first_published_at}
                disableLastUpdated={blok.disableLastUpdated}
                productType={blok.productType}
              />
            ))}
          </section>
        </header>

        {sections?.map((nestedBlok: any) => (
          <StoryblokServerComponent
            blok={nestedBlok}
            key={nestedBlok._uid}
            allArticles={allArticles}
            story={{ content: blok }}
            productType={blok.productType}
          />
        ))}
        {blok.contentSections?.map((nestedBlok: any) => (
          <StoryblokServerComponent
            blok={nestedBlok}
            key={nestedBlok._uid}
            showLastUpdatedBelowHero={blok.showLastUpdatedBelowHero}
            resolvedAuthors={resolvedAuthors}
            resolvedEditors={resolvedEditors}
            resolvedReviewers={resolvedReviewers}
            lastEditorialUpdate={blok.lastEditorialUpdate}
            first_published_at={blok.first_published_at}
            disableLastUpdated={blok.disableLastUpdated}
            allArticles={allArticles}
            story={{ content: blok }}
            productType={blok.productType}
          />
        ))}
      </article>
    </>
  );
}
