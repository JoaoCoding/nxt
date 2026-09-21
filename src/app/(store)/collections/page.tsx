import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/lib/seo/json-ld";
import { buildMetadata } from "@/lib/seo/metadata";
import { listCollections } from "@/modules/catalog/queries";

export const metadata: Metadata = buildMetadata({
  title: "Collections",
  description: "Toutes les collections et drops NXT : Archive, Training, Performance et plus.",
  path: "/collections",
});

export default async function CollectionsPage() {
  const collections = await listCollections();

  return (
    <div className="nxt-container py-10 md:py-16">
      <BreadcrumbJsonLd items={[{ name: "Accueil", path: "/" }, { name: "Collections", path: "/collections" }]} />
      <h1 className="mb-10 font-display text-4xl font-black tracking-tight md:text-5xl">Collections</h1>

      <div className="grid gap-6 md:grid-cols-2">
        {collections.map((collection) => (
          <Link
            key={collection.id}
            href={`/collections/${collection.slug}`}
            className="group relative flex aspect-[16/10] flex-col justify-end overflow-hidden rounded-2xl bg-ink p-8"
          >
            {collection.imageUrl && (
              <Image
                src={collection.imageUrl}
                alt={collection.name}
                fill
                className="object-cover opacity-60 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-50"
              />
            )}
            <div className="relative z-10 text-paper">
              <h2 className="font-display text-2xl font-black md:text-3xl">{collection.name}</h2>
              {collection.description && <p className="mt-1 max-w-sm text-sm text-paper/70">{collection.description}</p>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
