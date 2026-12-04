import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import QuickFactsView from "./QuickFactsView";

interface QuickFactsBlok extends SbBlokData {
  _uid: string;
  component: "quickFacts";
  title?: string;
  ariaLabel?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Storyblok rich text
  items?: any;
}

/** Storyblok quickFacts. */
export default function QuickFacts({ blok }: { blok: QuickFactsBlok }) {
  return (
    <QuickFactsView
      anchor={blok.anchor?.toString()}
      ariaLabel={blok.ariaLabel}
      title={blok.title}
      items={blok.items ? <RichTextRenderer content={blok.items} /> : undefined}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
