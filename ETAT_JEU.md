# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la publication préparée de la v75 (lisibilité du Memory)._

## Version courante : v75

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v75/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v75 — PWA web / iPhone

- **Memory agrandi** : grille **3 colonnes × 4 rangées**, cartes de
  **240 × 170 px** au lieu de 110 × 130.
- **Sujets triplés** : poisson, étoile, cadeau, sapin, bougie et bonhomme de
  neige, avec contours et détails renforcés.
- **Contraste amélioré** : fond bleuté derrière chaque sujet, bougie et bonhomme
  de neige blancs enfin lisibles, gros « ? » au dos des cartes.
- Rendu vérifié dans Chromium sur ordinateur et sur téléphone 390 × 844.
- Toutes les améliorations et tous les seconds niveaux de la v74 sont conservés.

### Architecture et publication

- `docs/app.js` : moteur PWA web de référence, contenant les nouveautés v75.
- `main.py` : moteur Python/local historique, dont l'écran affiche aussi v75.
- `docs/` : racine canonique ; `docs/v75/` : copie versionnée anti-cache.
- `docs/version.json` et `docs/v75/version.json` : `{"v": "v75"}`.
- Service worker : cache `manoir-noel-v75`, ressources en `?v=75`.
- GitHub Pages déploie `docs/` à chaque push sur `main` via
  `.github/workflows/deploy-pages.yml`.

### Tests

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 231 assertions
node test_rooms_bot.js             # robot de marche dans la maison
node test_sw.js                    # réseau, hors ligne, isolation (2 scopes)
python test_publish.py             # pages, manifestes, SW : ressources existantes
python test_smoke.py               # partie Python complète headless (SDL dummy)
python test_reachability.py        # BFS : toutes les pièces accessibles
```

Les tests vérifient notamment les dimensions et les limites des 12 grandes
cartes, les transitions de niveaux et un parcours complet de la plateforme.

### Historique

- **v73** : jeu de l'araignée agrandi et décor renforcé.
- **v74** : Memory, nage et plateforme améliorés ; seconds niveaux pour la
  neige, l'invasion, l'Arkanoïd et la plateforme.
- **v75** (courante) : cartes et sujets du Memory fortement agrandis et
  contrastes corrigés pour le téléphone.
