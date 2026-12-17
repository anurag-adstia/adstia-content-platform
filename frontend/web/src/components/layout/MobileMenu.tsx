'use client';

import { ChevronDown, CloseIcon } from '@/icons';
import type { NavImage, NavItem } from '@/types/layout';
import { fixedImage, fluidImage } from '@/utils/responsiveImage';
import Link from 'next/link';
import { useState } from 'react';

interface MobileMenuProps {
  logo?: NavImage | null;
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
                {...fixedImage(logo.url, 224, { lazy: false })}
                alt={logo.alt || 'Logo'}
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
          {content.map((item) => (
            <div key={item.key} className="border-b border-white/10 last:border-0">
              <button
                onClick={() => setExpandedItem(expandedItem === item.key ? null : item.key)}
                className="flex w-full items-center justify-between py-5 text-lg font-bold text-white"
              >
                <span>{item.label}</span>
                {item.megaMenu && (
                  <ChevronDown
                    width="14"
                    height="8"
                    viewBox="0 0 14 8"
                    className={`transition-transform duration-200 ${expandedItem === item.key ? 'rotate-180' : ''}`}
                  />
                )}
              </button>

              {/* Accordion Content */}
              {expandedItem === item.key && item.megaMenu && (
                <div className="animate-in fade-in slide-in-from-top-2 pb-6">
                  <div className="overflow-hidden rounded-2xl bg-white p-1 shadow-inner">
                    {/* Content Card (inside expanded section) */}
                    {item.megaMenu.promo && (
                      <div className="bg-primary-50 mb-6 overflow-hidden rounded-xl">
                        {item.megaMenu.promo.image?.url && (
                          <img
                            {...fluidImage(item.megaMenu.promo.image.url, '100vw')}
                            alt={item.megaMenu.promo.title ?? ''}
                            className="h-[180px] w-full object-cover"
                          />
                        )}
                        <div className="p-5">
                          <h3 className="headingXS text-neutrals-900 mb-2 font-bold">
                            {item.megaMenu.promo.title}
                          </h3>
                          <p className="paragraphXS text-neutrals-500 mb-4">
                            {item.megaMenu.promo.description}
                          </p>
                          <Link
                            href={item.megaMenu.promo.ctaHref}
                            onClick={onClose}
                            className="bg-secondary-400 block rounded-full px-6 py-3 text-center font-bold text-white"
                          >
                            {item.megaMenu.promo.ctaText || 'Learn More'}
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Links */}
                    <div className="space-y-8 px-5 pb-5">
                      {item.megaMenu.columns.map((group) => (
                        <div key={group.key}>
                          <h4 className="paragraphXS text-neutrals-900 mb-4 font-bold tracking-widest uppercase">
                            {group.heading}
                          </h4>
                          <ul className="space-y-4">
                            {group.links.map((link) => (
                              <li key={link.key}>
                                <Link
                                  href={link.href}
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
