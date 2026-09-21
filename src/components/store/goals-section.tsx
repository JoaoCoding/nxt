import Image from "next/image";
import Link from "next/link";
import { SectionHeading } from "./section-heading";

/**
 * Segmentation par objectif (registre ESN), adaptée à NXT : chaque objectif
 * mélange volontairement Clothing et Nutrition pour faire le pont entre les
 * deux univers.
 */
const GOALS = [
  {
    title: "Prise de muscle",
    description: "Whey, créatine et vêtements pour l'entraînement lourd.",
    href: "/shop?kind=nutrition",
    image: "/placeholders/goal-muscle.svg",
  },
  {
    title: "Performance",
    description: "Activewear technique et pre-workout.",
    href: "/shop/activewear",
    image: "/placeholders/goal-performance.svg",
  },
  {
    title: "Discipline",
    description: "Les indispensables NXT du quotidien.",
    href: "/collections/best-sellers",
    image: "/placeholders/goal-discipline.svg",
  },
  {
    title: "Style",
    description: "Oversized, seamless, lifestyle.",
    href: "/shop/oversized",
    image: "/placeholders/goal-style.svg",
  },
];

export function GoalsSection() {
  return (
    <section className="nxt-container py-12 md:py-16">
      <SectionHeading title="Trouve ton objectif" description="Par besoin, pas par rayon" className="mb-6" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {GOALS.map((goal) => (
          <Link
            key={goal.title}
            href={goal.href}
            className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-xl bg-ink p-5"
          >
            <Image
              src={goal.image}
              alt=""
              fill
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 to-transparent" />
            <div className="relative z-10">
              <h3 className="text-base font-bold leading-tight text-paper">{goal.title}</h3>
              <p className="mt-1 hidden text-xs text-paper/70 md:block">{goal.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
