'use client';

import { useState, type ReactNode } from 'react';

/** One tab panel. */
export function TabsItemView({
  children,
  editable = {},
}: {
  children: ReactNode;
  editable?: Record<string, string>;
}) {
  return (
    <div {...editable} className={`tabsItem rounded-2xl`}>
      {children}
    </div>
  );
}

export type TabsViewItem = { key: string; label: string; content: ReactNode };

/** Tabs with one panel open. */
export function TabsView({
  items,
  initialIndex = 0,
  editable = {},
}: {
  items: TabsViewItem[];
  initialIndex?: number;
  editable?: Record<string, string>;
}) {
  const [active, setActive] = useState<number>(initialIndex);
  return (
    <div {...editable} className="tabs">
      <div className={`tabsWrapper`}>
        <div className="flex w-full justify-center">
          <div className="bg-neutrals-50 inline-flex items-center justify-center overflow-hidden rounded-full border border-neutral-200">
            {items.map((item, index) => (
              <button
                key={item.key}
                type="button"
                className={`cursor-pointer p-[14px] text-[16px] font-semibold transition ${
                  active === index
                    ? 'bg-primary-500 rounded-full text-white'
                    : 'text-neutrals-500 rounded-full bg-transparent'
                }`}
                onClick={() => setActive(index)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        {/* Active tab content */}
        <div className="pt-6">{items[active]?.content}</div>
      </div>
    </div>
  );
}
