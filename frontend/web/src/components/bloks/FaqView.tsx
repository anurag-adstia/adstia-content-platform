'use client';
import { useState, type ReactNode } from 'react';

export type FaqViewItem = { key: string; question: string; answer: ReactNode };

/** FAQ list (one answer open at a time). Neutral props, shared by Storyblok and the CMS. */
export default function FaqView({
  items,
  editable = {},
}: {
  items: FaqViewItem[];
  editable?: Record<string, string>;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div {...editable} className="accordion" itemScope itemType="https://schema.org/FAQPage">
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.key}
            className="border-neutrals-200 border-b pb-[32px] last:mb-[24px] last:border-b-0"
            itemScope
            itemProp="mainEntity"
            itemType="https://schema.org/Question"
          >
            {/* Header: the question is an H3 (under the section's H2), its button inside, the
                accordion pattern. It looks as before: the site's heading rules (font, margin)
                are outside Tailwind's layers, so they are overridden with !important. */}
            <h3 className="m-0! [font-family:inherit]!">
              <button
                type="button"
                className="flex w-full cursor-pointer items-center justify-between pt-[24px] text-left font-semibold"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
              >
                <span itemProp="name">{item.question}</span>
                <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
              </button>
            </h3>

            {/* Content */}
            <div
              className={`contentMain overflow-hidden transition-all duration-300 ${
                isOpen ? 'max-h-[2000px] pt-[16px] opacity-100' : 'max-h-0 opacity-0'
              }`}
              itemScope
              itemProp="acceptedAnswer"
              itemType="https://schema.org/Answer"
            >
              <div itemProp="text">{item.answer}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
