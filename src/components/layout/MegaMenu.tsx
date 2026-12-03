"use client";

import Link from "next/link";
import { NavItem } from "@/types/layout";
import { resolveUrl } from "@/utils/resolveUrl";
import { proxyImage } from "@/utils/proxyImage";

interface MegaMenuProps {
  item: NavItem;
  isOpen: boolean;
}

export default function MegaMenu({ item, isOpen }: MegaMenuProps) {
  if (!isOpen || !item.megaMenu?.[0]) return null;

  const megaMenu = item.megaMenu[0];
  const promo = megaMenu.promo?.[0];

  return (
    <div className="border-neutrals-100 animate-in fade-in slide-in-from-top-1 absolute top-[70px] left-1/2 z-100 w-full max-w-[1024px] -translate-x-1/2 rounded-b-2xl border bg-white shadow-xl duration-200">
      <div className="flex p-4">
        {/* Left Promo Card */}
        {promo && (
          <div className="bg-primary-50 flex w-[250px] shrink-0 flex-col overflow-hidden rounded-2xl shadow-sm">
            {promo.image?.filename ? (
              <img
                src={proxyImage(promo.image.filename)}
                alt={promo.image.alt || promo.title}
                className="h-[180px] w-full object-cover"
              />
            ) : (
              <div className="bg-primary-200 h-4 w-full" /> // Minimal top bar if no image
            )}
            <div className="flex flex-1 flex-col gap-[8px] p-4">
              <h5 className="headingXS text-neutrals-500">{promo.title}</h5>
              <p className="paragraphSM text-neutrals-500">{promo.description}</p>
              <Link
                href={resolveUrl(promo.ctaLink?.cached_url)}
                className="bg-secondary-400 hover:bg-secondary-500 inline-block rounded-full px-8 py-3.5 text-center font-bold text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
                data-cta="get-quote"
              >
                {promo.ctaText || "Compare Quotes"}
              </Link>
            </div>
          </div>
        )}

        {/* Right Columns */}
        <div className="grid flex-1 grid-cols-1 md:grid-cols-3">
          {megaMenu.Columns?.map((group) => (
            <div key={group._uid} className="px-[8px]">
              <h4 className="paragraphMD p-[12px] uppercase">{group.heading}</h4>
              <ul className="space-y-4">
                {group.links?.map((link) => (
                  <li key={link._uid} className="mb-0">
                    <Link
                      href={resolveUrl(link.link.cached_url)}
                      className="paragraphMD text-neutrals-500 hover:bg-primary-50 hover:text-primary-500 inline-block rounded-[14px] bg-transparent px-[12px] py-[8px] transition-all hover:translate-x-1"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
