import Link from "next/link";
import { getStoryblokHref } from "@/utils/storyblokLink";
import clsx from "clsx";

interface BreadcrumbItem {
  _uid: string;
  label: string;
  link?: any;
  [key: string]: any;
}

interface BreadcrumbsProps {
  items?: BreadcrumbItem[];
  isLight?: boolean;
  className?: string;
}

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
          <div key={item._uid} className="flex items-center gap-2">
            {isLast ? (
              <span className={textClass}>{item.label}</span>
            ) : (
              <Link href={getStoryblokHref(item.link)} className={clsx(textClass, hoverClass)}>
                {(() => {
                  let label = item.label;
                  const href = getStoryblokHref(item.link);
                  if (href === "/car-insurance" && label.includes("Homeowners")) return "Car Insurance";
                  if (href === "/homeowners-insurance" && label.includes("Car")) return "Homeowners Insurance";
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
