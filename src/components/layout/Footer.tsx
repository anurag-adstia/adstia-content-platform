import Link from "next/link";
import { SiteNavigationData } from "@/types/layout";
import { proxyImage } from "@/utils/proxyImage";
import { resolveUrl } from "@/utils/resolveUrl";

interface FooterProps {
  data: SiteNavigationData | null;
}

export default function Footer({ data }: FooterProps) {
  const content = data?.content?.mainFooter?.[0];
  const currentYear = new Date().getFullYear();

  if (!content) return null;

  return (
    <footer
      className="bg-white py-[48px] lg:py-[64px]"
      role="contentinfo"
    >
      <div className="container mx-auto max-w-7xl px-4 md:px-6">

        {/* Brand */}
        <div className="mb-6">
          {content.logo && (
            <div className="shrink-0">
              <Link href="/" aria-label="Affordable Plans Home">
                <img
                  src={proxyImage(content.logo.filename)}
                  alt={content.logo.alt || "Affordable Plans logo"}
                  className="w-auto max-w-56"
                />
              </Link>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <nav aria-label="Footer navigation">
          <div className="mb-6 grid grid-cols-2 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {content.footerItemBlocks?.map((group) => (
              <div key={group._uid}>
                <h4 className="paragraphMD text-[#100f0f] mb-4 font-bold tracking-wider uppercase">
                  {group.heading}
                </h4>
                <ul className="space-y-4">
                  {group.links?.map((link) => (
                    <li key={link._uid}>
                      <Link
                        href={resolveUrl(link.link.cached_url || "#")}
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
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-[32px] mb-6">
          <p className="paragraphSM text-neutrals-400 hover:text-primary-500 transition-colors duration-200">This website is operated by Tyler Victor Moallem and is not the Health Insurance Marketplace website. In offering this website, Tyler Victor Moallem is required to comply with all applicable federal law, including the standards established under 45 C.F.R. 155.220(c) and (d) and standards established under 45 C.F.R. 155.260 to protect the privacy and security of personally identifiable information.</p>
          <p className="paragraphSM text-neutrals-400 hover:text-primary-500 transition-colors duration-200">This website may not display all data on Affordable Plans being offered in your state through the Health Insurance Marketplace website. To see all available data on Affordable Plans options in your state, go to Health Insurance Marketplace website at HealthCare.gov. Affordableplans.net is an independent broker, Tyler Victor Moallem, and is licensed. Licenses available upon request. This website is privately owned and operated by Tyler Victor Moallem, a licensed insurance agent, NPN #16129631. License numbers are available upon request and are provided where required by law. Our residential California Insurance License #: 0H29378.</p>
        </div>
        {/* Legal + Copyright */}
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <nav
            aria-label="Legal navigation"
            className="flex flex-wrap justify-center gap-x-8 gap-y-4 md:justify-start"
          >
            {content.footerLegalMenu?.map((link) => (
              <Link
                key={link._uid}
                href={resolveUrl(link.link.cached_url || "#")}
                className="paragraphSM text-neutrals-900 hover:text-primary-500 font-bold whitespace-nowrap transition-colors duration-200"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="paragraphSM text-neutrals-400 text-center md:text-right">
            © {currentYear} Affordable Plans. All Rights Reserved.
          </div>
        </div>
      </div>
    </footer>

  );
}
