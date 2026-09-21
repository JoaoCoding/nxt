# NXT — Architecture décisionnelle

Ce document est la synthèse des décisions techniques prises pour construire NXT à partir de `site.md` (marque) et `backend.md` (besoins backend). Il fait office de source de vérité technique.

## 1. Décision finale : backend maison (Option A), pas Medusa

**Recommandation : Next.js + Supabase (Postgres/Auth/Storage) + Stripe, en monolithe modulaire, hébergé sur Vercel.**

Pourquoi pas Medusa :
- Le modèle produit de Medusa est pensé variante = combinaison d'options fixes (taille/couleur). NXT a besoin d'options hétérogènes par catégorie (taille+couleur pour Clothing, goût+poids pour Nutrition, format+quantité pour packs) : ça marche dans Medusa mais on finit par contourner son moteur de variantes plutôt que de l'utiliser tel quel.
- Medusa impose son propre schéma de données, son propre serveur (Node séparé, Redis, worker), sa propre logique de checkout/panier. Ça ajoute un deuxième runtime à maintenir et déployer en plus de Next.js, pour un bénéfice réduit vu que NXT veut de toute façon une UI 100% custom (store + admin) qui n'utilisera pas l'admin Medusa tel quel.
- Le vrai gain de Medusa (moteur promo, taxes, fulfillment) est standard et pas si complexe à recoder proprement pour le volume visé (jusqu'à ~100k clients) — alors que la maintenance de deux systèmes (Medusa + Next.js custom) coûte plus cher qu'un seul monolithe bien structuré.
- Le cahier des charges veut garder le contrôle total de l'UX (store ET admin) — avec Medusa on développerait quand même 90% du frontend et de l'admin à la main.

Pourquoi pas un backend from-scratch sans plateforme (Option pure DIY, serveur séparé) :
- Next.js + Supabase couvre déjà Auth, DB, Storage, RLS, edge functions si besoin. Ajouter un serveur Node séparé (Express/Nest) doublerait le déploiement, l'auth, les migrations, sans bénéfice pour le volume visé.

**Conclusion : monolithe modulaire Next.js (App Router) servant à la fois le store, le compte client et l'admin, avec Supabase comme unique base de données/Auth/Storage, et Stripe comme unique PSP.** C'est le meilleur compromis simplicité → fiabilité → sécurité → évolutivité pour une marque en phase 1-2.

## 2. Stack finale

| Couche | Choix | Notes |
|---|---|---|
| Frontend | Next.js 16 (App Router, RSC), TypeScript, Tailwind CSS v4 | mobile-first, Server Components par défaut |
| UI/Animation | Composants maison (cva + Radix primitives ciblées), Motion (ex-Framer Motion) | animations discrètes, jamais bloquantes |
| Base de données | Supabase Postgres | source de vérité métier unique |
| Auth | Supabase Auth (email/password + magic link) | admin_users séparé avec rôles |
| Storage | Supabase Storage (bucket `products`, `content`) | images optimisées via next/image |
| Paiements | Stripe Checkout + Webhooks | prix/stock toujours recalculés serveur |
| Emails | Resend + React Email | déclenchés par des event handlers internes |
| Hosting | Vercel | Edge Middleware pour redirects/auth |
| Validation | Zod partout aux frontières (server actions, routes) | |
| Recherche | Postgres full-text + trigram (pg_trgm) | suffisant jusqu'à plusieurs dizaines de milliers de produits ; Meilisearch/Algolia en Phase 4 si besoin |

Pas de Kafka, pas de Redis, pas de microservices, pas de GraphQL, pas de queue externe : un simple **event dispatcher interne** (fonction TS `emit(event, payload)` + handlers enregistrés) suffit pour déclencher emails/inventaire/analytics depuis `order.paid`, etc. Si le volume explose, ce point d'extension permet de brancher un vrai worker/queue (Supabase Queues ou QStash) sans réécrire la logique métier.

## 3. Modèle produit générique (Clothing + Nutrition dans le même moteur)

Un produit n'a pas de "type" figé dans le code. Il a :
- des **options** dynamiques (`product_options`: ex. "Taille", "Couleur", "Goût", "Format") propres à chaque produit
- des **valeurs d'option** (`product_option_values`: ex. "M", "Noir", "Chocolat", "1kg")
- des **variantes** (`product_variants`) = une combinaison de valeurs d'option, avec son propre SKU, prix, stock, poids
- un **category_type** simple (`clothing` | `nutrition` | `other`) uniquement pour les besoins d'affichage/filtrage (badges DLC, guide des tailles, etc.), jamais pour la structure des données

Ça permet à Clothing (taille × couleur) et Nutrition (goût × poids) de partager exactement le même moteur de variantes, sans branchement de code différent. C'est la seule façon de satisfaire `backend.md §6-7` sans dupliquer l'architecture.

## 4. Schéma de base de données (Phase 1-2)

Tables retenues (volontairement resserré, cf. `backend.md §24` qui dit explicitement de ne pas tout créer d'un coup) :

```
products, product_variants, product_options, product_option_values, product_variant_options,
product_images, categories, collections, collection_products,
inventory_movements (le stock "available" est une colonne sur product_variants, recalculée/auditée par les mouvements),
customers (miroir de auth.users + profil), addresses,
carts, cart_items,
orders, order_items, order_status_history,
discounts, discount_redemptions,
preorders, preorder_units,
admin_users, admin_roles (enum),
seo_meta (polymorphe: entity_type + entity_id -> title/description/og/canonical),
redirects,
returns, refunds (minimal, Phase 2)
```

Non construit maintenant (Phase 3/4, cf. roadmap §8) : `wishlists`, `shipment_items` détaillés (on garde `orders.tracking_number/carrier/shipped_at` jusqu'à ce qu'un vrai multi-colis soit nécessaire), multi-devise (colonnes prévues mais une seule devise active), tables de permissions granulaires par ressource (on démarre avec un enum de rôles + checks codés, suffisant jusqu'à ce qu'un vrai besoin de permissions custom apparaisse).

Voir `supabase/migrations/` pour le SQL exact et les RLS policies.

## 5. Frontière Supabase — ce qui touche le client vs le serveur

- Le **client browser** (anon key) n'accède qu'en lecture à des données publiques via RLS (catalogue, collections publiées) et à ses propres données authentifiées (son panier, ses commandes) — jamais en écriture sur prix/stock/statut de commande.
- Toute écriture sensible (créer une commande, appliquer une promo, ajuster un stock, changer un statut) passe par un **Server Action / Route Handler** utilisant la **service role key**, jamais exposée au client.
- Auth : Supabase Auth gère les tokens ; le rôle admin est vérifié côté serveur via la table `admin_users`, jamais via une simple prop côté client.

## 6. API : Server Actions + Route Handlers, pas de tRPC/REST séparé

- **Server Actions** pour toutes les mutations internes au site (panier, checkout, formulaires admin) : pas de couche HTTP/JSON superflue, typage bout-en-bout natif.
- **Route Handlers** (`/api/...`) uniquement là où un vrai endpoint HTTP est nécessaire : webhook Stripe, sitemap.xml, robots.txt, endpoints appelés par un service externe.
- Pas de tRPC : Server Actions couvrent déjà le besoin de typage bout-en-bout sans dépendance supplémentaire.

Séparation logique (pas des serveurs séparés, juste des dossiers/permissions) :
```
app/(store)         -> Public Store (RSC, lecture publique + panier)
app/(account)       -> Customer area (auth requise)
app/admin           -> Admin (auth + rôle requis, vérifié dans un layout serveur)
app/api/webhooks     -> Stripe, etc.
app/api/(public)     -> sitemap, robots, revalidate
```

## 7. Sécurité — points non négociables

- Prix, taxes, remises, frais de port : **toujours recalculés côté serveur** au moment du checkout, jamais lus depuis le payload client.
- Stock : décrémenté via une transaction Postgres (`FOR UPDATE` / contrainte `available >= 0`) pour éviter la survente en cas d'achats concurrents.
- Stripe : vérification de signature de webhook obligatoire, idempotency key sur la création de PaymentIntent/Checkout Session, `stripe_event_id` unique en DB pour ignorer les webhooks rejoués.
- RBAC : rôles `owner/admin/manager/support/editor`, vérifiés dans un helper serveur unique (`requireRole()`), jamais uniquement côté UI.
- RLS Postgres activé sur toutes les tables exposées, y compris pour bloquer l'anon key en écriture.
- Validation Zod sur toutes les entrées (server actions, webhooks, route handlers).
- Aucune donnée bancaire stockée (Stripe gère tout ; NXT ne stocke que des identifiants Stripe).

## 8. SEO — ce que l'architecture garantit dès le départ

- `slug` stable et indépendant du nom du produit (le nom peut changer sans casser l'URL) + table `redirects` pour les 301 quand un slug change quand même.
- `generateMetadata()` dynamique par page (produit, catégorie, collection) lisant `seo_meta` avec fallback intelligent (titre produit, description tronquée).
- JSON-LD : `Organization` (layout racine), `Product` + `Offer` + `AggregateRating` (fiche produit), `BreadcrumbList` (toutes les pages catalogue), `WebSite` + `SearchAction` (accueil).
- `sitemap.xml` généré dynamiquement (route handler) à partir des produits/catégories/collections publiés, avec `lastmod`.
- `robots.txt` généré, désindexe `/admin`, `/account`, `/checkout`, `/api`.
- Images : `next/image`, formats AVIF/WebP automatiques, `alt` obligatoire en base (`product_images.alt`).
- Core Web Vitals : RSC par défaut (peu de JS client), pas de librairie lourde côté store, fonts auto-hébergées via `next/font`.
- Tout ceci est piloté depuis l'admin (section SEO : titre/description/OG par entité, gestion des redirects) — jamais codé en dur.

## 9. Roadmap (aligné sur `backend.md §37`)

- **Phase 1 (MVP — livré dans ce build)** : catalogue générique (Clothing d'abord), variantes, panier, checkout Stripe, commandes, comptes clients, admin (produits/catégories/collections/commandes/clients/stock/promos/précommandes/SEO/paramètres), SEO technique complet.
- **Phase 2** : retours/remboursements avancés, analytics avancées, historique d'audit détaillé, fidélité.
- **Phase 3** : activation catégorie Nutrition (aucun changement de schéma requis — juste du contenu et des options différentes).
- **Phase 4** : multi-devise, internationalisation, recherche externe si le volume l'exige.

## 10. Ce qu'il ne fallait pas construire maintenant

Kafka/queue externe, microservices, GraphQL, multi-devise actif, permissions granulaires par ressource, moteur de recherche externe, multi-entrepôt complexe. Tous ces points ont un point d'extension prévu dans le schéma/code mais ne sont pas implémentés tant qu'ils ne sont pas nécessaires.
