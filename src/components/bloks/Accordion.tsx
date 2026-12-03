"use client";
import { useState } from "react";
import { storyblokEditable, SbBlokData } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";
import { PlusIcon, MinusIcon } from "@/icons";

interface AccordionBlok extends SbBlokData {
  _uid: string;
  component: "accordion";
  accordionItem?: any[];
}

export default function Accordion({ blok }: { blok: AccordionBlok }) {
  const editable = storyblokEditable(blok);
  const [openIndex, setOpenIndex] = useState<number | null>(null);


  const accordionItems = blok.accordionItem || (blok as any).accordianItem;

  return (
    <div {...storyblokEditable(blok)} className="accordion mb-8 space-y-4">
      {accordionItems?.map((item: any, index: number) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item._uid}
            className={`max-w-[600px] md:max-w-3xl w-full mx-auto bg-neutrals-50 rounded-2xl border p-6 shadow-[0_2px_4px_0_rgba(0,0,0,0.05),0_1px_2px_0_rgba(20,20,20,0.05)] transition-all duration-300 ${isOpen ? "border-primary-400" : "border-neutrals-200"} `}
          >
            {/* Header */}
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between text-left font-semibold"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
            >
              <span>{item.Title}</span>
              <span className="border-primary-400 rounded-full border p-[5px] transition-all duration-300">
                {isOpen ? <MinusIcon /> : <PlusIcon />}
              </span>
            </button>

            {/* Content */}
            {isOpen && (
              <div className="text-left contentMain pt-4">
                <RichTextRenderer content={item.answer} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
