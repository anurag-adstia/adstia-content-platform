/* eslint-disable @typescript-eslint/no-explicit-any -- walks untyped Storyblok JSON */
import { getSectionHeading } from "@/utils/getSectionHeading";

import type { TocItem } from "./TableOfContentsView";

export interface Section {
  _uid: string;
  component: string;
  anchor?: string;
  includeTableContent?: boolean;
  content?: any;
  contentSection?: Section[];
  contentSections?: Section[];
}

/**
 * Table-of-contents entries from Storyblok content sections: every contentSection (also inside
 * wrappers) that is marked for the table of contents and has an anchor and an h2.
 */
export function tocItemsFromSections(sections?: Section[]): TocItem[] {
  const getAllContentSections = (items: Section[]): Section[] => {
    let result: Section[] = [];
    if (!items || !Array.isArray(items)) return result;
    items.forEach((item) => {
      if (item.component === "contentSection") {
        result.push(item);
      } else {
        const nestedItems =
          item.contentSection ||
          item.contentSections ||
          (item as any).content_section ||
          (item as any).content_sections;
        if (Array.isArray(nestedItems)) {
          result = result.concat(getAllContentSections(nestedItems));
        }
      }
    });
    return result;
  };

  const flattenedSections = sections ? getAllContentSections(sections) : [];

  return (
    flattenedSections
      ?.filter(
        (section) =>
          section.component === "contentSection" && section.includeTableContent && section.anchor
      )
      ?.map((section) => {
        const title = getSectionHeading(section.content);

        if (!title) return null;

        return {
          anchor: section.anchor!,
          title,
        };
      })
      ?.filter((item): item is { anchor: string; title: string } => item !== null) ?? []
  );
}
