# ÉTAT DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la préparation de la v74 (mini-jeux et seconds niveaux)._

## Version courante : v74

- Lien versionné : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v74/index.html`
- Lien canonical : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html`

### Contenu v74 — PWA web / iPhone

- **Memory (3)** : aperçu de 3 s, chrono, compteur de paires, note en étoiles et
  rejeu immédiat.
- **Grande nage (5)** : 3 super-bulles bleues ; Moustache fuit pendant 6 s et
  peut être capturé pour 300 points ; score final.
- **Plateforme (7)** : checkpoint à drapeau, *coyote time*, cœur bonus tous les
  4 cadeaux et second parcours « Les toits de Moustache ».
- **Seconds niveaux** après victoire du niveau 1 :
  1. **Neige** : « La tempête » — relief différent, vent plus fort, IA plus
     précise et 4 cœurs.
  4. **Invasion** : 40 araignées, reine à 2 points de vie et rythme accéléré.
  6. **Arkanoïd** : 48 briques en nouvelle forme, 12 briques blindées à deux
     impacts, balle plus rapide et raquette plus courte.
  7. **Plateforme** : 10 chats plus rapides, 10 cadeaux, fosses plus larges et
     plateformes réorganisées.
- La victoire du niveau 2 donne l'indice bonus final. Une défaite dans la neige
  relance le même niveau ; les autres jeux conservent leurs règles de vies.

### Architecture et publication

- `docs/app.js` : moteur PWA web de référence, contenant les nouveautés v74.
- `main.py` : moteur Python/local historique, dont l'écran affiche aussi v74.
- `docs/` : racine canonique ; `docs/v74/` : copie versionnée anti-cache.
- `docs/version.json` et `docs/v74/version.json` : `{"v": "v74"}`.
- Service worker : cache `manoir-noel-v74`, ressources en `?v=74`.
- GitHub Pages déploie `docs/` à chaque push sur `main` via
  `.github/workflows/deploy-pages.yml`.

### Tests

```bash
node --check docs/app.js           # syntaxe du moteur web
node test_web.js                   # 227 assertions, dont les niveaux 2
node test_rooms_bot.js             # robot de marche dans la maison
node test_sw.js                    # réseau, hors ligne, isolation (2 scopes)
python test_publish.py             # pages, manifestes, SW : ressources existantes
python test_smoke.py               # partie Python complète headless (SDL dummy)
python test_reachability.py        # BFS : toutes les pièces accessibles
```

Le test web inclut un robot qui termine réellement le second parcours de la
plateforme jusqu'à l'étoile, ainsi que les transitions niveau 1 → niveau 2 →
indice final pour les jeux 1, 4, 6 et 7.

### Historique

- **v72** : jauge Worms animée en temps réel + shows des 4 suspects.
- **v73** : jeu de l'araignée agrandi, toiles qui éclatent et décor renforcé.
- **v74** (courante) : Memory, nage et plateforme améliorés ; seconds niveaux
  pour la neige, l'invasion, l'Arkanoïd et la plateforme.
