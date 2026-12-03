"use client";
import { useState } from "react";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { generateFaqSchema } from "@/lib/schema.utils";
import JsonLd from "../ui/JsonLd";

interface FaqBlok extends SbBlokData {
  _uid: string;
  component: "faq";
  faqItem?: any[];
}

export default function Faq({ blok }: { blok: FaqBlok }) {
  const editable = storyblokEditable(blok);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqItems = blok.faqItem || (blok as any).faqItem || [];
  const faqSchema = generateFaqSchema(faqItems);

  return (
    <div
      {...storyblokEditable(blok)}
      className="accordion"
      itemScope
      itemType="https://schema.org/FAQPage"
    >
      {faqItems.map((item: any, index: number) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item._uid}
            className="border-neutrals-200 border-b pb-[32px] last:mb-[24px] last:border-b-0"
            itemScope
            itemProp="mainEntity"
            itemType="https://schema.org/Question"
          >
            {/* Header */}
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between pt-[24px] text-left font-semibold"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
            >
              <span itemProp="name">{item.question}</span>
              <span>{isOpen ? "−" : "+"}</span>
            </button>

            {/* Content */}
            <div
              className={`contentMain overflow-hidden transition-all duration-300 ${isOpen ? "max-h-[2000px] pt-[16px] opacity-100" : "max-h-0 opacity-0"
                }`}
              itemScope
              itemProp="acceptedAnswer"
              itemType="https://schema.org/Answer"
            >
              <div itemProp="text">
                <RichTextRenderer content={item.answer} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
