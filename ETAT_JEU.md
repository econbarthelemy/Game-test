# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v69 (piano tourné, gameplay Worms amélioré)._

## Version courante : v69

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v69/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v69

Piano tourné de 90° (anti-horaire) et gameplay Worms retravaillé :

1. **Piano de Pauline** : corps horizontal, clavier intégré, table enlevée.
2. **Vies visibles** : panneaux TOI/ADV. avec cœurs + valeur numérique.
3. **Dégâts de chute** : une chute de trop haut fait perdre une vie
   (texte flottant "-1 ❤ CHUTE !").
4. **Visée complète** : de tout en bas à tout en haut (physique refondue,
   aperçu de trajectoire aligné).
5. **Jauge de force** : grande jauge colorée avec pourcentage pendant la charge.
6. **Adversaire** : visée balistique résolue (gravité 400), montée en
   compétence après 4 tirs, petite erreur résiduelle pour rester battable.

### Architecture

- **Deux moteurs synchronisés** :
  - `main.py` (~5220 lignes) : moteur Python/pygame pour PC/local
  - `docs/app.js` (~6560 lignes) : portage PWA web pour iPhone/navigateur
- **Structure** : `docs/` (racine canonique) + `docs/v69/` (dossier versionné).
  Anciens dossiers v45-v62 supprimés.
- **Constantes clés** : TILE=32, carte 30×34, WIDTH=960, HEIGHT=1152,
  MG_BOTTOM=HEIGHT-170 (ou adapté portrait iPhone), vitesse joueur 3.5

### Tests (tous verts en v69)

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
- Service worker actif : cache `manoir-noel-v69`

### Historique

- **v62** : nettoyage structure (17 dossiers supprimés, ~90K lignes), nommage
  unifié `app.js`, bug arkanoid ARK_EXPLO colonne 11→9.
- **v68** : retouches (brouillard, portes, piano, Jean, Worms circle∩decor).
- **v69** (courante) : piano tourné 90°, gameplay Worms (vies, chutes, visée, jauge).
