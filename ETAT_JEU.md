# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v72 (jauge Worms animée + shows des suspects)._

## Version courante : v72

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v72/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v72

Jauge Worms animée en temps réel + shows périodiques des suspects :

1. **Jauge Worms** : oscillation 0->1->0 pendant la charge (bordure dorée
   pulsée, curseur mobile), flash vert « TIR ! » au relâchement, jauge
   estompée au repos. On voit le début et la fin du lancer.
2. **Louis** : « Allohomora ! » + sort lumineux de sa baguette (orbe, halo,
   rayons, étincelles) toutes les 13-22 s — arpège magique.
3. **Martin** : se jette à terre toutes les 30 s et tire dans tous les sens
   (traînées + flashes tournants) — coups de feu.
4. **Agathe** : danse toutes les 30 s (sauts amplifiés, notes, étoiles) —
   air de danse + notes.
5. **Édouard** : masque blanc à grillage + escrime solo au fleuret toutes les
   17-26 s (fentes rapides, étincelles) — poc du masque, shing, ting.
6. Shows actifs uniquement sur l'étage du suspect, en état « play » ;
   minuteurs décalés pour éviter une rafale à l'arrivée.

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5220 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6560 lignes) : portage PWA web pour iPhone/navigateur
- **Structure** : `docs/` (racine canonique) + `docs/v72/` (dossier versionné).
  Anciens dossiers v45-v62 supprimés.
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5

### Tests (tous verts en v72)

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 186 assertions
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
- Service worker actif : cache `manoir-noel-v72`

### Historique

- **v62** : nettoyage structure (17 dossiers supprimés, ~90K lignes), nommage
  unifié `app.js`, bug arkanoid ARK_EXPLO colonne 11→9.
- **v68** : retouches (brouillard, portes, piano, Jean, Worms circle∩decor).
- **v69** : piano tourné 90° anti-horaire, gameplay Worms (vies, chutes, visée, jauge).
- **v70** : piano tourné 90° horaire, clavier face à Pauline.
- **v71** : voiture de la cour + correctifs titre/cache SW.
- **v72** (courante) : jauge Worms animée + shows des 4 suspects avec bruitages.
