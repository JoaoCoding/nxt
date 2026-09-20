NXT — Backend E-commerce Architecture

1. Contexte du projet

Je développe NXT, une future marque fitness / performance qui mélange deux univers :

* NXT Clothing → vêtements sportswear, activewear, oversized, seamless, drops, collections
* NXT Nutrition → whey, créatine, pre-workout, vitamines et autres produits de nutrition sportive

L’inspiration de positionnement est un mélange entre :

* l’univers brand / lifestyle / communauté / apparel de Gymshark
* l’univers performance / nutrition sportive / compléments d’ESN

⚠️ Important :

Je ne veux PAS copier Gymshark ou ESN.

Ce sont uniquement des références de positionnement et d’expérience.

NXT doit avoir sa propre identité visuelle, son propre branding et sa propre expérience utilisateur.

Jewelry n’a aucun rapport avec NXT et ne doit pas être pris en compte dans cette architecture.

⸻

2. Objectif

Je quitte Shopify et je veux construire mon propre écosystème e-commerce.

Je veux déterminer la meilleure architecture backend pour NXT.

Je réfléchis actuellement entre :

Option A

Backend entièrement développé par moi.

Option B

Medusa comme moteur e-commerce.

Option C

Architecture hybride.

Je veux que tu m’aides à déterminer objectivement la meilleure approche.

Ne pars pas du principe que Medusa est meilleur parce qu’il est spécialisé dans l’e-commerce.

Ne pars pas non plus du principe qu’un backend maison est meilleur parce qu’il donne plus de contrôle.

Je veux une analyse basée sur les besoins réels de NXT.

⸻

3. Stack envisagée

Je travaille principalement avec :

* Next.js
* TypeScript
* Supabase
* PostgreSQL
* Vercel
* Stripe

Services éventuellement utilisés :

* Resend pour les emails
* Cloudflare R2 ou Supabase Storage pour les images
* éventuellement un service de recherche
* éventuellement un service d’analytics

Je veux limiter le nombre de services externes lorsque ce n’est pas nécessaire.

⸻

4. Vision technique

Je veux que NXT possède une architecture capable d’évoluer de :

NXT Clothing

vers :

NXT
│
├── Clothing
│
└── Nutrition

sans devoir refaire complètement le backend.

Le backend doit donc être pensé comme un commerce engine générique, et non comme un backend uniquement destiné aux vêtements.

⸻

5. Fonctionnalités principales

Produits

Le backend doit permettre de gérer :

* produits
* catégories
* collections
* marques si nécessaire
* types de produits
* variantes
* options
* attributs
* images
* vidéos éventuellement
* prix
* prix barrés
* SKU
* barcode / EAN si nécessaire
* stock
* statut
* visibilité
* produits mis en avant
* produits associés
* cross-sell
* upsell

⸻

6. Clothing

NXT Clothing peut avoir :

Produit
↓
NXT Oversized Tee
↓
Variantes
├── S / Black
├── M / Black
├── L / Black
├── XL / Black
├── S / White
└── ...

Il faut pouvoir gérer :

* tailles
* couleurs
* matières
* coupes
* collections
* drops
* saisons
* stock par variante
* précommandes

⸻

7. Nutrition

NXT Nutrition peut avoir :

Produit
↓
NXT Whey
↓
Variantes
├── Chocolate / 1kg
├── Vanilla / 1kg
├── Strawberry / 1kg
└── ...

Ou :

NXT Creatine
├── 300g
├── 500g
└── 1kg

Le système doit donc être suffisamment flexible pour gérer des variantes qui ne sont pas uniquement :

taille + couleur.

Les options peuvent être :

* goût
* poids
* format
* taille
* couleur
* quantité
* parfum
* etc.

⸻

8. Catalogue

Je veux pouvoir créer :

Categories

Exemple :

Clothing
├── T-Shirts
├── Oversized
├── Activewear
├── Seamless
└── Bottoms
Nutrition
├── Protein
├── Creatine
├── Pre-Workout
├── Vitamins
└── Supplements

Collections

Exemple :

Archive 001
Training
New Drop
Performance
Best Sellers

Un produit peut appartenir à plusieurs collections.

⸻

9. Panier

Le backend doit gérer :

