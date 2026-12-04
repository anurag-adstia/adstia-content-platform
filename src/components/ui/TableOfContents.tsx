"use client";

import { tocItemsFromSections, type Section } from "./tocItems";
import TableOfContentsView from "./TableOfContentsView";

export default function TableOfContents({
  sections,
  className,
}: {
  sections?: Section[];
  className?: string;
}) {
  return <TableOfContentsView items={tocItemsFromSections(sections)} className={className} />;
}
