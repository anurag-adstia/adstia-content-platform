import { StoryblokServerComponent } from "@storyblok/react/rsc";
import { HomePageBlok } from "./Home.types";

export default async function Home({ blok }: { blok: HomePageBlok }) {
  // Collect all potential body/section fields from Storyblok JSON
  const sections = [...(blok.heroSection || []), ...(blok.body || []), ...(blok.sections || [])];

  return (
    <div className="homePage">
      {sections.map((section: any) => (
        <StoryblokServerComponent blok={section} key={section._uid} story={{ content: blok }} />
      ))}
    </div>
  );
}
