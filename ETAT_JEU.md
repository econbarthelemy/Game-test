# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v71 (voiture de la cour + correctif titre/cache)._

## Version courante : v71

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v71/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v71

Voiture de la cour (nouvelle modalité de déplacement) + correctifs :

1. **Voiture** garée dans la cour : E/? pour monter, conduite rapide (7,4 vs
   3,5 à pied) avec inertie et braquage, E pour descendre. Confinée à la cour
   (jamais dans la maison). Bulle « ? » de découverte à proximité.
2. **Sons** : klaxon « pouet pouet » à la montée, moteur continu dont le
   régime suit la vitesse, crissement de pneus au braquage fort.
3. **Phares** allumés + faisceau visible + conducteur visible quand on est dedans.
4. **Correctif titre double chute** : `cache.match` exact (plus d'ignoreSearch)
   dans sw.js + titre mémorisé en session (sessionStorage) pour ne pas
   retomber après un rechargement.
5. **Tests** : 179 assertions web (dont 13 voiture), régression SW ?v=,
   vérification dédiée du correctif titre, rendu voiture inspecté visuellement.

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5220 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6560 lignes) : portage PWA web pour iPhone/navigateur
- **Structure** : `docs/` (racine canonique) + `docs/v71/` (dossier versionné).
  Anciens dossiers v45-v62 supprimés.
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5

### Tests (tous verts en v71)

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 179 assertions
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
- Service worker actif : cache `manoir-noel-v71`

### Historique

- **v62** : nettoyage structure (17 dossiers supprimés, ~90K lignes), nommage
  unifié `app.js`, bug arkanoid ARK_EXPLO colonne 11→9.
- **v68** : retouches (brouillard, portes, piano, Jean, Worms circle∩decor).
- **v69** : piano tourné 90° anti-horaire, gameplay Worms (vies, chutes, visée, jauge).
- **v70** : piano tourné 90° horaire, clavier face à Pauline.
- **v71** (courante) : voiture de la cour + correctifs titre/cache SW.
