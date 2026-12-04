import Link from "next/link";
import clsx from "clsx";

import { getStoryblokHref } from "@/utils/storyblokLink";

/** One breadcrumb (neutral shape: Storyblok and Payload both map to it). */
export interface BreadcrumbLink {
  key: string;
  label: string;
  href: string;
}

interface BreadcrumbsProps {
  items?: BreadcrumbLink[];
  isLight?: boolean;
  className?: string;
}

/** Storyblok breadcrumb_item list → breadcrumbs. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped Storyblok JSON
export const breadcrumbsFromStory = (items?: any[]): BreadcrumbLink[] | undefined =>
  items?.map((item) => ({ key: item._uid, label: item.label, href: getStoryblokHref(item.link) }));

export default function Breadcrumbs({ items, isLight = false, className }: BreadcrumbsProps) {
  if (!items || items.length === 0) return null;

  const textClass = isLight ? "text-neutrals-500" : "text-neutrals-50";
  const separatorClass = isLight ? "text-neutrals-400" : "text-neutrals-300";
  const hoverClass = "hover:underline";

  return (
    <nav className={clsx("flex items-center gap-2 text-sm", className)}>
      {/* Home Link */}
      <div className="flex items-center gap-2">
        <Link href="/" className={clsx(textClass, hoverClass)}>
          Home
        </Link>
        <span className={separatorClass}>/</span>
      </div>

      {/* Trail */}
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <div key={item.key} className="flex items-center gap-2">
            {isLast ? (
              <span className={textClass}>{item.label}</span>
            ) : (
              <Link href={item.href} className={clsx(textClass, hoverClass)}>
                {(() => {
                  const label = item.label;
                  const href = item.href;
                  if (href === "/car-insurance" && label.includes("Homeowners"))
                    return "Car Insurance";
                  if (href === "/homeowners-insurance" && label.includes("Car"))
                    return "Homeowners Insurance";
                  return label;
                })()}
              </Link>
            )}
            {!isLast && <span className={separatorClass}>/</span>}
          </div>
        );
      })}
    </nav>
  );
}
