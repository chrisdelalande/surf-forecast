# Direction artistique

Référence pour toutes les nouvelles pages. Décidée avec Chris le 22/12/2026.

## Principes

1. **Le verdict d'abord.** Un mot (Go, Correct, Plat, Trop costaud), en très grand, sur la photo. Jamais de note chiffrée tant que le calcul n'est pas calibré sur de vraies sessions.
2. **Pour la personne qui regarde, pas pour tout le monde.** Le barème vient de son profil. Les textes parlent de « ton niveau » et du spot, jamais de conditions générales.
3. **L'essentiel sans scroller.** Photo et verdict sur un tiers de l'écran. Les jours et les premiers chiffres tiennent dans le reste.
4. **Le détail au clic.** Un indicateur montre un chiffre. L'explication s'ouvre dans une feuille en bas de l'écran.
5. **Les codes d'une app mobile.** Une colonne, des cibles d'au moins 44 px de haut, des gestes, des transitions courtes.

## Photos

- De vraies photos de surf, libres de droits. Pas de dessin ni d'illustration, sauf l'icône, les écrans vides (Mes sessions, accueil sans spot) et la confirmation d'un avis.
- La photo dépend du verdict : `img/go.webp`, `correct.webp`, `plat.webp`, `costaud.webp`.
- Un dégradé sombre en haut et en bas garde le texte blanc lisible. Le sujet reste visible entre les deux.
- Format WebP, environ 1000 px de large, moins de 200 Ko. Une photo se charge à son premier affichage.

| Fichier | Source |
|---|---|
| `go.webp` | https://www.pexels.com/photo/5007367/ |
| `correct.webp` | https://www.pexels.com/photo/2959611/ |
| `plat.webp` | https://www.pexels.com/photo/3560452/ |
| `costaud.webp` | https://www.pexels.com/photo/19262891/ |
| `accueil.webp` | https://www.pexels.com/photo/36913648/ |
| `spot-pornichet.webp` | https://www.pexels.com/photo/33405063/ |
| `debut.webp` (première question) | https://www.pexels.com/photo/8050356/ |
| `niveau-1.webp` à `niveau-4.webp` | https://www.pexels.com/photo/1654495/, 8050357, 16354188, 7566641. Toutes les quatre teintées du même doré : une série, pas quatre images |
| `taille.webp` | https://www.pexels.com/photo/147414/ |
| `combi.webp`, `planches.webp` | https://www.pexels.com/photo/1654488/, 3660188 |
| `profil.webp` (onglet Profil), moins saturée pour rejoindre l'accueil | https://www.pexels.com/photo/12243507/ |
| `bilan.webp` (fin des questions) | https://www.pexels.com/photo/16354189/ |
| `spot-rochers.webp` (spots ajoutés) | https://www.pexels.com/photo/36423658/ |
| `spot-large.webp` (spots ajoutés) | https://www.pexels.com/photo/4611988/ |

Licence Pexels : https://www.pexels.com/license/ (usage gratuit, attribution facultative).

## Icône

Une vague bleue `#0e4358` et un soleil `#fffaf0` sur fond jaune `#f6c445`. Forme choisie par Chris le 22/12/2026, bleu le 31/12/2026 (l'ancien, vert très sombre, tirait vers le noir), jaune le même jour (l'ancien ocre était plus orangé). C'est une exception à la règle « pas de dessin » : une photo devient illisible à cette taille.

| Fichier | Usage |
|---|---|
| `img/apple-touch-icon.png` | Écran d'accueil de l'iPhone, 180 px, carré plein (iOS arrondit les coins) |
| `img/icon.svg` | Favicon, coins arrondis |
| `img/favicon.png` | Favicon de secours, 48 px |

Nom sous l'icône : « nalugo » (`apple-mobile-web-app-title` dans `src/build.py`). L'iPhone l'enregistre quand on ajoute le raccourci : un raccourci existant garde l'ancien nom.

**Où va le nom** (choix de Chris, 31/12/2026) : écran d'ouverture, icône, titre de la page, première question, conseil d'installation, Sources, aperçu du lien partagé (`img/partage.png`, 1200 x 630). Pas sur l'accueil : « Hello » et le prénom suffisent. « nalugo » en minuscules pour le logo et l'icône, « Nalugo » dans une phrase.

L'icône et l'écran d'ouverture sont la même vague : la dernière pose de `src/wave.js`. Si elle change, refaire les trois fichiers et augmenter `?v=` dans `src/build.py`.

## Typographie

