# Sources de Nalugo

`index.html` (à la racine du dépôt) est **généré** : ne le modifie pas à la main.

| Fichier | Rôle |
|---|---|
| `head.html` | Structure des écrans et tout le CSS |
| `spots.js` | Liste des spots. Pornichet est réglé dans le code mais caché aux nouvelles personnes, les autres sont enregistrés dans le téléphone (`localStorage`) |
| `profil.js` | Profil du surfeur, barème par palier, questions de la première ouverture et onglet Profil |
| `live_loader.js` | Appel Open-Meteo pour un spot, comparaison de trois modèles de vagues, copie hors ligne de 24 h |
| `forecast.js` | Verdict, créneaux, soleil, puis rendu de l'accueil et de la page d'un spot |
| `router.js` | Navigation entre les écrans |
| `add.js` | Ajout d'un spot : recherche, « Autour de moi » (position demandée au toucher, jamais enregistrée), carte, direction du large |
| `sessions.js` | Noter une session en étapes, et l'écran Mes sessions. Les notes restent dans le téléphone (`surf-sessions`), avec la mer et le verdict du moment |
| `avis.js` | « Donner mon avis » : trois questions depuis Profil, envoyées au Google Sheet de Nalugo. Caché tant que `AVIS_URL` et `CONTACT` sont vides |
| `wave.js` | L'eau : la vague de l'écran d'ouverture et la mer qui monte quand on tire pour actualiser. Chargé avant le reste |
| `start.js` | Démarrage, écran d'ouverture, actualisation |
| `build.py`, `build.sh` | Assemblage |
| `../sw.js` | À la racine, pas généré. Garde l'appli dans le téléphone pour l'ouvrir sans réseau. La mise à jour se fait derrière, et une nouvelle version s'installe quand l'appli passe à l'arrière-plan |

Les photos sont dans `img/`. Les règles de design sont dans [`docs/DA.md`](../docs/DA.md) : à lire avant d'ajouter un écran.

Régénérer : `sh src/build.sh` (Python 3 requis).

## Services appelés depuis le navigateur, sans clé

- **Open-Meteo** : prévisions et 7 jours passés (usage non commercial).
- **IGN, `data.geopf.fr`** : recherche de plages, communes, altitudes, plan et photos aériennes. France métropolitaine seulement.
- **Google Apps Script** : reçoit les avis et répond quand ils sont écrits. Le script est dans [`retours/avis.gs`](../retours/avis.gs). Le modifier ici ne suffit pas : il faut le recoller dans Apps Script et publier une nouvelle version du même déploiement.

Un nouveau service doit être ajouté à la règle de sécurité `CSP` dans `build.py`, sinon le navigateur le bloque.

`lib/` contient [Leaflet](https://leafletjs.com) 1.9.4 (licence BSD), la carte. Elle n'est chargée qu'à l'ouverture de l'écran « Placer sur la carte ».

## Fragile

- **Plage abritée** : la houle vient d'une case au large. `DOUBT` (`live_loader.js`) repère les modèles qui divergent et garde le plus bas. Calé sur une seule observation réelle (Saint-Brévin, 02/01/2027).
- **Direction du large** : devinée avec 72 altitudes IGN à 300, 600 et 1 000 m de la plage. Elle se trompe près d'une pointe ou d'une île, d'où l'étape de confirmation.
- **Verdict d'un spot ajouté** : mêmes seuils que Pornichet, avec un écart de houle accepté de 50° au lieu de 30° (`RANGE` dans `spots.js`). À recaler avec les sessions.
- **Barème par palier** (`LEVELS` dans `profil.js`) : seul le palier 2 reprend le réglage d'origine de Chris. Les autres sont proposés, à recaler avec les sessions.
- **Changer d'adresse** : la mémoire est rangée par adresse de site. « Copier mes données » et « Reprendre mes données » (`profil.js`) la transportent. `sw.js` garde l'ancienne appli ouvrable quand l'ancienne adresse redirige.
- **Avis** : l'adresse du script est publique, donc quelqu'un peut envoyer de faux avis. Le script n'accepte que les réponses de la fiche, 5 000 au plus. Les valeurs de `TOPICS` (`avis.js`) et de `POINTS` (`avis.gs`) doivent rester les mêmes. L'historique des versions du fichier Google peut garder une trace d'un avis effacé.
- **Mémoire** : effacer les données de Safari ou changer de téléphone fait perdre le profil, les spots ajoutés et les sessions notées, sauf si on a utilisé « Copier mes données » avant. Sur iPhone, la mémoire de Safari et celle du raccourci sont séparées.
