"use client";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

import FaqView from "./FaqView";

interface FaqBlok extends SbBlokData {
  _uid: string;
  component: "faq";
  faqItem?: { _uid: string; question: string; answer?: unknown }[];
}

/** Storyblok faq. */
export default function Faq({ blok }: { blok: FaqBlok }) {
  return (
    <FaqView
      items={(blok.faqItem || []).map((item) => ({
        key: item._uid,
        question: item.question,
        answer: <RichTextRenderer content={item.answer} />,
      }))}
      editable={storyblokEditable(blok) as Record<string, string>}
    />
  );
}
