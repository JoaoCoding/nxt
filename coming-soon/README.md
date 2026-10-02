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

## Vérifie l'offre avant de publier

La page propose « -10% sur ta première commande, réservé aux 200 premiers inscrits » — c'est un exemple pour donner une vraie raison de s'inscrire (une page sans offre convertit nettement moins). Si tu ne veux pas de cette réduction, ou si tu veux un autre chiffre :
- Ouvre `index.html`, cherche `-10%` (deux occurrences : le bandeau sous le titre, et le bloc « -10% offert ») et ajuste ou supprime.
- Si tu retires l'offre, adapte aussi la phrase juste en dessous du formulaire.

## Récupérer les emails (« M'avertir »)

Le formulaire est câblé pour **Netlify Forms** : si tu héberges sur Netlify (option ci-dessus), les inscriptions arrivent automatiquement dans ton tableau de bord Netlify → *Site settings → Forms*, sans rien configurer de plus. Netlify t'envoie même un email à chaque inscription si tu actives les notifications dans ce même écran.

Si tu héberges ailleurs (Vercel, FTP...), ce formulaire ne fonctionnera pas tel quel — il faut le brancher sur un service externe gratuit :
1. Crée un compte sur https://formspree.io (2 minutes)
2. Crée un formulaire, il te donne une URL du type `https://formspree.io/f/xxxxxxx`
3. Dans `index.html`, remplace `action="/"` par cette URL dans la balise `<form ...>`, et supprime les attributs `data-netlify="true"` et `netlify-honeypot="company"` (spécifiques à Netlify)

**Avant de publier**, remplace aussi `hello@nxt.example` (dans `index.html`, tout en bas) par ta vraie adresse email de contact — c'est le message affiché si le formulaire ne peut pas s'envoyer.

## Modifier le texte

Tout le texte est dans `index.html` — ouvre-le avec un éditeur de texte (ou demande-moi) et change les lignes entre `<h1>` et `</h1>`, ou dans le `<p>` juste en dessous.
