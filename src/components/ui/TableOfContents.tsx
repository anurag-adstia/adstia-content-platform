"use client";

import { useState } from "react";
import { getSectionHeading } from "@/utils/getSectionHeading";
import Button from "@/components/ui/Button";
import { ChevronDown } from "@/icons";

interface Section {
  _uid: string;
  component: string;
  anchor?: string;
  includeTableContent?: boolean;
  content?: any;
  contentSection?: Section[];
  contentSections?: Section[];
}

export default function TableOfContents({
  sections,
  className,
}: {
  sections?: Section[];
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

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

  const items =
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
      ?.filter((item): item is { anchor: string; title: string } => item !== null) ?? [];

  if (!items.length) return null;

  return (
    <>
      {/* Desktop Version */}
      <nav aria-label="Table of contents"
        className={`TableOfContents bg-neutrals-50 hidden flex-col rounded-2xl shadow-[0_8px_8px_0_rgba(0,0,0,0.05),0_2px_4px_0_rgba(0,0,0,0.04)] lg:flex ${className || ""}`}
      >
        <div className="TableOfContentsHeader border-b border-neutral-200 p-4">
          <p className="paragraph-bold text-neutrals-500 font-semibold">Table of Contents</p>
        </div>
        <div className="TableOfContentsContent p-4">
          <ol className="list-inside list-decimal space-y-2">
            {items.map((item) => (
              <li key={item.anchor}>
                <a
                  href={`#${item.anchor}`}
                  className="hover:text-primary-400 text-neutrals-500 paragraphMD underline"
                >
                  {item.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      {/* Mobile Version - Fixed Bottom */}
      <div className="border-neutrals-200 fixed bottom-0 left-0 z-100 w-full border-t bg-white shadow-[0_-4px_10px_rgba(0,0,0,0.1)] lg:hidden">
        {/* Expanded List */}
        <div
          className={`overflow-hidden bg-white transition-all duration-300 ease-in-out ${isOpen ? "max-h-[70vh] opacity-100" : "max-h-0 opacity-0"
            }`}
        >
          <div className="border-neutrals-100 border-b p-6">
            <ol className="space-y-4">
              {items.map((item) => (
                <li key={item.anchor}>
                  <a
                    href={`#${item.anchor}`}
                    onClick={() => setIsOpen(false)}
                    className="text-neutrals-500 paragraphMD hover:text-primary-400 block"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Bottom Trigger Bar */}
        <div className="flex h-[80px] items-center justify-between px-6 py-4">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-neutrals-500 paragraphMD flex items-center gap-2 font-bold"
          >
            <span>Table of contents</span>
            <ChevronDown
              width="12"
              height="8"
              viewBox="0 0 12 8"
              className={`transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>

          <Button
            text="Compare quotes"
            href="#zipCode" // Anchoring to the zip form as most quote CTAs do here
            variant="primary"
            className="w-auto! rounded-full! px-6! py-3! text-sm!"
          />
        </div>
      </div>
    </>
  );
}
