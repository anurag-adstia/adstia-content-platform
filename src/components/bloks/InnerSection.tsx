"use client";

import TableOfContents from "@/components/ui/TableOfContents";
import { SbBlokData } from "@storyblok/react";

interface InnerSectionBlok extends SbBlokData {
  _uid: string;
  component: "innerSection";
  contentSections?: any[];
}

export default function InnerSection({ blok }: { blok: InnerSectionBlok }) {
  return (
    <div className="tocWrapper basis-1/6 px-4">
      <TableOfContents sections={blok.contentSections} />
    </div>
  );
}
