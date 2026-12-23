# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v62 (version propre et consolidée)._

## Version courante : v62

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v62/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Ce qui a été nettoyé en v62

1. **Structure** : suppression des 17 dossiers de versions (v45-v61) et ~100 fichiers dupliqués.
   Il ne reste que `docs/` (racine canonique) et `docs/v62/` (dossier versionné).
2. **Nommage cohérent** : `app.js` partout (fini `app2.js`/`app3.js`/`app4.js`).
3. **Versions synchronisées** : `docs/app.js`, `docs/v62/app.js` et `main.py` affichent tous v62.
   Le `sw.js` est un nettoyeur automatique (désinscription + vidage caches).
4. **Bug arkanoid corrigé** : `ARK_EXPLO` référençait la colonne 11 inexistante avec `COLS: 10`.
   Remplacée par la colonne 9. Le jeu compte 60 briques (10×6).
5. **Tests mis à jour** : mocks DOM complets, positions arkanoid adaptées (`MG_BOTTOM - 165`).
6. **index.html allégé** : suppression du script anti-cache agressif.

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5150 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6490 lignes) : portage PWA web pour iPhone/navigateur
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5
- **Contenu** : 3 étages, 6 suspects, 6 indices, 6 cadeaux cachés,
  mini-jeux (plateforme, arkanoid, space invaders, pacman, memory, bataille de neige, cuisine)

### Tests

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 136 assertions
node test_rooms_bot.js             # 8 vérifications (robot de marche)
python test_smoke.py               # partie complète headless (SDL dummy)
python test_reachability.py        # BFS : toutes les pièces accessibles
```

Tous les tests passent en v62.

### Déploiement

- GitHub Pages déploie le dossier `docs/` à chaque push sur `main`
- `.github/workflows/deploy-pages.yml`
- La vérification de version se fait via `docs/version.json` (fetch dans app.js)
- Pas de service worker actif (sw.js = nettoyeur automatique)
