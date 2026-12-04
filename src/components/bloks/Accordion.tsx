"use client";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import AccordionView from "./AccordionView";

type AccordionItem = { _uid: string; Title: string; answer?: unknown };

interface AccordionBlok extends SbBlokData {
  _uid: string;
  component: "accordion";
  accordionItem?: AccordionItem[];
  accordianItem?: AccordionItem[];
}

/** Storyblok accordian / accordion. */
export default function Accordion({ blok }: { blok: AccordionBlok }) {
  const items = blok.accordionItem || blok.accordianItem;
  return (
    <AccordionView
      items={items?.map((item) => ({
        key: item._uid,
        title: item.Title,
        answer: <RichTextRenderer content={item.answer} />,
      }))}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
