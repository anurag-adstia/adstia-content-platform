import type { Metadata } from "next";

export const SEO_CONFIG: Metadata = {
  title: {
    default: "Affordable Plans",
    template: "%s | Affordable Plans",
  },
  description: "Find affordable plans for your needs",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://affordableplans.net/",
    siteName: "Affordable Plans",
    images: [
      {
        url: "https://affordableplans.net/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Affordable Plans",
      },
    ],
  },
  twitter: {
    site: "@affordableplans",
    creator: "@affordableplans",
    card: "summary_large_image",
  },
  verification: {
    google: "googleecf84382c903c91c.html",
  },
};
