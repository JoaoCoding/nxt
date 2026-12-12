import Image from "next/image";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ImageUploader } from "@/components/admin/image-uploader";
import { requirePermission } from "@/lib/auth/rbac";
import { cn } from "@/lib/utils";
import {
  FOCAL_POINT_CLASSES,
  getAnnouncement,
  getCountdowns,
  getHeroSlides,
  getHomepageSettings,
  getSizeGuides,
  getUniverseBannerSettings,
  getUniverseTiles,
} from "@/modules/content/settings";
import { listCategories, listCollections } from "@/modules/catalog/queries";
import {
  addAnnouncementMessageAction,
  addCountdownAction,
  addUniverseTileAction,
  deleteCountdownAction,
  deleteUniverseTileAction,
  moveUniverseTileAction,
  setUniverseTileImageAction,
  updateCountdownAction,
  updateUniverseTileAction,
  addHeroSlideAction,
  deleteAnnouncementMessageAction,
  deleteHeroSlideAction,
  moveAnnouncementMessageAction,
  moveHeroSlideAction,
  resetHeroImageAction,
  updateAnnouncementMessageAction,
  updateAnnouncementSettingsAction,
  updateHeroSlideAction,
  addHomepageSectionAction,
  deleteHomepageSectionAction,
  moveHomepageSectionAction,
  updateHomepageSectionAction,
  updateHomepageEmptyStateAction,
  updateHomepageMembersCtaAction,
  updateSizeGuideAction,
  updateUniverseBannerAction,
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
  const [{ status }, announcement, slides, countdowns, homepage, sizeGuides] = await Promise.all([
    searchParams,
    getAnnouncement(),
    getHeroSlides(),
    getCountdowns(),
    getHomepageSettings(),
    getSizeGuides(),
  ]);
  const [tiles, universeBanner] = await Promise.all([getUniverseTiles(), getUniverseBannerSettings()]);
  const [categories, collections] = await Promise.all([listCategories(), listCollections()]);
  const categorySlugs = categories.map((c) => c.slug).join(", ");
  const collectionSlugs = collections.map((c) => c.slug).join(", ");

  /** Valeur attendue par <input type="datetime-local"> (heure locale, sans zone). */
  const toLocalInput = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  return (
    <div>
      <AdminPageHeader title="Contenus" description="Classés dans l'ordre d'affichage du site : bandeau, hero, produits, univers, puis fiches produit." />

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
          La bande noire tout en haut du site. Plusieurs messages défilent automatiquement. Un code promo saisi
          s&apos;affiche en pastille que les clients peuvent copier d&apos;un clic.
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
              <div className="w-40">
                <Label htmlFor={`href-${message.id}`}>Lien (optionnel)</Label>
                <Input id={`href-${message.id}`} name="href" defaultValue={message.href} placeholder="/collections/..." />
              </div>
              <div className="w-36">
                <Label htmlFor={`code-${message.id}`}>Code promo (optionnel)</Label>
                <Input id={`code-${message.id}`} name="code" defaultValue={message.code} placeholder="WELCOME10" maxLength={40} />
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
      <section className="mb-10 max-w-5xl">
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

                  <div className="mt-2">
                    <ImageUploader
                      folder="content/hero"
                      hiddenFields={{ id: slide.id }}
                      onUploaded={resetHeroImageAction}
                    />
                  </div>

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

                  <div className="rounded-lg bg-bone p-4">
                    <label className="flex items-center gap-2 text-sm font-medium">
                      <input type="checkbox" name="showText" defaultChecked={slide.showText} className="accent-ink" />
                      Afficher le texte et les boutons par-dessus l&apos;image
                    </label>
                    <p className="mt-1 text-xs text-muted">
                      Décochez si votre visuel contient déjà son propre texte : seule l&apos;image sera affichée, et toute
                      la zone deviendra cliquable vers le lien du bouton principal.
                    </p>

                    <div className="mt-4 w-full sm:w-64">
                      <Label htmlFor={`overlay-${slide.id}`}>Voile gris sur l&apos;image</Label>
                      <Select id={`overlay-${slide.id}`} name="overlay" defaultValue={String(slide.overlay)}>
                        <option value="0">Aucun — image nette</option>
                        <option value="25">Léger</option>
                        <option value="45">Moyen</option>
                        <option value="70">Fort (par défaut)</option>
                        <option value="90">Très fort</option>
                      </Select>
                      <p className="mt-1 text-xs text-muted">Assombrit l&apos;image pour rendre le texte lisible.</p>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor={`countdownId-${slide.id}`}>Compte à rebours affiché</Label>
                    <Select id={`countdownId-${slide.id}`} name="countdownId" defaultValue={slide.countdownId}>
                      <option value="">Aucun</option>
                      <option value="preorder">Précommande en cours (automatique)</option>
                      {countdowns.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <Button type="submit" className="w-fit">
                    Enregistrer ce slide
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* COMPTES À REBOURS */}
      <section className="mb-10 max-w-5xl">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="nxt-display text-lg">Comptes à rebours</h2>
            <p className="text-sm text-muted">
              Soldes, drops, fin d&apos;offre… Affichez-les en bandeau sur tout le site ou sur un slide du hero.
            </p>
          </div>
          <form action={addCountdownAction}>
            <Button type="submit" variant="outline">
              Ajouter un compte à rebours
            </Button>
          </form>
        </div>

        {countdowns.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line px-5 py-8 text-center text-sm text-muted">
            Aucun compte à rebours. Créez-en un pour annoncer une fin d&apos;offre ou un drop.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {countdowns.map((event) => (
              <form key={event.id} action={updateCountdownAction} className="rounded-xl border border-line bg-paper p-5">
                <input type="hidden" name="id" value={event.id} />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor={`name-${event.id}`}>Nom interne</Label>
                    <Input id={`name-${event.id}`} name="name" defaultValue={event.name} required />
                  </div>
                  <div>
                    <Label htmlFor={`target-${event.id}`}>Date et heure de fin</Label>
                    <Input
                      id={`target-${event.id}`}
                      name="target"
                      type="datetime-local"
                      defaultValue={toLocalInput(event.target)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor={`label-${event.id}`}>Texte affiché</Label>
                    <Input id={`label-${event.id}`} name="label" defaultValue={event.label} placeholder="Soldes — fin dans" />
                  </div>
                  <div>
                    <Label htmlFor={`href-${event.id}`}>Lien (optionnel)</Label>
                    <Input id={`href-${event.id}`} name="href" defaultValue={event.href} placeholder="/collections/soldes" />
                  </div>
                  <div>
                    <Label htmlFor={`expired-${event.id}`}>Message une fois terminé</Label>
                    <Input
                      id={`expired-${event.id}`}
                      name="expiredText"
                      defaultValue={event.expiredText}
                      placeholder="Laisser vide pour masquer"
                    />
                  </div>
                  <div>
                    <Label htmlFor={`placement-${event.id}`}>Emplacement</Label>
                    <Select id={`placement-${event.id}`} name="placement" defaultValue={event.placement}>
                      <option value="none">Nulle part (utilisable sur un slide)</option>
                      <option value="banner">Bandeau sous l&apos;en-tête, tout le site</option>
                    </Select>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" name="enabled" defaultChecked={event.enabled} className="accent-ink" />
                    Actif
                  </label>
                  <Button type="submit" size="sm">
                    Enregistrer
                  </Button>
                  <button
                    type="submit"
                    formAction={deleteCountdownAction.bind(null, event.id)}
                    className="text-xs font-semibold text-muted hover:text-danger"
                  >
                    Supprimer
                  </button>
                </div>
              </form>
            ))}
          </div>
        )}
      </section>

      {/* SECTIONS DE PRODUITS DE LA PAGE D'ACCUEIL — liste ajoutable/supprimable */}
      <section className="mb-10 max-w-3xl rounded-xl border border-line bg-paper p-6">
        <h2 className="nxt-display mb-1 text-lg">Sections de produits</h2>
        <p className="mb-5 text-sm text-muted">
          Les grilles de produits de l&apos;accueil (« Le premier drop », Clothing, Nutrition…). Ajoutez-en, supprimez-en,
          réordonnez-les.
        </p>

        <div className="flex flex-col gap-6">
          {homepage.sections.map((section, index) => (
            <form
              key={section.id}
              action={updateHomepageSectionAction}
              className="rounded-lg border border-line p-4"
            >
              <input type="hidden" name="id" value={section.id} />
              <div className="mb-3 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" name="enabled" defaultChecked={section.enabled} className="accent-ink" />
                  Section {index + 1}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="submit"
                    formAction={moveHomepageSectionAction.bind(null, section.id, "up")}
                    disabled={index === 0}
                    aria-label={`Monter la section ${index + 1}`}
                    className="flex h-7 w-7 items-center justify-center text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="submit"
                    formAction={moveHomepageSectionAction.bind(null, section.id, "down")}
                    disabled={index === homepage.sections.length - 1}
                    aria-label={`Descendre la section ${index + 1}`}
                    className="flex h-7 w-7 items-center justify-center text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="submit"
                    formAction={deleteHomepageSectionAction.bind(null, section.id)}
                    className="ml-1 text-xs font-semibold text-danger hover:underline"
                  >
                    Supprimer
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[2fr_2fr_1fr]">
                <div>
                  <Label htmlFor={`title-${section.id}`}>Titre</Label>
                  <Input id={`title-${section.id}`} name="title" defaultValue={section.title} maxLength={80} />
                </div>
                <div>
                  <Label htmlFor={`description-${section.id}`}>Description</Label>
                  <Input
                    id={`description-${section.id}`}
                    name="description"
                    defaultValue={section.description}
                    maxLength={160}
                  />
                </div>
                <div>
                  <Label htmlFor={`limit-${section.id}`}>Produits affichés</Label>
                  <Input
                    id={`limit-${section.id}`}
                    name="limit"
                    type="number"
                    min={1}
                    max={24}
                    defaultValue={section.limit}
                  />
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_1fr]">
                <div>
                  <Label htmlFor={`source-${section.id}`}>Provenance des produits</Label>
                  <Select id={`source-${section.id}`} name="source" defaultValue={section.source}>
                    <option value="all">Tout le catalogue (nouveautés)</option>
                    <option value="clothing">Univers Clothing</option>
                    <option value="nutrition">Univers Nutrition</option>
                    <option value="category">Une catégorie précise</option>
                    <option value="collection">Une collection précise</option>
                  </Select>
                </div>
                <div>
                  <Label htmlFor={`sourceSlug-${section.id}`}>Slug (catégorie/collection)</Label>
                  <Input
                    id={`sourceSlug-${section.id}`}
                    name="sourceSlug"
                    defaultValue={section.sourceSlug}
                    placeholder="ex. t-shirts"
                  />
                </div>
                <div>
                  <Label htmlFor={`hrefLabel-${section.id}`}>Texte du lien</Label>
                  <Input id={`hrefLabel-${section.id}`} name="hrefLabel" defaultValue={section.hrefLabel} maxLength={40} />
                </div>
                <div>
                  <Label htmlFor={`href-${section.id}`}>Lien « voir tout »</Label>
                  <Input id={`href-${section.id}`} name="href" defaultValue={section.href} maxLength={300} />
                </div>
              </div>

              <Button type="submit" size="sm" variant="subtle" className="mt-3">
                Enregistrer cette section
              </Button>
            </form>
          ))}
        </div>

        <p className="mt-3 text-xs text-muted">
          Catégories disponibles : {categorySlugs || "aucune"}. Collections disponibles : {collectionSlugs || "aucune"}.
        </p>

        <form action={addHomepageSectionAction} className="mt-4">
          <Button type="submit" variant="subtle">
            + Ajouter une section
          </Button>
        </form>
      </section>

      {/* CATALOGUE VIDE */}
      <section className="mb-10 max-w-3xl rounded-xl border border-line bg-paper p-6">
        <h2 className="nxt-display mb-1 text-lg">Catalogue encore vide</h2>
        <p className="mb-5 text-sm text-muted">
          Affiché à la place des sections de produits tant qu&apos;aucun produit n&apos;est publié.
        </p>
        <form action={updateHomepageEmptyStateAction} className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="emptyTitle">Titre</Label>
            <Input id="emptyTitle" name="emptyTitle" defaultValue={homepage.emptyState.title} maxLength={80} />
          </div>
          <div className="sm:row-span-2">
            <Label htmlFor="emptyDescription">Description</Label>
            <Textarea id="emptyDescription" name="emptyDescription" defaultValue={homepage.emptyState.description} maxLength={300} rows={4} />
          </div>
          <div>
            <Label htmlFor="emptyPrimaryLabel">Bouton principal</Label>
            <Input id="emptyPrimaryLabel" name="emptyPrimaryLabel" defaultValue={homepage.emptyState.primaryLabel} maxLength={40} />
          </div>
          <div>
            <Label htmlFor="emptyPrimaryHref">Lien du bouton principal</Label>
            <Input id="emptyPrimaryHref" name="emptyPrimaryHref" defaultValue={homepage.emptyState.primaryHref} maxLength={300} />
          </div>
          <div>
            <Label htmlFor="emptySecondaryLabel">Bouton secondaire</Label>
            <Input id="emptySecondaryLabel" name="emptySecondaryLabel" defaultValue={homepage.emptyState.secondaryLabel} maxLength={40} />
          </div>
          <div>
            <Label htmlFor="emptySecondaryHref">Lien du bouton secondaire</Label>
            <Input id="emptySecondaryHref" name="emptySecondaryHref" defaultValue={homepage.emptyState.secondaryHref} maxLength={300} />
          </div>
          <Button type="submit" className="w-fit">
            Enregistrer
          </Button>
        </form>
      </section>

      {/* CARTES D'UNIVERS */}
      <section className="mb-10 max-w-5xl">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="nxt-display text-lg">Cartes Clothing / Nutrition</h2>
            <p className="text-sm text-muted">Les deux grandes cartes de l&apos;accueil qui mènent à chaque univers.</p>
          </div>
          <form action={addUniverseTileAction}>
            <Button type="submit" variant="outline">
              Ajouter une carte
            </Button>
          </form>
        </div>

        <form action={updateUniverseBannerAction} className="mb-5 flex flex-wrap items-end gap-4 rounded-xl border border-line bg-paper p-5">
          <div>
            <Label htmlFor="universe-style">Mise en forme</Label>
            <Select id="universe-style" name="style" defaultValue={universeBanner.style} className="w-56">
              <option value="diagonal">Bannière en biais (pleine largeur)</option>
              <option value="grid">Grille classique (cartes côte à côte)</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="universe-height">Hauteur (biais uniquement)</Label>
            <Select id="universe-height" name="height" defaultValue={universeBanner.height} className="w-44">
              <option value="compact">Compacte</option>
              <option value="normal">Normale</option>
              <option value="large">Grande</option>
            </Select>
          </div>
          <Button type="submit" variant="outline">
            Enregistrer
          </Button>
        </form>

        <div className="flex flex-col gap-5">
          {tiles.map((tile, index) => (
            <div key={tile.id} className="rounded-xl border border-line bg-paper p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">Carte {index + 1}</span>
                <div className="flex items-center gap-3">
                  <form action={moveUniverseTileAction.bind(null, tile.id, "up")}>
                    <button type="submit" disabled={index === 0} className="text-xs font-semibold text-muted hover:text-ink disabled:opacity-30">
                      ↑ Monter
                    </button>
                  </form>
                  <form action={moveUniverseTileAction.bind(null, tile.id, "down")}>
                    <button
                      type="submit"
                      disabled={index === tiles.length - 1}
                      className="text-xs font-semibold text-muted hover:text-ink disabled:opacity-30"
                    >
                      ↓ Descendre
                    </button>
                  </form>
                  <form action={deleteUniverseTileAction.bind(null, tile.id)}>
                    <button
                      type="submit"
                      disabled={tiles.length <= 1}
                      className="text-xs font-semibold text-muted hover:text-danger disabled:opacity-30"
                    >
                      Supprimer
                    </button>
                  </form>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-[240px_1fr]">
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-bone">
                    <Image
                      src={tile.imageUrl || "/placeholders/tile-clothing.svg"}
                      alt=""
                      fill
                      sizes="240px"
                      className={cn("object-cover", FOCAL_POINT_CLASSES[tile.focalPoint] ?? FOCAL_POINT_CLASSES.center)}
                    />
                  </div>

                  <div className="mt-2">
                    <ImageUploader
                      folder="content/tiles"
                      hiddenFields={{ id: tile.id }}
                      onUploaded={setUniverseTileImageAction}
                    />
                  </div>

                  <form action={setUniverseTileImageAction} className="mt-2 flex gap-2">
                    <input type="hidden" name="id" value={tile.id} />
                    <Select name="imageUrl" defaultValue={tile.imageUrl} className="h-9 text-xs">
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

                <form action={updateUniverseTileAction} className="flex flex-col gap-4">
                  <input type="hidden" name="id" value={tile.id} />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor={`t-title-${tile.id}`}>Titre</Label>
                      <Input id={`t-title-${tile.id}`} name="title" defaultValue={tile.title} required />
                    </div>
                    <div>
                      <Label htmlFor={`t-href-${tile.id}`}>Lien</Label>
                      <Input id={`t-href-${tile.id}`} name="href" defaultValue={tile.href} placeholder="/shop/clothing" />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor={`t-sub-${tile.id}`}>Sous-titre</Label>
                    <Input id={`t-sub-${tile.id}`} name="subtitle" defaultValue={tile.subtitle} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor={`t-cta-${tile.id}`}>Libellé du bouton</Label>
                      <Input id={`t-cta-${tile.id}`} name="ctaLabel" defaultValue={tile.ctaLabel} placeholder="Découvrir" />
                    </div>
                    <div>
                      <Label htmlFor={`t-focal-${tile.id}`}>Partie de l&apos;image à garder visible</Label>
                      <Select id={`t-focal-${tile.id}`} name="focalPoint" defaultValue={tile.focalPoint}>
                        <option value="center">Centre</option>
                        <option value="top">Haut</option>
                        <option value="bottom">Bas</option>
                        <option value="left">Gauche</option>
                        <option value="right">Droite</option>
                        <option value="top-left">Haut gauche</option>
                        <option value="top-right">Haut droite</option>
                        <option value="bottom-left">Bas gauche</option>
                        <option value="bottom-right">Bas droite</option>
                      </Select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" name="enabled" defaultChecked={tile.enabled} className="accent-ink" />
                    Afficher cette carte
                  </label>

                  <Button type="submit" className="w-fit">
                    Enregistrer cette carte
                  </Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BLOC MEMBRES */}
      <section className="mb-10 max-w-3xl rounded-xl border border-line bg-paper p-6">
        <h2 className="nxt-display mb-1 text-lg">Bloc « Rejoins le mouvement »</h2>
        <p className="mb-5 text-sm text-muted">Le bandeau du bas de la page d&apos;accueil.</p>
        <form action={updateHomepageMembersCtaAction} className="flex flex-col gap-4">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" name="membersCtaEnabled" defaultChecked={homepage.membersCta.enabled} className="accent-ink" />
            Afficher ce bloc
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="membersCtaTitle">Titre</Label>
              <Input id="membersCtaTitle" name="membersCtaTitle" defaultValue={homepage.membersCta.title} maxLength={80} />
            </div>
            <div>
              <Label htmlFor="membersCtaDescription">Description</Label>
              <Input id="membersCtaDescription" name="membersCtaDescription" defaultValue={homepage.membersCta.description} maxLength={200} />
            </div>
            <div>
              <Label htmlFor="membersCtaButtonLabel">Texte du bouton</Label>
              <Input id="membersCtaButtonLabel" name="membersCtaButtonLabel" defaultValue={homepage.membersCta.buttonLabel} maxLength={40} />
            </div>
            <div>
              <Label htmlFor="membersCtaButtonHref">Lien du bouton</Label>
              <Input id="membersCtaButtonHref" name="membersCtaButtonHref" defaultValue={homepage.membersCta.buttonHref} maxLength={300} />
            </div>
          </div>
          <Button type="submit" className="w-fit">
            Enregistrer
          </Button>
        </form>
      </section>

      {/* GUIDES DES TAILLES / DES PORTIONS */}
      <section className="mb-10 max-w-3xl rounded-xl border border-line bg-paper p-6">
        <h2 className="nxt-display mb-1 text-lg">Guides des tailles / des portions</h2>
        <p className="mb-5 text-sm text-muted">
          Affiché en accordéon sur les fiches produit, selon l&apos;univers (Clothing ou Nutrition). Laissez le tableau
          vide pour ne rien afficher.
        </p>

        <div className="flex flex-col gap-6">
          {(
            [
              { kind: "clothing" as const, label: "Clothing — guide des tailles" },
              { kind: "nutrition" as const, label: "Nutrition — guide des portions" },
            ]
          ).map(({ kind, label }) => (
            <form
              key={kind}
              action={updateSizeGuideAction.bind(null, kind)}
              className="rounded-lg border border-line p-4"
            >
              <p className="mb-3 text-sm font-semibold">{label}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor={`guide-title-${kind}`}>Titre</Label>
                  <Input id={`guide-title-${kind}`} name="title" defaultValue={sizeGuides[kind].title} maxLength={80} />
                </div>
                <div>
                  <Label htmlFor={`guide-intro-${kind}`}>Intro (optionnelle)</Label>
                  <Input id={`guide-intro-${kind}`} name="intro" defaultValue={sizeGuides[kind].intro} maxLength={300} />
                </div>
              </div>
              <div className="mt-3">
                <Label htmlFor={`guide-rows-${kind}`}>Tableau — une ligne par ligne, colonnes séparées par « | »</Label>
                <Textarea
                  id={`guide-rows-${kind}`}
                  name="rows"
                  rows={5}
                  defaultValue={sizeGuides[kind].rows}
                  placeholder={
                    kind === "clothing"
                      ? "Taille | Poitrine | Longueur\nS | 48 cm | 70 cm\nM | 52 cm | 72 cm"
                      : "Portion | Protéines | Calories\n30 g | 24 g | 120 kcal"
                  }
                  className="font-mono text-xs"
                />
                <p className="mt-1.5 text-xs text-muted">La première ligne sert d&apos;en-tête du tableau.</p>
              </div>
              <Button type="submit" size="sm" variant="subtle" className="mt-3">
                Enregistrer
              </Button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
