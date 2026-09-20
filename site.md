# NXT — Vision de marque

NXT est une marque fitness / performance qui cherche à réunir deux univers :

- l'univers apparel, lifestyle, communauté et image de marque d'une marque comme Gymshark
- l'univers performance, nutrition sportive et compléments d'une marque comme ESN

⚠️ Il ne s'agit PAS de copier Gymshark ou ESN.
Ces marques servent uniquement de références de positionnement et d'expérience.

NXT doit avoir sa propre identité visuelle, son propre ton et sa propre direction artistique.

## Architecture de marque

NXT
│
├── NXT CLOTHING
│   ├── T-shirts
│   ├── Oversized
│   ├── Activewear
│   ├── Seamless
│   └── Collections / Drops
│
└── NXT NUTRITION
    ├── Whey
    ├── Creatine
    ├── Pre-workout
    ├── Vitamins
    └── autres produits de nutrition sportive

L'objectif est que Clothing et Nutrition ne donnent pas l'impression d'être deux entreprises différentes.

Ils doivent fonctionner comme deux catégories d'une même marque :

NXT = PERFORMANCE + LIFESTYLE

Le client doit pouvoir découvrir un vêtement NXT, puis découvrir la nutrition NXT, et inversement.

## Positionnement

NXT doit être :

- moderne
- premium
- sportif
- minimaliste
- jeune
- orienté performance
- lifestyle
- communautaire
- accessible
- visuellement fort

Je veux éviter une image :

- trop "bodybuilding"
- trop pharmacie / laboratoire
- trop générique
- trop dropshipping
- trop agressive
- trop technique
- ou qui ressemble directement à ESN ou Gymshark.

## Direction artistique

L'identité actuelle de NXT repose notamment sur :

- noir
- blanc
- accent jaune
- typographie forte
- design minimaliste
- photographie sportive / lifestyle
- esthétique urbaine
- esthétique salle de sport
- produits mis en avant de manière premium

Le slogan actuel est :

"More than clothes."

Cependant, avec l'arrivée de NXT Nutrition, la communication doit progressivement évoluer vers une vision plus large de NXT.

NXT ne doit plus être perçue uniquement comme une marque de vêtements.

L'idée est plutôt :

NXT = une marque pour les personnes qui veulent progresser.

Cela peut concerner :

- leur physique
- leur performance
- leur discipline
- leur lifestyle
- leur alimentation
- leur entraînement

## Inspiration

Gymshark peut servir de référence pour :

- branding
- communauté
- influence
- campagnes sportives
- vêtements
- lifestyle
- drops
- réseaux sociaux

ESN peut servir de référence pour :

- nutrition sportive
- packaging
- présentation produit
- gamme de compléments
- crédibilité produit
- e-commerce nutrition

Mais NXT doit avoir une identité distincte.

---

# Conséquence sur l'architecture e-commerce

Le site doit donc être pensé comme une véritable plateforme NXT et non comme une simple boutique de vêtements.

Exemple :

NXT
│
├── SHOP
│   ├── CLOTHING
│   └── NUTRITION
│
├── NEW
├── COLLECTIONS
├── PERFORMANCE
├── ABOUT
└── ACCOUNT

Le système backend doit pouvoir gérer plusieurs types de produits tout en gardant une seule expérience client.

Les produits Clothing peuvent avoir :

- tailles
- couleurs
- variantes
- stocks
- collections
- drops
- précommandes

Les produits Nutrition peuvent avoir :

- poids
- saveurs
- formats
- lots
- stocks
- DLC / informations réglementaires si nécessaire
- variantes

Il faut donc éviter de construire une architecture exclusivement pensée pour le textile.

---

# Objectif final

Je veux construire une marque qui puisse évoluer progressivement :

PHASE 1

NXT Clothing

↓

PHASE 2

NXT Clothing + NXT Nutrition

↓

PHASE 3

NXT devient une marque fitness complète autour de :

APPAREL
+
NUTRITION
+
PERFORMANCE
+
COMMUNITY

L'architecture technique doit permettre cette évolution sans devoir reconstruire complètement le site et le backend.

---

# Question importante pour l'architecture

Lorsque tu compares :

- Shopify
- Medusa
- backend maison
- architecture hybride

ne considère donc pas NXT comme une simple marque de vêtements.

Considère NXT comme une future marque fitness combinant :

"Gymshark-style brand + ESN-style nutrition"

tout en conservant une identité propre à NXT.

L'architecture doit permettre de gérer Clothing et Nutrition dans un même écosystème.