`"Helvetica Neue", Helvetica, Roboto, Arial, sans-serif`. Ces polices sont déjà sur les appareils : rien à télécharger.

**Sept tailles, pas une de plus.** Dans le code, on écrit le nom, jamais les pixels.

| Nom | Taille | Graisse | Usage |
|---|---|---|---|
| `--t-verdict` | 56 px | 700 | Verdict, « Trop costaud » compris |
| `--t-title` | 32 px | 700, 500 sur une photo | Titre d'écran, nom du spot sur sa bannière, chiffre clé |
| `--t-step` | 24 px | 700 | Titre d'une étape, d'une feuille, d'une erreur |
| `--t-section` | 20 px | 700 | Titre de section, date d'un jour |
| `--t-text` | 16 px | 400 ou 700 | Texte, boutons, champs, noms d'indicateurs |
| `--t-detail` | 14 px | 400 ou 700 | Détail, message, heures |
| `--t-mini` | 12 px | 400 ou 700 | Barre d'onglets, crédit de carte, heures quand il y en a plus de dix |

Casse normale partout : pas de petits labels en majuscules espacées.

## Arrondis et espacements

| Arrondi | Taille | Usage |
|---|---|---|
| `--r-bar` | 4 px | Barres des graphiques, crédit de carte |
| `--r-small` | 8 px | Tag, vignette, heure choisie |
| `--r-card` | 12 px | Cartes, boutons, champs |
| `--r-large` | 20 px | Bannières, feuille |

Espacements : 4, 8, 12, 16, 24 et 32 px (`--s4` à `--s32`). Marge latérale : 16 px partout, photos comprises. Seules exceptions : les réglages au pixel d'un dessin ou d'un alignement optique (repère de carte, chevron de retour, verdict, barres).

## Couleurs

Trois familles, chacune avec un seul rôle. Choisies par Chris le 01/01/2027, après le logo (version « B, accorder et signer »).

**1. Le verdict.** Ces couleurs ne servent à rien d'autre :

| Verdict | Nom | Couleur |
|---|---|---|
| Go | `--go` | `#1c7f49` |
| Correct | `--correct` | `#a85f00` |
| Plat | `--plat` | `#626c70` |
| Trop costaud | `--costaud` | `#c0311f` |

Seule exception : le rouge sert aussi aux actions qui suppriment.

**2. Le logo.**

| Nom | Couleur | Usage |
|---|---|---|
| `--blue` | `#0e4358` | « Ici, tu peux agir » ou « c'est choisi » : boutons, onglet actif, choix, heure choisie, progression, contour d'un champ actif. Aussi le fond sous une photo ou une carte pendant qu'elle charge, et la barre du navigateur |
| `--sun` | `#f6c445` | Logo et écran d'ouverture seulement. Jamais dans les écrans : trop proche de Correct, et un texte blanc dessus est illisible |

**3. Les fonds et les gris**, légèrement bleutés pour aller avec le logo.

| Nom | Couleur | Usage |
|---|---|---|
| `--bg` | `#fff` | Fond |
| `--ink` | `#111413` | Texte. Plus jamais un fond de bouton |
| `--muted` | `#586469` | Texte secondaire |
| `--zone` | `#f1f3f4` | Cartes, champs |
| `--line` | `#dce1e4` | Traits, bouton désactivé |
| `--neutral` | `#c1cace` | Barres neutres, flèche désactivée |
| `--sand` | `#fdf2cd` | Fond des questions et des conseils |
| `--tide` | `#1d6685` | Marée, et l'eau qui monte dans « À l'aise jusqu'où » |

Dans le code, on écrit le nom, jamais la valeur. Le bleu et le jaune sont répétés dans `src/wave.js`, `src/build.py`, `src/start.js` et `img/icon.svg`, qui ne lisent pas le CSS : les changer ensemble. Le contour de navigation au clavier garde son bleu vif (`#1769d2`), car il doit se voir aussi sur une photo sombre.

La pastille d'un indicateur suit les mêmes seuils que `classify()`. La marée et l'eau n'ont pas de pastille, car elles ne changent pas le verdict.

## Composants

