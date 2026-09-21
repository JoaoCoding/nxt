import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/constants";

type SeoOverride = {
  title?: string | null;
  description?: string | null;
  ogImageUrl?: string | null;
  canonicalPath?: string | null;
  noIndex?: boolean | null;
} | null;

export function buildMetadata(opts: {
  title: string;
  description: string;
  path: string;
  seo?: SeoOverride;
  imageUrl?: string | null;
  type?: "website" | "article" | "product";
}): Metadata {
  const title = opts.seo?.title || opts.title;
  const description = opts.seo?.description || opts.description;
  const canonicalPath = opts.seo?.canonicalPath || opts.path;
  const image = opts.seo?.ogImageUrl || opts.imageUrl || "/og-default.jpg";
  const noIndex = Boolean(opts.seo?.noIndex);

  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  return {
    title: fullTitle,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title: fullTitle,
      description,
      url: `${SITE_URL}${canonicalPath}`,
      siteName: SITE_NAME,
      images: [{ url: image.startsWith("http") ? image : `${SITE_URL}${image}` }],
      locale: "fr_FR",
      type: opts.type === "product" ? "website" : opts.type ?? "website",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.startsWith("http") ? image : `${SITE_URL}${image}`],
    },
  };
}
