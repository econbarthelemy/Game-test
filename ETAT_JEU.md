# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la préparation de la v76 (skis, vie synchronisée, confort iPhone et Memory agrandi)._

## Version courante : v76

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v76/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v76 — PWA web / iPhone

- **Memory agrandi inclus** : grille **3 colonnes × 4 rangées**, cartes de
  **240 × 170 px**, six sujets triplés avec contours et contraste renforcé.
- **Vie synchronisée dans la bataille de boules de neige** : les cœurs restants
  et la jauge utilisent la même couleur, verte puis jaune puis rouge selon les HP.
- **Appui long iPhone corrigé** : pas de cadre bleu de sélection, de menu
  contextuel ou de glisser-déposer pendant la charge d'un tir.
- **Skis et bâtons dans le jardin** : **E / ?** pour les chausser ou les retirer ;
  déplacement rapide et fluide, glisse, traces, bruitages et cri **« Waou !! »**.
- Les skis sont limités au **jardin**, jamais à la terrasse ; toute leur longueur
  et les bâtons sont pris en compte dans les collisions avec les limites.
- Rendu et toucher vérifiés dans Chromium sur ordinateur et téléphone 390 × 844.
- Toutes les améliorations et tous les seconds niveaux des v74 et v75 sont conservés.

### Architecture et publication

- `docs/app.js` : moteur PWA web de référence, contenant les nouveautés v76.
- `main.py` : moteur Python/local historique, dont l'écran affiche aussi v76.
- `docs/` : racine canonique ; `docs/v76/` : copie versionnée anti-cache.
- `docs/version.json` et `docs/v76/version.json` : `{"v": "v76"}`.
- Service worker : cache `manoir-noel-v76`, ressources en `?v=76`.
- GitHub Pages déploie `docs/` à chaque push sur `main` via
  `.github/workflows/deploy-pages.yml`.

### Tests

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 250 assertions
node test_rooms_bot.js             # robot de marche dans la maison
node test_sw.js                    # réseau, hors ligne, isolation (2 scopes)
python test_publish.py             # pages, manifestes, SW : ressources existantes
python test_smoke.py               # partie Python complète headless (SDL dummy)
python test_reachability.py        # BFS : toutes les pièces accessibles
```

Les tests vérifient notamment les grandes cartes du Memory, la vitesse et la
glisse des skis, leurs limites complètes, les couleurs de vie, les transitions
de niveaux et un parcours complet de la plateforme.

### Historique

- **v73** : jeu de l'araignée agrandi et décor renforcé.
- **v74** : Memory, nage et plateforme améliorés ; seconds niveaux pour la
  neige, l'invasion, l'Arkanoïd et la plateforme.
- **v75** : cartes et sujets du Memory fortement agrandis et contrastes corrigés.
- **v76** (courante) : Memory v75 intégré, vie synchronisée, appui long iPhone
  corrigé et skis praticables dans le jardin.
