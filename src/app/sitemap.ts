import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { createServiceClient } from "@/lib/supabase/server";
import { getNutritionEnabled } from "@/modules/content/settings";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = createServiceClient();
  const nutritionEnabled = await getNutritionEnabled();

  const [{ data: products }, { data: categories }, { data: collections }] = await Promise.all([
    nutritionEnabled
      ? db.from("products").select("slug, updated_at").eq("status", "active")
      : db.from("products").select("slug, updated_at").eq("status", "active").neq("kind", "nutrition"),
    nutritionEnabled
      ? db.from("categories").select("slug, updated_at").eq("is_visible", true)
      : db.from("categories").select("slug, updated_at").eq("is_visible", true).neq("kind", "nutrition"),
    db.from("collections").select("slug, updated_at").eq("is_visible", true),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/new`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/collections`, changeFrequency: "weekly", priority: 0.7 },
    ...(nutritionEnabled ? [{ url: `${SITE_URL}/performance`, changeFrequency: "weekly" as const, priority: 0.8 }] : []),
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.4 },
    ...["mentions-legales", "cgv", "confidentialite", "cookies", "livraison", "retours", "contact"].map((slug) => ({
      url: `${SITE_URL}/pages/${slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.2,
    })),
  ];

  const productRoutes: MetadataRoute.Sitemap = (products ?? []).map((p) => ({
    url: `${SITE_URL}/products/${p.slug}`,
    lastModified: p.updated_at,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = (categories ?? []).map((c) => ({
    url: `${SITE_URL}/shop/${c.slug}`,
    lastModified: c.updated_at,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const collectionRoutes: MetadataRoute.Sitemap = (collections ?? []).map((c) => ({
    url: `${SITE_URL}/collections/${c.slug}`,
    lastModified: c.updated_at,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticRoutes, ...productRoutes, ...categoryRoutes, ...collectionRoutes];
}