* panier invité
* panier utilisateur connecté
* ajout produit
* suppression
* modification quantité
* variantes
* fusion panier invité → compte
* validation disponibilité stock
* calcul total
* promotions
* livraison
* taxes

Important :

Le prix final doit toujours être recalculé côté serveur.

Le client ne doit jamais pouvoir envoyer :

{
  "price": 1
}

et obtenir un produit à 1 €.

⸻

10. Checkout

Je veux utiliser Stripe.

Le backend doit gérer :

Cart
↓
Server validation
↓
Price calculation
↓
Stock validation
↓
Discount validation
↓
Shipping calculation
↓
Tax calculation
↓
Stripe Checkout / Payment
↓
Webhook
↓
Order creation / confirmation

Je veux notamment gérer :

* paiement réussi
* paiement échoué
* paiement annulé
* remboursement
* remboursement partiel
* webhook Stripe
* idempotence
* prévention des doubles commandes

Je ne veux jamais stocker les informations bancaires.

⸻

11. Commandes

Une commande doit contenir au minimum :

* numéro de commande
* client
* produits
* variantes
* quantités
* prix unitaires
* réductions
* frais de livraison
* taxes
* total
* devise
* statut
* statut paiement
* statut fulfillment
* adresse livraison
* adresse facturation
* date
* informations Stripe
* tracking éventuellement

Exemple de statut :

pending
paid
processing
shipped
delivered
cancelled
refunded
partially_refunded

Mais propose une architecture plus propre si nécessaire.

⸻

12. Inventory

Je veux un vrai système de stock.

Il doit pouvoir gérer :

available
reserved
committed
incoming

ou une architecture équivalente.

Je veux notamment éviter :

Stock = 1
Client A → achète
Client B → achète
=> 2 commandes pour 1 produit

Le backend doit gérer correctement la concurrence.

Je veux également un historique des mouvements :

+100 stock initial
-1 commande #1001
-1 commande #1002
+50 réapprovisionnement

⸻

13. Précommandes

Les précommandes sont importantes pour NXT Clothing.

Exemple :

ARCHIVE 001
12 / 20 précommandes

Je veux pouvoir définir :

* objectif de précommandes
* date de début
* date de fin
* nombre maximal
* statut
* produit concerné
* variantes
* seuil de lancement de production

Exemple :

0 / 20
↓
12 / 20
↓
20 / 20
↓
Production triggered

Je veux pouvoir gérer cette logique depuis l’admin.

⸻

14. Promotions

Je veux pouvoir créer depuis l’administration :

* code promo
* réduction %
* réduction fixe
* livraison gratuite
* montant minimum
* produits concernés
* collections concernées
* date de début
* date de fin
* limite d’utilisation
* limite par utilisateur

Exemple :

NXT10
10 %
Minimum:
50 €
Utilisations:
100

Le backend doit impérativement recalculer et valider la réduction côté serveur.

⸻

15. Customers

Je veux gérer :

* compte client
* email
* nom
* prénom
* téléphone
* adresses
* commandes
* historique
* wishlist éventuellement
* préférences
* consentements
* date de création

Je veux pouvoir utiliser Supabase Auth si cela reste pertinent.

⸻

16. Authentication

Analyse si je dois utiliser :

Supabase Auth

ou

Auth.js

ou autre solution.

Je veux une solution :

* sécurisée
* simple
* compatible Next.js
* facile à maintenir
* adaptée à un e-commerce

⸻

17. Admin

C’est un point extrêmement important.

Je veux pouvoir gérer NXT sans modifier le code pour les opérations courantes.

Dashboard :

Dashboard
│
├── Orders
├── Products
├── Categories
├── Collections
├── Customers
├── Inventory
├── Promotions
├── Preorders
├── Shipping
├── Returns
├── Analytics
└── Settings

Je veux pouvoir :

Products

Créer / modifier / supprimer un produit.

Orders

Voir et gérer les commandes.

Customers

Voir les clients et leurs commandes.

Inventory

Modifier le stock et voir l’historique.

Promotions

Créer des codes promo.

Preorders

Voir :

Archive 001
12 / 20

et gérer le statut.

⸻

18. Permissions

Je veux un système de rôles.

Par exemple :

owner
admin
manager
support
editor

Chaque rôle doit avoir des permissions différentes.

Exemple :

support
→ commandes
→ clients
editor
→ produits
→ collections
admin
→ presque tout
owner
→ tout