- **Slider des jours** : cartes de 88 × 120 px. La dernière carte visible est coupée au bord pour montrer que la bande glisse, et la bande bouge une fois à la première visite. Au clic, le jour se cale à gauche et prend la couleur du verdict. Les 7 jours passés sont à gauche d'aujourd'hui, en gris, et leur bord dépasse. Une coche marque un jour où une session est notée. Pas de verdict écrit : la couleur et la barre suffisent (il reste dans le libellé pour les lecteurs d'écran). Les jours en tendance ont un contour au lieu d'un fond.
- **Indicateurs** : grille de 2 colonnes, coins de 12 px, sans ombre ni bordure.
- **Heure par heure** : une barre par heure, le meilleur créneau en couleur. On glisse le doigt sur les barres, ou on clique, pour changer d'heure ; la ligne du dessus se met à jour. Toutes les heures tiennent dans la largeur, sinon le glissement entrerait en conflit avec un défilement. Ce bloc se consulte : pas d'action dedans (demande de Chris, 31/12/2026).
- **Feuille de détail** : élément `<dialog>` natif, qui gère seul le clavier et la touche Échap. Titre centré, à la hauteur de la croix (demande de Chris, 31/12/2026). À l'ouverture, aucun bouton n'est entouré. Deux façons de la fermer : la croix en haut à droite, ou la glisser vers le bas (un tiers de sa hauteur, ou un geste vif). Elle suit le doigt, et la petite barre grise en haut l'annonce sur les écrans tactiles. Vaut pour toutes les feuilles, confirmations comprises : glisser, c'est annuler. Confirmation (« C'est noté », « Supprimer cette session ? ») : tout le texte est centré (demande de Chris, 01/01/2027). Les fiches à lire restent à gauche.
- **Boutons** : 52 px de haut, bleu du logo. Rouge pour retirer. Jamais de bouton « Fermer » en bas d'une feuille, la croix suffit (demande de Chris, 31/12/2026). Deux actions : côte à côte, celle qui supprime à gauche, en gris et texte rouge.
- **Bouton flottant** : l'action principale d'un écran, au-dessus de la barre d'onglets, sous le pouce. Un seul par écran, toujours le même : « Ajouter un spot » sur l'accueil, « J'ai surfé… » sur un spot, « Noter une session » sur Mes sessions.
- **Étapes** : une question par feuille, sur fond sable. Un toucher fait avancer. L'avancement se lit dans les tirets du haut, jamais en toutes lettres (demande de Chris, 01/01/2027) ; « Étape 1 sur 3 » reste caché pour les lecteurs d'écran. Un jour passé se dit dans la question : « Hier, tu as surfé à quelle heure ? ». Choix courts (heures, jours) : cases de 52 px de haut, 4 par ligne, jamais étirées. Flèche retour qui garde la réponse, croix. « Réessayer » : 44 px, blanc sur photo.
- **Champ** : `.field`, 52 px de haut, le même partout.
- **Erreur** : deux formes. Sur la photo, une phrase et « Réessayer ». Sous un champ, icône d'alerte et texte foncé (`say(id, texte, true)` dans `add.js`). Une recherche sans résultat n'est pas une erreur : texte gris.
- **Désactivé** : du gris, jamais de transparence.
- **Attente** : « Je regarde la mer… » pour les prévisions, partout.
- **Icônes communes** : dessinées une seule fois en haut du `<body>` et appelées avec `icon('chev')` ou `<use href="#i-chev"/>`. `class="flip"` pour l'autre sens.
- **Animations** : 200 à 400 ms, coupées si le téléphone demande moins d'animations.

## Écrans

- **Accueil** : photo générique (290 px), « Hello » et le prénom du profil, puis une phrase sur l'état de la mer qui ne choisit pas le spot à sa place. En dessous, une bannière photo par spot (164 px). « Ajouter un spot » est le bouton flottant.
- **Accueil sans spot** : une dune et ses oyats, soleil couchant et petite vague, puis « Elle est où, ta plage ? ». Un paysage naturel, sans construction : un phare a été refusé par Chris le 01/01/2027. Même trait que les planches de Mes sessions (contour 1,6 px, détails 1,1 px, gris, sans aplat). Le titre « Mes spots » revient avec le premier spot. Sous 620 px de haut, le texte reste seul.
- **Tag d'une bannière** : le premier jour Go avec son heure, sinon le premier Correct, sinon le verdict du premier jour. Le spot, lui, s'ouvre toujours sur aujourd'hui (demain quand le dernier créneau du jour est passé).
- **Page d'un spot** : chevron de retour seul en haut à gauche de la photo, sans fond. La zone à toucher reste de 44 px.
- **Marée** : la courbe du jour, de 6h à 22h, avec un point sur le créneau conseillé. Jamais de flèche en caractère (↗) : l'iPhone l'affiche en emoji.
- **Barre d'onglets** : Spots, Sessions, Profil, fixe en bas, 49 px plus la zone du bas de l'écran, comme une app iOS.
- **Noter une session** : « J'ai surfé aujourd'hui » flotte sur la page du spot et suit le jour choisi ; absent sur un jour à venir. Trois étapes : l'heure, « C'était comment ? » (Gros kiff, Ça allait, Décevante), « Et les vagues, pour toi ? » (Trop petites, À ma taille, Trop costaudes). Deux avis séparés, car on peut aimer une session trop costaude. « C'est noté » tient en deux lignes, sans chiffres.
- **Donner mon avis** (choix de Chris, 01/01/2027) : première entrée sous le barème, dans Profil. Trois étapes : une note de 1 à 5, le point à améliorer, puis « Dis-nous en plus », facultatif sauf après « Autre chose ». Pas de signature. La mention sur les données est sous le bouton. « Merci, c'est envoyé » n'apparaît que si l'avis est bien écrit, avec une bouteille à la mer dessinée au même trait que les écrans vides. En cas d'échec, le texte reste et le bouton devient « Réessayer ».
- **Mes sessions** : photo, une ligne par session avec le lieu et l'heure en titre, puis l'avis seul. L'avis complet et le verdict de l'appli s'ouvrent au clic. Depuis cet écran, deux étapes de plus demandent le spot et le jour.
- **Mes sessions, liste vide** : deux planches plantées dans le sable, un soleil et une petite vague au fond, puis « Alors, c'était comment ? » (choix de Chris, 01/01/2027). Dessin au trait, en gris, sans aplat : contour de 1,6 px, détails de 1,1 px. Un trait s'arrête avant ce qui passe devant lui. Une première version en silhouettes pleines a été refusée : « trop IA design ». Pas de phrase sur la photo tant que la liste est vide.
- **Première ouverture** : une question par écran, sur photo ou sur fond sable. Un choix suffit, l'écran suivant arrive tout seul ; la flèche revient en arrière avec la réponse gardée. Des situations concrètes, jamais « débutant » ou « expert ». Les hauteurs se choisissent sur le corps du surfeur de `taille.webp` : si la photo change, refaire les pourcentages de `SIZES`.
- **Prénom** : écrit directement sur la photo, à la suite de « Bienvenue à l'eau, », dans les mêmes lettres. Pas de champ blanc. Un curseur clignote tant que c'est vide, et toucher la photo suffit pour écrire. 56, 32 ou 24 px selon la longueur.
- **À l'aise jusqu'où** : l'eau monte jusqu'à la ligne choisie avec une houle en surface (0,95 s), puis l'écran suivant arrive.
- **Barème** : la hauteur se lit de bas en haut, en mètres. La vague de l'icône traverse les zones et en prend les couleurs. L'échelle suit le niveau de la personne.
- **Conseil d'installation** : une carte sur l'accueil, seulement après avoir ouvert un spot. Jamais avant les questions (demande de Chris, 23/12/2026).
- **Profil** : photo dans les tons de l'accueil, prénom en grand et une phrase sur sa façon de surfer, sans les chiffres du Go. Puis le barème et des entrées : « Mon profil » (`#reglages`, réponses modifiables une par une) et « Sources » (`#sources`). Rien sur l'accueil (demande de Chris).
- **Changer d'adresse ou de téléphone** : deux entrées en bas de « Mon profil », copier et reprendre. À la première question, « J'ai déjà mes données » n'apparaît que dans le raccourci de l'écran d'accueil.
- **Alerte vent de terre** (choix de Chris, 01/01/2027) : au-delà de 25 km/h, la phrase sous le verdict dit que le vent pousse au large. Le verdict ne change pas. On écrit « Vent trop fort », jamais « Tempête ».
- **Sources** : un seul lien, Open-Meteo.com, car leur licence le demande. Seul autre lien de la rubrique : la carte de vigilance de Météo-France, pour la sécurité (01/01/2027). Sur la page d'un spot, il est dans la rubrique repliée « Sources et limites de la prévision », jamais à découvert (demande de Chris, 01/01/2027). Les autres sont de simples mentions : l'adresse de la licence CC BY 4.0 est écrite en texte (accepté par la licence, article 3.a.1.C), l'IGN demande son nom et la date des données (« lus en direct »), Pexels ne demande rien. « © IGN » reste sur les cartes.
- **Passage d'un écran à l'autre** : glissement de 380 ms. Entre une bannière et son spot, la photo grandit d'un écran à l'autre (460 ms, Safari 18 et plus, sinon glissement). Chaque écran a son adresse (`#spot`, `#sessions`…), donc le geste retour du téléphone fonctionne.

## Écran d'ouverture

- La vague de l'icône se dresse autour d'un soleil fixe, sur fond jaune, puis l'écran s'efface en fondu sur un accueil déjà complet.
- **Sobre : une forme, un mouvement, trois couleurs.** Une version plus détaillée (écume, stries, mur d'eau) a été refusée par Chris le 22/12/2026 : trop complexe, trop « IA ».
- **Une vague qui se crée** : une houle ronde arrive de la gauche, se cambre, puis sa lèvre se jette vers l'avant. Une version où la vague finie sortait de l'eau a été refusée par Chris le 31/12/2026 : « comme une montagne qui monte d'un coup ».
- **Le nom** : « nalugo », en minuscules, crème, dans la mer sous la vague. Il est là dès la première image et chaque lettre se soulève au passage de la houle. Comfortaa 700, choisie par Chris le 31/12/2026, en tracés dans `src/wave.js` : rien à télécharger. Ses premiers essais en Helvetica gras et en lettres tribales ont été écartés. Cette police ne sert qu'au nom, jamais aux textes.
- Dessinée en code dans `src/wave.js` (canvas), chargé avant le reste. Elle bouge dès sa première image. Pendant 1,4 s, l'appli ne fait que télécharger : construire l'accueil la ferait saccader.
- Ce qui précède la page (le lancement par iOS) n'est pas réglable. iOS affiche alors l'image d'ouverture enregistrée à l'ajout du raccourci. Les temps mesurés dans la page sont en bas de Profil, Sources.
- L'appli est gardée dans le téléphone (`sw.js`) : elle s'ouvre sans attendre le réseau. Une nouvelle version du site s'installe quand l'appli passe à l'arrière-plan, jamais sous les yeux.
- Durée : 1,5 s au minimum plus 0,4 s de fondu, 6 s au maximum. Au-delà, l'accueil s'affiche et se remplit ensuite. « Je regarde la mer… » apparaît après 3 s.
- Pas de loader entre deux écrans, ni sur la page d'un spot.
- `img/ouverture-*.png` : première image de l'animation, affichée par iOS avant la page. À refaire si le départ de la vague change. Une par taille d'écran, à compléter si le téléphone change.

## Tirer pour actualiser

- La mer (`#0e4358`, celle de l'icône) remplit l'en-tête avec le doigt, jusqu'en haut de l'écran. Au lâcher, elle dépasse un peu son niveau et revient, roule pendant le chargement, puis se retire. Le texte reste lisible, au-dessus de l'eau. Pas d'icône ni de roue : l'ancienne petite icône a été refusée par Chris le 23/12/2026.
- Le même geste sur l'accueil, la page d'un spot, Sessions et Profil. Mode appli uniquement. Le jour choisi reste choisi.
- Après une demi-heure sans ouvrir l'appli, les prévisions se mettent à jour sur place, sans écran d'ouverture.

## Mouvement

Lent ou bref, jamais les deux au même endroit. Les photos des bannières avancent de 15 % en 13 à 16 s. Tout s'arrête si le téléphone demande de réduire les animations.

## Ajouter un spot

1. **Chercher** : les plages proches d'abord, avec leur vue aérienne. Le nom d'une plage ou d'une commune fonctionne.
2. **Ou toucher la carte** : elle prend tout l'écran sous le titre. Le repère tombe là où on touche, on touche ailleurs ou on le tire pour le déplacer. Une carte de saisie monte du bas et demande le nom. Plan de loin, photo aérienne de près. L'ancien repère fixe au centre a été refusé par Chris le 23/12/2026.
3. **Orienter** : la direction du large est devinée. Après la carte, elle s'affiche en cône sur le repère, avec « Corriger » ; après une recherche, ou si elle n'est pas sûre, l'écran « Vers où regarde la plage ? » la fait confirmer.

Un spot ajouté se retire en bas de sa page. Pornichet ne se retire pas.

Une nouvelle personne ne se voit proposer aucun spot : elle arrive sur « Et toi, tu surfes où ? » et cherche sa plage, touche « Autour de moi » ou la place sur la carte. Pornichet ne reste que chez qui l'avait déjà.

## À éviter

Cartes en verre flouté, dégradés décoratifs, bleu nuit avec accent cyan, pilules partout, icône devant chaque label, emojis.
