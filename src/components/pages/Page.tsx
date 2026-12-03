import { StoryblokServerComponent } from "@storyblok/react/rsc";

interface PageBlok {
  body?: Array<{
    _uid: string;
    [key: string]: unknown;
  }>;
  contentSections?: Array<{
    _uid: string;
    [key: string]: unknown;
  }>;
}

export default function Page({ blok }: { blok: PageBlok | any }) {
  return (
    <article>
      {blok.body?.map((nestedBlok: any) => (
        <StoryblokServerComponent
          blok={nestedBlok}
          key={nestedBlok._uid}
          productType={blok.productType}
        />
      ))}
      {blok.contentSections?.map((nestedBlok: any) => (
        <StoryblokServerComponent
          blok={nestedBlok}
          key={nestedBlok._uid}
          productType={blok.productType}
        />
      ))}
    </article>
  );
}