Je veux que les permissions soient vérifiées côté serveur.

⸻

19. Shipping

Je veux que l’architecture permette de gérer :

* livraison standard
* livraison express
* livraison gratuite
* seuil de livraison gratuite
* transporteur
* tracking
* statut d’expédition

Je veux pouvoir faire évoluer le système vers différents pays.

⸻

20. Taxes

Le système doit pouvoir évoluer vers :

* France
* UE
* autres pays

Je veux que les taxes ne soient pas codées en dur dans le frontend.

Analyse si je dois gérer les taxes moi-même ou utiliser un service externe.

⸻

21. Multi-currency

Aujourd’hui :

EUR

Mais potentiellement :

EUR
GBP
USD
CAD

Je veux savoir comment prévoir cette évolution sans complexifier inutilement le projet.

⸻

22. Emails

Je pourrais utiliser Resend.

Le backend pourrait envoyer :

* confirmation commande
* paiement confirmé
* commande expédiée
* tracking
* remboursement
* reset password
* confirmation compte
* précommande confirmée
* lancement de production
* etc.

Je veux une architecture permettant de déclencher ces emails proprement via des événements.

⸻

23. Architecture event-driven

Analyse si NXT devrait utiliser un système d’événements.

Exemple :

order.paid
     ↓
├── send confirmation email
├── update inventory
├── create fulfillment
├── analytics
└── customer notification

Je ne veux cependant pas introduire Kafka ou une infrastructure énorme inutilement.

Propose une solution adaptée à une petite / moyenne marque.

⸻

24. Base de données

Je veux une proposition de schéma PostgreSQL.

Tables potentielles :

products
product_variants
product_options
product_option_values
product_images
categories
collections
collection_products
inventory
inventory_locations
inventory_movements
customers
addresses
carts
cart_items
orders
order_items
order_addresses
payments
refunds
discounts
discount_rules
discount_usages
preorders
shipments
shipment_items
returns
return_items
wishlists
wishlist_items
admin_users
roles
permissions

⚠️ Ne crée pas automatiquement toutes ces tables.

Analyse ce qui est réellement nécessaire.

Je veux éviter l’over-engineering.

⸻

25. API

Je veux une architecture API propre.

Détermine si je devrais utiliser :

* Next.js Server Actions
* Route Handlers
* REST API
* tRPC
* combinaison de plusieurs

Je veux notamment savoir comment séparer :

Public Store API
Customer API
Admin API
Internal services
Webhooks

⸻

26. Sécurité

Analyse en détail :

* authentication
* authorization
* RBAC
* validation des données
* Zod
* SQL injection
* XSS
* CSRF
* rate limiting
* webhook security
* Stripe signature verification
* idempotency
* prix côté serveur
* stock côté serveur
* permissions Supabase
* Row Level Security
* secrets
* environment variables
* logs
* audit logs

Je veux que les parties critiques soient côté serveur.

⸻

27. Supabase

Je veux savoir précisément comment utiliser Supabase.

Par exemple :

Supabase
├── PostgreSQL
├── Auth
├── Storage
└── Realtime éventuellement

Je veux savoir ce qui doit être accessible directement depuis le frontend et ce qui doit obligatoirement passer par le backend.

Je veux notamment éviter de donner trop de permissions au frontend.

⸻

28. Stripe

Je veux une architecture Stripe propre.

Analyse notamment :

Customer
Payment Intent
Checkout Session
Webhook
Refund

et la relation avec :

customer
order
payment
refund

Je veux que la base de données NXT reste la source de vérité métier.

⸻

29. SEO

Le backend doit permettre au frontend de générer facilement :

* slug
* metadata
* title
* description
* canonical
* sitemap
* structured data
* disponibilité produit

Je veux notamment éviter qu’un changement de nom de produit casse les URLs existantes.

⸻

30. Performance

Je veux que le système puisse supporter :

* quelques milliers de produits
* plusieurs milliers de clients
* plusieurs dizaines de milliers de commandes
* pics de trafic lors des drops

Exemple :

ARCHIVE 002
↓
Instagram campaign
↓
500 personnes arrivent simultanément

Le système doit rester fiable.

⸻

31. Scalabilité

Je ne cherche pas à construire une infrastructure pour Amazon.

Je veux quelque chose adapté à :

0 → 10 000 clients
10 000 → 100 000 clients

