import Image from "next/image";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { getAnnouncement, getHeroSlides } from "@/modules/content/settings";
import {
  addHeroSlideAction,
  deleteHeroSlideAction,
  moveHeroSlideAction,
  updateAnnouncementAction,
  updateHeroSlideAction,
  uploadHeroImageAction,
} from "@/modules/admin/content/actions";

export default async function AdminContentPage() {
  await requirePermission("content:write");
  const [announcement, slides] = await Promise.all([getAnnouncement(), getHeroSlides()]);

  return (
    <div>
      <AdminPageHeader
        title="Contenus"
        description="Bandeau d'annonce et slides de la page d'accueil."
      />

      {/* BANDEAU D'ANNONCE */}
      <section className="mb-10 max-w-3xl rounded-xl border border-line bg-paper p-6">
        <h2 className="nxt-display mb-1 text-lg">Bandeau du haut</h2>
        <p className="mb-5 text-sm text-muted">La bande noire affichée tout en haut du site.</p>

        <form action={updateAnnouncementAction} className="flex flex-col gap-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="enabled" defaultChecked={announcement.enabled} className="accent-ink" />
            Afficher le bandeau
          </label>
          <div>
            <Label htmlFor="text">Texte</Label>
            <Input id="text" name="text" defaultValue={announcement.text} maxLength={160} />
          </div>
          <div>
            <Label htmlFor="href">Lien (optionnel)</Label>
            <Input id="href" name="href" defaultValue={announcement.href} placeholder="/collections/archive-001" />
          </div>
          <Button type="submit" className="w-fit">
            Enregistrer
          </Button>
        </form>
      </section>

      {/* SLIDES DU HERO */}
      <section className="max-w-5xl">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="nxt-display text-lg">Hero de l&apos;accueil</h2>
            <p className="text-sm text-muted">
              {slides.length} slide{slides.length > 1 ? "s" : ""} — ils défilent automatiquement toutes les 6 secondes.
            </p>
          </div>
          <form action={addHeroSlideAction}>
            <Button type="submit" variant="outline">
              Ajouter un slide
            </Button>
          </form>
        </div>

        <div className="flex flex-col gap-5">
          {slides.map((slide, index) => (
            <div key={slide.id} className="rounded-xl border border-line bg-paper p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">Slide {index + 1}</span>
                <div className="flex items-center gap-2">
                  <form action={moveHeroSlideAction}>
                    <input type="hidden" name="id" value={slide.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button type="submit" disabled={index === 0} className="text-xs font-semibold text-muted hover:text-ink disabled:opacity-30">
                      ↑ Monter
                    </button>
                  </form>
                  <form action={moveHeroSlideAction}>
                    <input type="hidden" name="id" value={slide.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      disabled={index === slides.length - 1}
                      className="text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                    >
                      ↓ Descendre
                    </button>
                  </form>
                  <form action={deleteHeroSlideAction}>
                    <input type="hidden" name="id" value={slide.id} />
                    <button type="submit" disabled={slides.length <= 1} className="text-xs font-semibold text-muted hover:text-danger disabled:opacity-30">
                      Supprimer
                    </button>
                  </form>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-[240px_1fr]">
                {/* Visuel */}
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-bone">
                    <Image src={slide.imageUrl || "/placeholders/hero.svg"} alt="" fill sizes="240px" className="object-cover" />
                  </div>
                  <form action={uploadHeroImageAction} className="mt-2 flex flex-col gap-2" encType="multipart/form-data">
                    <input type="hidden" name="id" value={slide.id} />
                    <Input type="file" name="file" accept="image/*" required className="text-xs" />
                    <Button type="submit" size="sm" variant="subtle">
                      Remplacer l&apos;image
                    </Button>
                  </form>
                </div>

                {/* Contenu */}
                <form action={updateHeroSlideAction} className="flex flex-col gap-4">
                  <input type="hidden" name="id" value={slide.id} />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor={`eyebrow-${slide.id}`}>Sur-titre</Label>
                      <Input id={`eyebrow-${slide.id}`} name="eyebrow" defaultValue={slide.eyebrow} placeholder="Nouveau drop — Archive 001" />
                    </div>
                    <div>
                      <Label htmlFor={`title-${slide.id}`}>Titre</Label>
                      <Input id={`title-${slide.id}`} name="title" defaultValue={slide.title} required />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor={`subtitle-${slide.id}`}>Sous-titre</Label>
                    <Textarea id={`subtitle-${slide.id}`} name="subtitle" rows={2} defaultValue={slide.subtitle} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor={`ctaLabel-${slide.id}`}>Bouton principal</Label>
                      <Input id={`ctaLabel-${slide.id}`} name="ctaLabel" defaultValue={slide.ctaLabel} placeholder="Acheter" />
                    </div>
                    <div>
                      <Label htmlFor={`ctaHref-${slide.id}`}>Lien du bouton</Label>
                      <Input id={`ctaHref-${slide.id}`} name="ctaHref" defaultValue={slide.ctaHref} placeholder="/shop/clothing" />
                    </div>
                    <div>
                      <Label htmlFor={`secondaryLabel-${slide.id}`}>Bouton secondaire</Label>
                      <Input id={`secondaryLabel-${slide.id}`} name="secondaryLabel" defaultValue={slide.secondaryLabel} />
                    </div>
                    <div>
                      <Label htmlFor={`secondaryHref-${slide.id}`}>Lien secondaire</Label>
                      <Input id={`secondaryHref-${slide.id}`} name="secondaryHref" defaultValue={slide.secondaryHref} />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" name="showCountdown" defaultChecked={slide.showCountdown} className="accent-ink" />
                    Afficher le compte à rebours de la précommande en cours
                  </label>

                  <Button type="submit" className="w-fit">
                    Enregistrer ce slide
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
