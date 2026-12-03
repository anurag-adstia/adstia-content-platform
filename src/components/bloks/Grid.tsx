import { StoryblokServerComponent } from "@storyblok/react/rsc";

interface GridBlok {
  columns?: Array<{
    _uid: string;
    [key: string]: unknown;
  }>;
}

export default function Grid({ blok }: { blok: GridBlok }) {
  return (
    <div className="grid">
      {blok.columns?.map((nestedBlok) => (
        <StoryblokServerComponent blok={nestedBlok} key={nestedBlok._uid} />
      ))}
    </div>
  );
}