avec la possibilité d’évoluer ensuite.

Explique à quel moment certaines briques deviendraient nécessaires.

⸻

32. Observabilité

Propose une stratégie simple pour :

* logs
* erreurs
* monitoring
* Stripe webhook failures
* commandes échouées
* erreurs API
* performance
* alertes

Je veux pouvoir comprendre rapidement pourquoi une commande n’a pas fonctionné.

⸻

33. Architecture de code

Si le backend maison est recommandé, propose une structure de projet propre.

Par exemple :

src/
│
├── app/
│   ├── (store)/
│   ├── account/
│   ├── checkout/
│   ├── admin/
│   └── api/
│
├── modules/
│   ├── products/
│   ├── cart/
│   ├── orders/
│   ├── customers/
│   ├── inventory/
│   ├── promotions/
│   ├── payments/
│   ├── shipping/
│   └── preorders/
│
├── lib/
│   ├── db/
│   ├── stripe/
│   ├── auth/
│   ├── email/
│   └── validation/
│
└── types/

Mais propose une meilleure organisation si nécessaire.

⸻

34. Principe important

Je veux éviter deux extrêmes :

Extrême 1

Faire quelque chose de trop simple :

Next.js
+
Supabase
+
Stripe

sans architecture métier correcte.

Extrême 2

Construire une usine :

microservices
Kafka
Redis
Kubernetes
GraphQL
event bus
etc.

alors que NXT n’en a pas besoin.

Je veux une architecture modulaire monolithique si c’est le meilleur compromis.

⸻

35. Medusa

Compare précisément cette architecture avec Medusa.

Je veux savoir :

* ce que Medusa me donne immédiatement
* ce que je devrais quand même développer
* ce que je risque de devoir contourner
* ce que je perds en contrôle
* les coûts de maintenance
* la complexité
* la possibilité de personnalisation
* la facilité de migration
* la scalabilité

Je veux particulièrement savoir si Medusa est réellement pertinent pour une marque comme NXT ou si un backend maison avec Supabase est plus logique.

⸻

36. Migration depuis Shopify

Je quitte Shopify.

Analyse comment prévoir une migration :

Shopify
↓
Products
Customers
Orders
Discounts
Images

vers le nouveau système.

Je veux éviter de perdre :

* données clients
* commandes
* produits
* SEO
* URLs
* historique

⸻

37. Développement progressif

Je ne veux pas développer tout le système avant le lancement.

Propose une roadmap :

Phase 1 — MVP

Uniquement le nécessaire pour lancer NXT Clothing.

Phase 2

* meilleur admin
* promotions
* précommandes avancées
* analytics
* fidélité éventuellement

Phase 3

NXT Nutrition.

Phase 4

Internationalisation / multi-currency / etc.

Pour chaque phase, indique ce qui doit être développé et ce qui peut attendre.

⸻

38. Estimation

Donne-moi une estimation réaliste de la difficulté pour un développeur solo.

Par exemple :

MVP
██████░░░░
Production-ready
████████░░
Full e-commerce platform
██████████

Mais surtout explique concrètement où se trouve la difficulté.

⸻

39. Décision finale

À la fin de ton analyse, je veux que tu me donnes :

Architecture recommandée

Frontend
?
Backend
?
Database
?
Auth
?
Payments
?
Storage
?
Emails
?
Hosting
?

Pourquoi ?

Explique précisément pourquoi cette architecture correspond à NXT.

Ce qu’il ne faut PAS construire

Liste les fonctionnalités / technologies que je devrais éviter au début.

Ce qu’il faut absolument bien construire

Liste les parties critiques :

* commandes
* paiements
* stock
* sécurité
* etc.

⸻

40. Principe directeur

Le résultat final doit être :

Une infrastructure e-commerce moderne, personnalisable et évolutive pour une marque fitness qui combine l’univers apparel de Gymshark et la nutrition sportive d’ESN, sans copier leur architecture et sans recréer inutilement Shopify.

Je veux pouvoir garder le contrôle total de mon expérience client tout en évitant de passer des mois à développer des fonctionnalités e-commerce basiques.

La priorité est :

simplicité → fiabilité → sécurité → évolutivité → personnalisation.

Ne sur-engineer pas le projet.

Commence par analyser les besoins, puis compare les architectures, puis propose la solution.