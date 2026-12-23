# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v63 (corrections d'audit portées sur base nettoyée)._

## Version courante : v63

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v63/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v63

Reprise des corrections de la PR #2 (session d'audit interrompue par une limite
plateforme), portées sur la structure nettoyée de la v62 :

1. **Reset complet** : zoom, carte, caméra, effets, tous les mini-jeux.
2. **Priorité d'interaction** : spots de fouille + table du grenier avant les
   mini-jeux de zone.
3. **Bataille de neige** : tours alternés, tir chargé, IA adverse.
4. **Cuisine** : `cuisineMiss` factorisée, gardes d'état.
5. **Intros mini-jeux** (Memory, neige, cuisine) web + Python.
6. **Tactile** : joystick kx/ky, anti double-tap JOUER, bouton Son initialisé.
7. **Python** : états mini-jeux initialisés, ÉCHAP ne quitte pas pendant un
   mini-jeu.
8. **Service worker réel** : `manoir-noel-v63`, network-first navigation,
   cache-first assets, hors ligne, isolation des caches.

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5220 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6560 lignes) : portage PWA web pour iPhone/navigateur
- **Structure** : `docs/` (racine canonique) + `docs/v63/` (dossier versionné).
  Anciens dossiers v45-v62 supprimés.
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5

### Tests (tous verts en v63)

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 162 assertions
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
- Service worker actif : cache `manoir-noel-v63`

### Historique

- **v62** : nettoyage structure (17 dossiers supprimés, ~90K lignes), nommage
  unifié `app.js`, bug arkanoid ARK_EXPLO colonne 11→9.
- **v63** (courante) : corrections de bugs de l'audit (PR #2) portées sur v62.
