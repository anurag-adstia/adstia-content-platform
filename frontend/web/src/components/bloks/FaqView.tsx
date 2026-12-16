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
    <div
      {...editable}
      className="accordion mb-6 flex flex-col gap-4"
      itemScope
      itemType="https://schema.org/FAQPage"
    >
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.key}
            className="border-neutrals-200 rounded-2xl border bg-white shadow-[0_2px_8px_rgba(16,24,40,0.06)]"
            itemScope
            itemProp="mainEntity"
            itemType="https://schema.org/Question"
          >
            {/* Header: the question is an H3 (under the section's H2), its button inside, the
                accordion pattern. The site's heading rules (font, margin) are outside
                Tailwind's layers, so they are overridden with !important. */}
            <h3 className="m-0! [font-family:inherit]!">
              <button
                type="button"
                className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-5 text-left text-base leading-snug font-medium text-neutral-900 md:px-6 md:py-6 md:text-lg"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
              >
                <span itemProp="name">{item.question}</span>
                <PlusCircle open={isOpen} />
              </button>
            </h3>

            {/* Content */}
            <div
              className={`contentMain overflow-hidden px-5 transition-all duration-300 md:px-6 ${
                isOpen ? 'max-h-[2000px] pb-5 opacity-100 md:pb-6' : 'max-h-0 opacity-0'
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

/** The open/close sign: a blue circle with + (closed) or − (open). */
function PlusCircle({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 28"
      className="text-primary-400 size-7 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="14" cy="14" r="13" />
      <path d="M8.5 14h11" />
      {!open && <path d="M14 8.5v11" />}
    </svg>
  );
}
