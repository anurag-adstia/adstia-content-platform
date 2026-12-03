"use client";

import { useState } from "react";
import { storyblokEditable, SbBlokData, StoryblokComponent } from "@storyblok/react";
import RichTextRenderer from "@/components/ui/RichTextRenderer";

export function TabsItem({ blok }: { blok: any }) {
  return (
    <div {...storyblokEditable(blok)} className={`tabsItem rounded-2xl`}>
      <RichTextRenderer content={blok.content} />
    </div>
  );
}

interface TabsBlok extends SbBlokData {
  _uid: string;
  component: "tabs";
  //defaultTab?: number;
  items?: any[];
}

export default function Tabs({ blok }: { blok: TabsBlok }) {
  const editable = storyblokEditable(blok);
  const [active, setActive] = useState<number>(
    typeof blok.defaultTab === "number" ? blok.defaultTab : 0
  );
  return (
    <div {...storyblokEditable(blok)} className="tabs">
      <div className={`tabsWrapper`}>
        <div className="flex w-full justify-center">
          <div className="bg-neutrals-50 inline-flex items-center justify-center overflow-hidden rounded-full border border-neutral-200">
            {blok.items?.map((item: any, index: number) => (
              <button
                key={item._uid}
                type="button"
                className={`cursor-pointer p-[14px] text-[16px] font-semibold transition ${active === index
                    ? "bg-primary-500 rounded-full text-white"
                    : "text-neutrals-500 rounded-full bg-transparent"
                  }`}
                onClick={() => setActive(index)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {/* Active tab content */}
        <div className="pt-6">
          {blok.items?.[active] && <StoryblokComponent blok={blok.items[active]} />}
        </div>
      </div>
    </div>
  );
}
