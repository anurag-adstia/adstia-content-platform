"use client";

import { ChevronDown, CloseIcon } from "@/icons";
import { NavItem } from "@/types/layout";
import { proxyImage } from "@/utils/proxyImage";
import { resolveUrl } from "@/utils/resolveUrl";
import Link from "next/link";
import { useState } from "react";

interface MobileMenuProps {
  logo?: {
    filename: string;
    alt?: string;
  };
  content: NavItem[];
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileMenu({ logo, content, isOpen, onClose }: MobileMenuProps) {
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  if (!isOpen) return null;
  return (
    <div className="animate-in slide-in-from-right fixed inset-0 z-300 overflow-y-auto bg-white duration-300">
      {/* Mobile Header (matches design) */}
      <div className="bg-primary-600 sticky top-0 z-10 flex h-[70px] items-center justify-between px-6">
        {logo && (
          <div className="shrink-0">
            <Link href="/" onClick={onClose}>
              <img
                src={
                  proxyImage(
                    logo?.filename
                    || "https://a.storyblok.com/f/304104/555x105/9217e57c86/logo-white.png"
                  )
                }
                alt={logo?.alt || "Logo"}
                className="h-9 w-auto"
              />
            </Link>
          </div>
        )}

        <div className="flex items-center gap-4">
          <button onClick={onClose} className="p-2 text-white">
            <CloseIcon />
          </button>
        </div>
      </div>

      <div className="bg-primary-600 flex min-h-[calc(100vh-80px)] flex-col px-6 py-8">
        {/* Accordion Menu */}
        <div className="flex-1">
          {content?.map((item: NavItem) => (
            <div key={item._uid} className="border-b border-white/10 last:border-0">
              <button
                onClick={() => setExpandedItem(expandedItem === item._uid ? null : item._uid)}
                className="flex w-full items-center justify-between py-5 text-lg font-bold text-white"
              >
                <span>{item.label}</span>
                {item.megaMenu && item.megaMenu.length > 0 && (
                  <ChevronDown
                    width="14"
                    height="8"
                    viewBox="0 0 14 8"
                    className={`transition-transform duration-200 ${expandedItem === item._uid ? "rotate-180" : ""}`}
                  />
                )}
              </button>

              {/* Accordion Content */}
              {expandedItem === item._uid && item.megaMenu?.[0] && (
                <div className="animate-in fade-in slide-in-from-top-2 pb-6">
                  <div className="overflow-hidden rounded-2xl bg-white p-1 shadow-inner">
                    {/* Content Card (inside expanded section) */}
                    {item.megaMenu[0].promo?.[0] && (
                      <div className="bg-primary-50 mb-6 overflow-hidden rounded-xl">
                        {item.megaMenu[0].promo[0].image?.filename && (
                          <img
                            src={proxyImage(item.megaMenu[0].promo[0].image.filename)}
                            alt={item.megaMenu[0].promo[0].title}
                            className="h-[180px] w-full object-cover"
                          />
                        )}
                        <div className="p-5">
                          <h3 className="headingXS text-neutrals-900 mb-2 font-bold">
                            {item.megaMenu[0].promo[0].title}
                          </h3>
                          <p className="paragraphXS text-neutrals-500 mb-4">
                            {item.megaMenu[0].promo[0].description}
                          </p>
                          <Link
                            href={resolveUrl(item.megaMenu[0].promo[0].ctaLink?.cached_url)}
                            onClick={onClose}
                            className="bg-secondary-400 block rounded-full px-6 py-3 text-center font-bold text-white"
                          >
                            {item.megaMenu[0].promo[0].ctaText || "Learn More"}
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Links */}
                    <div className="space-y-8 px-5 pb-5">
                      {item.megaMenu[0].Columns?.map((group) => (
                        <div key={group._uid}>
                          <h4 className="paragraphXS text-neutrals-900 mb-4 font-bold tracking-widest uppercase">
                            {group.heading}
                          </h4>
                          <ul className="space-y-4">
                            {group.links?.map((link) => (
                              <li key={link._uid}>
                                <Link
                                  href={resolveUrl(link.link.cached_url)}
                                  onClick={onClose}
                                  className="paragraphSM text-neutrals-500 block"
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
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
