import { NextResponse } from "next/server";
import { listProducts } from "@/modules/catalog/queries";

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Les noms qui commencent par la saisie passent devant, puis ceux qui la contiennent en début de mot. */
function relevance(name: string, q: string) {
  const n = normalize(name);
  if (n.startsWith(q)) return 0;
  if (n.split(/\s+/).some((w) => w.startsWith(q))) return 1;
  return 2;
}

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ results: [] });

  const { products, total } = await listProducts({ search: q, limit: 50 });
  const nq = normalize(q);

  const results = products
    .sort((a, b) => relevance(a.name, nq) - relevance(b.name, nq))
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      kind: p.kind,
      priceFromCents: p.priceFromCents,
      imageUrl: p.image?.url ?? null,
    }));

  return NextResponse.json({ results, total });
}
