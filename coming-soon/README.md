# Page « Bientôt disponible » — NXT

Une seule page HTML, sans dépendance : tu peux l'héberger n'importe où en quelques minutes.

## Voir la page en local

Ouvre `index.html` directement dans ton navigateur (double-clic dessus) pour voir le rendu.

⚠️ **Le formulaire d'inscription ne peut pas fonctionner de cette façon** — en local, il n'y a aucun serveur pour recevoir les emails. C'est normal, pas un bug : il faut d'abord mettre la page en ligne (voir ci-dessous), le formulaire ne s'active qu'à ce moment-là.

## Héberger en ligne (gratuit)

**Le plus simple — Netlify Drop**
1. Va sur https://app.netlify.com/drop
2. Glisse-dépose ce dossier `coming-soon` entier sur la page
3. Netlify te donne un lien tout de suite (ex. `nxt-bientot.netlify.app`)
4. Tu peux ensuite brancher ton propre nom de domaine dans les réglages du site

**Alternative — Vercel**
1. Va sur https://vercel.com/new
2. Importe ce dossier (ou glisse-le si l'option est proposée)
3. Laisse les réglages par défaut (site statique), déploie

**Alternative — chez ton hébergeur actuel**
Si tu as déjà un hébergement web (OVH, o2switch, etc.), envoie tous les fichiers de ce dossier par FTP à la racine de ton domaine.

## Vérifie avant de publier

**Les dates (un seul endroit).** Tout se règle dans le bloc `RÉGLAGES` en haut du `<script>` de `index.html` :
- `LAUNCH` : l'ouverture du drop, prévue le **1er décembre 2026 à minuit, heure de Paris** (hypothèse à confirmer). Elle pilote le compte à rebours.
- `STAGES` : le calendrier de dévoilement, **automatique** (aucune republication nécessaire). À chaque date, une étape se déverrouille et la photo devient nette : 10.11 (Archive 001, et la photo du haut de page se révèle), 17.11 (nutrition), 24.11 (l'heure exacte), 01.12 (ouverture). **Ces dates sont des propositions de ma part** (J-21, J-14, J-7, J-0) : change-les à ta guise.
- Les « 01.12 » écrits dans le texte (titre, étapes) sont à changer à la main si la date bouge.

**Cohérence avec ce que tu publies.** Le calendrier promet un dévoilement chaque semaine : prévois des posts ou emails qui accompagnent chaque étape, sinon l'effet retombe. L'étape « l'heure exacte » affiche 00h00 : à vérifier si tu ouvres à une autre heure.

**L'offre « -10 % ».** La page promet « -10 % sur ta première commande » (accroche, liste de bénéfices, message de confirmation : cherche « 10 » dans `index.html`). C'est le même pourcentage que la newsletter du site, mais cette page statique n'envoie pas de code : il faut envoyer le code aux inscrits au lancement. Si tu ne veux pas de cette promesse, supprime ces mentions.

**Les visuels.** Le fond est `tee-rack.jpg` (T-shirt sous projecteur, flouté tant que l'étape 01 est verrouillée) ; les cartes du calendrier utilisent `preview-clothing.jpg` et `preview-nutrition.jpg`. Remplace ces fichiers (même nom) pour changer les images. Pour que l'aperçu sur WhatsApp ou Instagram fonctionne, remplace `og:image` par l'adresse complète de l'image une fois la page en ligne.

## Récupérer les emails (« M'avertir »)

Le formulaire est câblé pour **Netlify Forms** : si tu héberges sur Netlify (option ci-dessus), les inscriptions arrivent automatiquement dans ton tableau de bord Netlify → *Site settings → Forms*, sans rien configurer de plus. Netlify t'envoie même un email à chaque inscription si tu actives les notifications dans ce même écran.

Si tu héberges ailleurs (Vercel, FTP...), ce formulaire ne fonctionnera pas tel quel — il faut le brancher sur un service externe gratuit :
1. Crée un compte sur https://formspree.io (2 minutes)
2. Crée un formulaire, il te donne une URL du type `https://formspree.io/f/xxxxxxx`
3. Dans `index.html`, remplace `action="/"` par cette URL dans la balise `<form ...>`, et supprime les attributs `data-netlify="true"` et `netlify-honeypot="company"` (spécifiques à Netlify)

**Avant de publier**, remplace aussi `hello@nxt.example` (dans `index.html`, tout en bas) par ta vraie adresse email de contact — c'est le message affiché si le formulaire ne peut pas s'envoyer.

## Modifier le texte

Tout le texte est dans `index.html` — ouvre-le avec un éditeur de texte (ou demande-moi) et change les lignes entre `<h1>` et `</h1>`, ou dans le `<p>` juste en dessous.
