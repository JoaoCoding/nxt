import Image from "next/image";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { requirePermission } from "@/lib/auth/rbac";
import { getAnnouncement, getHeroSlides } from "@/modules/content/settings";
import {
  addAnnouncementMessageAction,
  addHeroSlideAction,
  deleteAnnouncementMessageAction,
  deleteHeroSlideAction,
  moveAnnouncementMessageAction,
  moveHeroSlideAction,
  resetHeroImageAction,
  updateAnnouncementMessageAction,
  updateAnnouncementSettingsAction,
  updateHeroSlideAction,
  uploadHeroImageAction,
} from "@/modules/admin/content/actions";

const BUILTIN_IMAGES = [
  { label: "Hero noir", value: "/placeholders/hero.svg" },
  { label: "Clothing", value: "/placeholders/tile-clothing.svg" },
  { label: "Nutrition", value: "/placeholders/tile-nutrition.svg" },
];

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requirePermission("content:write");
  const [{ status }, announcement, slides] = await Promise.all([searchParams, getAnnouncement(), getHeroSlides()]);

  return (
    <div>
      <AdminPageHeader title="Contenus" description="Bandeau d'annonce et slides de la page d'accueil." />

      {status && (
        <div
          className={
            status === "ok"
              ? "mb-6 max-w-3xl rounded-lg border border-success/30 bg-success/5 px-4 py-3 text-sm text-success"
              : "mb-6 max-w-3xl rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
          }
        >
          {status === "ok" ? "Image mise à jour." : status}
        </div>
      )}

      {/* BANDEAU D'ANNONCE */}
      <section className="mb-10 max-w-3xl rounded-xl border border-line bg-paper p-6">
        <h2 className="nxt-display mb-1 text-lg">Bandeau du haut</h2>
        <p className="mb-5 text-sm text-muted">
          La bande noire tout en haut du site. Plusieurs messages défilent automatiquement.
        </p>

        <form action={updateAnnouncementSettingsAction} className="mb-6 flex flex-wrap items-end gap-4 border-b border-line pb-6">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="enabled" defaultChecked={announcement.enabled} className="accent-ink" />
            Afficher le bandeau
          </label>
          <div className="w-44">
            <Label htmlFor="rotateSeconds">Défilement (secondes)</Label>
            <Input id="rotateSeconds" name="rotateSeconds" type="number" min={2} max={60} defaultValue={announcement.rotateSeconds} />
          </div>
          <Button type="submit" variant="subtle">
            Appliquer
          </Button>
        </form>

        <div className="mb-4 flex flex-col gap-3">
          {announcement.messages.map((message, index) => (
            <form key={message.id} action={updateAnnouncementMessageAction} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={message.id} />
              <div className="min-w-[240px] flex-1">
                <Label htmlFor={`text-${message.id}`}>Message {index + 1}</Label>
                <Input id={`text-${message.id}`} name="text" defaultValue={message.text} maxLength={160} required />
              </div>
              <div className="w-48">
                <Label htmlFor={`href-${message.id}`}>Lien (optionnel)</Label>
                <Input id={`href-${message.id}`} name="href" defaultValue={message.href} placeholder="/collections/..." />
              </div>
              <Button type="submit" size="sm" variant="subtle">
                Enregistrer
              </Button>
              <button
                type="submit"
                formAction={moveAnnouncementMessageAction.bind(null, message.id, "up")}
                disabled={index === 0}
                aria-label={`Monter le message ${index + 1}`}
                className="pb-3 text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="submit"
                formAction={moveAnnouncementMessageAction.bind(null, message.id, "down")}
                disabled={index === announcement.messages.length - 1}
                aria-label={`Descendre le message ${index + 1}`}
                className="pb-3 text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
              >
                ↓
              </button>
              <button
                type="submit"
                formAction={deleteAnnouncementMessageAction.bind(null, message.id)}
                disabled={announcement.messages.length <= 1}
                className="pb-3 text-xs font-semibold text-muted hover:text-danger disabled:opacity-30"
              >
                Supprimer
              </button>
            </form>
          ))}
        </div>

        <form action={addAnnouncementMessageAction}>
          <Button type="submit" variant="outline" size="sm">
            Ajouter un message
          </Button>
        </form>
      </section>

      {/* SLIDES DU HERO */}
      <section className="max-w-5xl">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="nxt-display text-lg">Hero de l&apos;accueil</h2>
            <p className="text-sm text-muted">
              {slides.length} slide{slides.length > 1 ? "s" : ""} — défilement automatique toutes les 6 secondes.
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
                <div className="flex items-center gap-3">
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
                    <button
                      type="submit"
                      disabled={slides.length <= 1}
                      className="text-xs font-semibold text-muted hover:text-danger disabled:opacity-30"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-[240px_1fr]">
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-bone">
                    <Image src={slide.imageUrl || "/placeholders/hero.svg"} alt="" fill sizes="240px" className="object-cover" />
                  </div>

                  <form action={uploadHeroImageAction} className="mt-2 flex flex-col gap-2" encType="multipart/form-data">
                    <input type="hidden" name="id" value={slide.id} />
                    <Input type="file" name="file" accept="image/*" required className="h-auto py-2 text-xs" />
                    <Button type="submit" size="sm" variant="subtle">
                      Uploader une image
                    </Button>
                  </form>

                  <form action={resetHeroImageAction} className="mt-2 flex gap-2">
                    <input type="hidden" name="id" value={slide.id} />
                    <Select name="imageUrl" defaultValue={slide.imageUrl} className="h-9 text-xs">
                      {BUILTIN_IMAGES.map((img) => (
                        <option key={img.value} value={img.value}>
                          {img.label}
                        </option>
                      ))}
                    </Select>
                    <Button type="submit" size="sm" variant="ghost">
                      Utiliser
                    </Button>
                  </form>
                </div>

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
