import Image from "next/image";
import Link from "next/link";
import { SectionHeading } from "./section-heading";

/**
 * Section "objectifs" façon ESN (segmentation par but plutôt que par
 * catégorie produit) — adaptée à NXT pour faire le pont entre Clothing et
 * Nutrition : chaque objectif mélange volontairement les deux univers.
 */
const GOALS = [
  {
    title: "Prise de muscle",
    description: "Whey, créatine et vêtements construits pour l'entraînement lourd.",
    href: "/shop?kind=nutrition",
    image: "https://picsum.photos/seed/nxt-goal-muscle/700/900",
  },
  {
    title: "Performance",
    description: "Activewear technique et pre-workout pour tenir la cadence.",
    href: "/shop/activewear",
    image: "https://picsum.photos/seed/nxt-goal-performance/700/900",
  },
  {
    title: "Discipline",
    description: "Les indispensables NXT, portés par ceux qui ne sautent pas de séance.",
    href: "/collections/best-sellers",
    image: "https://picsum.photos/seed/nxt-goal-discipline/700/900",
  },
  {
    title: "Style",
    description: "Oversized, seamless, lifestyle — NXT en dehors de la salle aussi.",
    href: "/shop/oversized",
    image: "https://picsum.photos/seed/nxt-goal-style/700/900",
  },
];

export function GoalsSection() {
  return (
    <section className="nxt-container py-16 md:py-24">
      <SectionHeading eyebrow="Trouve ton objectif" title="Pourquoi tu progresses" className="mb-10" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {GOALS.map((goal) => (
          <Link key={goal.title} href={goal.href} className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-xl bg-ink">
            <Image
              src={goal.image}
              alt=""
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover opacity-70 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-55"
            />
            <div className="relative z-10 p-4">
              <h3 className="font-display text-lg font-black leading-tight text-paper md:text-xl">{goal.title}</h3>
              <p className="mt-1 hidden text-xs text-paper/70 md:block">{goal.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
