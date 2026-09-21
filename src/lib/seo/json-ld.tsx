import { SITE_NAME, SITE_URL, SOCIAL_LINKS } from "@/lib/constants";

function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
  );
}

export function OrganizationJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/logo.png`,
        sameAs: Object.values(SOCIAL_LINKS),
      }}
    />
  );
}

export function WebsiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/shop?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; path: string }[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: item.name,
          item: `${SITE_URL}${item.path}`,
        })),
      }}
    />
  );
}

export function ProductJsonLd({
  name,
  description,
  images,
  sku,
  brand,
  path,
  offers,
}: {
  name: string;
  description: string;
  images: string[];
  sku: string;
  brand: string;
  path: string;
  offers: { priceCents: number; currency: string; availability: "InStock" | "OutOfStock" | "PreOrder"; url?: string }[];
}) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Product",
        name,
        description,
        image: images,
        sku,
        brand: { "@type": "Brand", name: brand },
        offers: offers.map((offer) => ({
          "@type": "Offer",
          priceCurrency: offer.currency,
          price: (offer.priceCents / 100).toFixed(2),
          availability: `https://schema.org/${offer.availability}`,
          url: offer.url ?? `${SITE_URL}${path}`,
        })),
      }}
    />
  );
}
