# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v73 (jeu de l'araignée agrandi)._

## Version courante : v73

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v73/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v73

Jeu de l'araignée (INV) agrandi et amélioré :

1. **Araignées ~40 % plus grosses**, reine avec **couronne dorée**, anneaux de
   bonus agrandis ; cellules de toile élargies (64×40).
2. **Bonhomme de neige, boules de neige, gouttes de soie, bunkers, cadeaux,
   HUD (cœurs + textes) tous agrandis** ; araignée de l'intro agrandie.
3. **La toile éclate** à chaque araignée touchée (fils brisés + particules).
4. **Grande toile de fond** derrière la grille (fils + spirales).
5. Collisions ajustées ; texte des bonus déplacé à gauche du bouton QUITTER.

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5220 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6560 lignes) : portage PWA web pour iPhone/navigateur
- **Structure** : `docs/` (racine canonique) + `docs/v73/` (dossier versionné).
  Anciens dossiers v45-v62 supprimés.
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5

### Tests (tous verts en v73)

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 189 assertions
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
- Service worker actif : cache `manoir-noel-v73`

### Historique

- **v62** : nettoyage structure (17 dossiers supprimés, ~90K lignes), nommage
  unifié `app.js`, bug arkanoid ARK_EXPLO colonne 11→9.
- **v68** : retouches (brouillard, portes, piano, Jean, Worms circle∩decor).
- **v69** : piano tourné 90° anti-horaire, gameplay Worms (vies, chutes, visée, jauge).
- **v70** : piano tourné 90° horaire, clavier face à Pauline.
- **v71** : voiture de la cour + correctifs titre/cache SW.
- **v72** : jauge Worms animée + shows des 4 suspects avec bruitages.
- **v73** (courante) : jeu de l'araignée agrandi (tailles, éclats de toile, décor).
