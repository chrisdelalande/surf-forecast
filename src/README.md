# Sources de Surf Check

`index.html` (à la racine du dépôt) est **généré** : ne le modifie pas à la main.

| Fichier | Rôle |
|---|---|
| `head3.html` | Structure de la page et tout le CSS |
| `script3.js` | Logique : verdict, créneaux, soleil, puis rendu (accueil, jours, indicateurs, heures) |
| `router.js` | Navigation entre les écrans (accueil, spot, sessions, profil) |
| `live_loader.js` | Appel Open-Meteo au chargement, cache hors ligne |
| `gen_live.py` | Injection des données initiales (vides : rien de personnel n'est publié) |
| `build_live.py`, `build.sh` | Assemblage |

Les photos sont dans `img/`. Les règles de design sont dans [`docs/DA.md`](../docs/DA.md) : à lire avant d'ajouter un écran.

Régénérer : `sh src/build.sh` (Python 3 requis).
