import Script from "next/script";

interface SchemaJsonProps {
  data: any;
}

export default function SchemaJson({ data }: SchemaJsonProps) {
  if (!data?.content) return null;

  const content = data.content;

  // Dynamically build Organization Schema
  const organizationLog = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": "https://affordableplans.net/#organization",
    name: content.name,
    legalName: content.legalName,
    url: content.url,
    logo: content.logo?.filename,
    description: content.description,
    foundingDate: content.foundingDate,
    address: {
      "@type": "PostalAddress",
      streetAddress: content.streetAddress,
      addressLocality: content.addressLocality,
      addressRegion: content.addressRegion,
      postalCode: content.postalCode,
      addressCountry: content.addressCountry,
    },
    contactPoint: content.contactPointBlock?.map((cp: any) => ({
      "@type": "ContactPoint",
      telephone: cp.telephone,
      contactType: cp.contactType,
      contactOption: cp.contactOption,
      areaServed: cp.areaServed,
      availableLanguage: cp.availableLanguage,
      description: cp.description,
    })),
    sameAs: content.sameAsBlock?.[0]?.item?.split("\n").filter((url: string) => url.trim() !== ""),
    founder: content.founderBlock?.map((f: any) => ({
      "@type": "Person",
      name: f.name,
      jobTitle: f.jobTitle,
    })),
  };

  return (
    <>
      <Script
        id="dynamic-organization-schema"
        type="application/ld+json"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLog) }}
      />
    </>
  );
}
