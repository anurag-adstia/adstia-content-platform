'use client';
import { useState, type ReactNode } from 'react';
import { PlusIcon, MinusIcon } from '@/icons';

export type AccordionViewItem = { key: string; title: string; answer: ReactNode };

/** Accordion (one item open at a time). Neutral props, shared by Storyblok and the CMS. */
export default function AccordionView({
  items,
  editable = {},
}: {
  items?: AccordionViewItem[];
  editable?: Record<string, string>;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div {...editable} className="accordion mb-8 space-y-4">
      {items?.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.key}
            className={`bg-neutrals-50 mx-auto w-full max-w-[600px] rounded-2xl border p-6 shadow-[0_2px_4px_0_rgba(0,0,0,0.05),0_1px_2px_0_rgba(20,20,20,0.05)] transition-all duration-300 md:max-w-3xl ${isOpen ? 'border-primary-400' : 'border-neutrals-200'} `}
          >
            {/* Header */}
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between text-left font-semibold"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              aria-expanded={isOpen}
            >
              <span>{item.title}</span>
              <span className="border-primary-400 rounded-full border p-[5px] transition-all duration-300">
                {isOpen ? <MinusIcon /> : <PlusIcon />}
              </span>
            </button>

            {/* Content */}
            {isOpen && <div className="contentMain pt-4 text-left">{item.answer}</div>}
          </div>
        );
      })}
    </div>
  );
}
