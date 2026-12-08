import Link from 'next/link';
import type { SiteNavigation } from '@/types/layout';
import { fixedImage } from '@/utils/responsiveImage';

interface FooterProps {
  data: SiteNavigation | null;
}

export default function Footer({ data }: FooterProps) {
  const content = data?.footer;
  const currentYear = new Date().getFullYear();

  if (!content) return null;

  return (
    <footer className="bg-white py-[48px] lg:py-[64px]" role="contentinfo">
      <div className="container mx-auto max-w-7xl px-4 md:px-6">
        {/* Brand */}
        <div className="mb-6">
          {content.logo && (
            <div className="shrink-0">
              <Link href="/" aria-label={`${data.siteName} home`}>
                <img
                  {...fixedImage(content.logo.url, 224)}
                  alt={content.logo.alt || `${data.siteName} logo`}
                  className="w-auto max-w-56"
                />
              </Link>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <nav aria-label="Footer navigation">
          <div className="mb-6 grid grid-cols-2 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {content.columns.map((group) => (
              <div key={group.key}>
                <h4 className="paragraphMD text-[#100f0f] mb-4 font-bold tracking-wider uppercase">
                  {group.heading}
                </h4>
                <ul className="space-y-4">
                  {group.links.map((link) => (
                    <li key={link.key}>
                      <Link
                        href={link.href}
                        className="paragraphSM text-neutrals-400 hover:text-primary-500 transition-colors duration-200"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        {/* Divider */}
        <div className="border-neutrals-200 mb-6 border-t border-dashed" />
        {content.disclaimer && (
          <div className="footerDisclaimer paragraphSM text-neutrals-400 mx-auto mb-6 flex max-w-7xl flex-col items-center justify-center gap-[32px]">
            {content.disclaimer}
          </div>
        )}
        {/* Legal + Copyright */}
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap justify-center gap-x-8 gap-y-4 md:justify-start"
          >
            {content.legal.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                className="paragraphSM text-neutrals-900 hover:text-primary-500 font-bold whitespace-nowrap transition-colors duration-200"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="paragraphSM text-neutrals-400 text-center md:text-right">
            © {currentYear} {data.siteName}. All Rights Reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
