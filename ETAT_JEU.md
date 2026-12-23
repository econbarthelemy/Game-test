# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v70 (piano face à Pauline)._

## Version courante : v70

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v70/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v70

Piano de Pauline tourné de 90° dans le sens horaire (v69 -> v70) :

1. **Corps vertical**, clavier intégré sur la face **gauche**, face à Pauline.
2. **Pauline inchangée** : sa main glisse le long des touches (jeu naturel).
3. Touches noires côté corps, notes qui montent, piano dégagé du mur.
4. Rendu contrôlé par capture du vrai moteur de dessin (node + @napi-rs/canvas).

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5220 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6560 lignes) : portage PWA web pour iPhone/navigateur
- **Structure** : `docs/` (racine canonique) + `docs/v70/` (dossier versionné).
  Anciens dossiers v45-v62 supprimés.
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5

### Tests (tous verts en v70)

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 166 assertions
node test_rooms_bot.js             # 8 vérifications (robot de marche)
node test_sw.js                    # SW : réseau, hors ligne, isolation (2 scopes)
python test_publish.py             # pages, manifestes, SW : ressources existantes
python test_smoke.py               # partie complète headless (SDL dummy)
python test_reachability.py        # BFS : toutes les pièces accessibles
```

### Déploiement

- GitHub Pages déploie le dossier `docs/` à chaque push sur `main`
- `.github/workflows/deploy-pages.yml`
- Vérification de version via `docs/version.json` (fetch dans app.js)
- Service worker actif : cache `manoir-noel-v70`

### Historique

- **v62** : nettoyage structure (17 dossiers supprimés, ~90K lignes), nommage
  unifié `app.js`, bug arkanoid ARK_EXPLO colonne 11→9.
- **v68** : retouches (brouillard, portes, piano, Jean, Worms circle∩decor).
- **v69** : piano tourné 90° anti-horaire, gameplay Worms (vies, chutes, visée, jauge).
- **v70** (courante) : piano tourné 90° horaire, clavier face à Pauline.
