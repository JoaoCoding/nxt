# NXT

Plateforme e-commerce NXT — Next.js 16 + Supabase + Stripe. Voir [`ARCHITECTURE.md`](./ARCHITECTURE.md) pour les décisions techniques détaillées, et `site.md` / `backend.md` pour le cahier des charges d'origine.

## Stack

- **Frontend** : Next.js 16 (App Router, RSC), TypeScript, Tailwind CSS v4, Motion
- **Backend** : Server Actions + Route Handlers (monolithe modulaire, pas de service séparé)
- **Base de données** : Supabase Postgres (RLS activé, voir `supabase/migrations/`)
- **Auth** : Supabase Auth
- **Paiements** : Stripe Checkout + Webhooks
- **Emails** : Resend + React Email
- **Storage** : Supabase Storage (bucket `products`)

## Mise en route

### 1. Créer un projet Supabase

Sur [supabase.com](https://supabase.com), créer un nouveau projet, puis exécuter les migrations dans l'ordre (SQL editor, ou `supabase db push` si vous liez le CLI) :

```
supabase/migrations/0001_schema.sql
supabase/migrations/0002_functions.sql
supabase/migrations/0003_rls.sql
supabase/migrations/0004_seed.sql   # optionnel — données de démo
supabase/migrations/0005_storage.sql
```

Récupérer ensuite `Project URL`, `anon key` et `service_role key` (Settings → API).

### 2. Variables d'environnement

Copier `.env.example` vers `.env.local` et renseigner :

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
RESEND_API_KEY=
EMAIL_FROM="NXT <orders@votredomaine.com>"
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Créer le premier compte admin (owner)

1. Créer un compte via `/register` (ou directement dans Supabase Auth → Users).
2. Dans le SQL editor Supabase, promouvoir ce compte en owner :

```sql
insert into admin_users (id, role, full_name)
values ('<uuid-de-l-utilisateur>', 'owner', 'Votre nom');
```

3. Se connecter sur `/admin/login` avec ce compte.

### 4. Stripe

- Créer les clés API (mode test) sur [dashboard.stripe.com](https://dashboard.stripe.com/apikeys).
- Webhook local : `stripe listen --forward-to localhost:3000/api/webhooks/stripe` (récupérer le `whsec_...` affiché).
- En production, créer un endpoint webhook Stripe pointant vers `https://votredomaine.com/api/webhooks/stripe`, écoutant au minimum : `checkout.session.completed`, `checkout.session.expired`, `charge.refunded`.

### 5. Lancer le projet

```bash
npm install
npm run dev
```

Le site est sur `http://localhost:3000`, l'admin sur `http://localhost:3000/admin/login`.

## Structure

```
src/
├── app/
│   ├── (store)/        # Boutique publique (accueil, shop, produit, panier, checkout…)
│   ├── (account)/       # Espace client (authentifié)
│   ├── (auth)/          # Connexion / inscription
│   ├── admin/           # Back-office (protégé par rôle)
│   └── api/webhooks/    # Webhooks (Stripe)
├── modules/             # Logique métier + Server Actions, organisés par domaine
├── components/          # UI (store, admin, primitives partagées)
├── lib/                 # Supabase, Stripe, SEO, validation, RBAC, events, email
└── types/database.ts    # Types Supabase (régénérer via `supabase gen types typescript --linked`)
```

## Pré-ouverture (page « Bientôt »)

Tout se pilote dans **Admin → Marketing → Pré-ouverture** :

- **Interrupteur « Activer la pré-ouverture »** : activé, les visiteurs arrivent sur la page « Bientôt » (inscription avec code −10 % + 2 questions facultatives) au lieu de la boutique ; désactivé, la boutique est en ligne. Effet en quelques secondes. L'admin, l'API et les pages légales restent toujours accessibles.
- **Date d'ouverture** (facultatif) : affiche la date et un compte à rebours.
- **« Voir la boutique quand même »** : pose un cookie sur ton navigateur uniquement, pour travailler sur la boutique pendant la pré-ouverture.
- **Résultats** sur la même page : inscrits par jour, réponses, provenance. Ajouter `?utm_source=instagram` (tiktok, story…) aux liens partagés pour savoir lesquels convertissent.

Code : `src/modules/prelaunch/` (réglage, inscriptions, actions), `src/app/(prelaunch)/bientot/`, `src/proxy.ts`. L'ancienne page statique `coming-soon/` n'est plus nécessaire mais a été laissée intacte.

## Rôles admin

`owner` > `admin` > `manager` > `support` / `editor`. Voir `src/lib/auth/permissions.ts` pour le détail des permissions par rôle (backend.md §18).

## Notes de production

- Les images du seed SQL pointent vers `picsum.photos` (démo uniquement) — à remplacer via l'admin (Produits → Images) une fois de vraies photos disponibles.
- Régénérer `src/types/database.ts` avec `supabase gen types typescript --linked` une fois le projet lié, pour remplacer les types écrits à la main.
- Le taux de TVA (20%) est actuellement fixe (`src/modules/cart/pricing.ts`) — à faire évoluer vers un vrai moteur de taxes si l'international devient nécessaire (cf. `ARCHITECTURE.md` §4).
