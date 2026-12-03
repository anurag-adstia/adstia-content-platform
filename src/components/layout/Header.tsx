"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { NavItem, SiteNavigationData } from "@/types/layout";
import MegaMenu from "./MegaMenu";
import MobileMenu from "./MobileMenu";
import { ChevronDown, CloseIcon, HamburgerIcon } from "@/icons";
import { resolveUrl } from "@/utils/resolveUrl";
import { proxyImage } from "@/utils/proxyImage";

interface HeaderProps {
  data: SiteNavigationData | null;
}
export default function Header({ data }: HeaderProps) {
  const content = data?.content;
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
  }, [isMobileMenuOpen]);

  if (!content) return null;

  const mainMenu = content.mainMenu;


  return (
    <header className="bg-primary-600 fixed top-0 z-200 w-full" data-section="header">
      <div className="container mx-auto flex h-[70px] max-w-7xl items-center justify-between px-4 md:px-6 lg:justify-normal">
        {/* Logo */}
        {content.logo && (
          <div className="shrink-0">
            <Link href="/">
              <img
                src={proxyImage(content.logo.filename)}
                alt={content.logo.alt || ""}
                className="h-9 w-auto"
              />
            </Link>
          </div>
        )}

        {/* Desktop Navigation */}
        <nav className="ml-10 hidden h-full items-center gap-4 lg:flex" aria-label="Main navigation">
          {mainMenu?.map((item: NavItem) => (
            <div
              key={item._uid}
              className="group flex h-full items-center"
              onMouseEnter={() => setActiveMenu(item._uid)}
              onMouseLeave={() => setActiveMenu(null)}
            >
              <Link
                href={resolveUrl(item.link.cached_url)}
                className="text-neutrals-50 hover:bg-primary-500 flex items-center gap-1.5 rounded-[14px] bg-transparent px-[12px] py-[4px] text-[16px] leading-[1.8] font-medium tracking-[-0.32px] transition-all duration-200"
              >
                <span>{item.label}</span>
                {item.megaMenu && item.megaMenu.length > 0 && (
                  <ChevronDown
                    className={`transition-transform duration-200 ${activeMenu === item._uid ? "rotate-180" : ""}`}
                  />
                )}
              </Link>

              {/* Mega Menu Integration */}
              {item.megaMenu && item.megaMenu.length > 0 && (
                <MegaMenu item={item} isOpen={activeMenu === item._uid} />
              )}
            </div>
          ))}
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-white lg:hidden"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <CloseIcon width="30" height="30" /> : <HamburgerIcon />}
          </button>
        </div>
      </div>
      <MobileMenu
        logo={content.logo}
        content={mainMenu}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </header>
  );
}
