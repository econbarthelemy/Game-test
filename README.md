# Le Mystère de la Nuit de Noël — 3, rue Coli

Jeu d'enquête 2D en Python / pygame, porté en PWA web (HTML/JS) pour iPhone.

**L'affaire :** les six petits poissons rouges ont disparu de la maison !
Fouillez, interrogez les six habitants, puis déduisez **où** ils sont passés.

## Le vrai plan de la maison

La carte du jeu reproduit le **plan d'architecte du 3 rue Coli**
(`3 COLI - Pro B 20200717.pdf`, pages de cloisonnements RDC / R+1 / R+2) :

- **Rez-de-chaussée** : Séjour, Salle à manger, Lobby & vestiaires (entrée
  côté rue), Dégagement, Placard garage, Cuisine — plus la **cour** à l'est
  (côté rue) et le **petit jardin** à l'ouest avec son étang gelé.
- **1er étage** : Chambres 1 à 4, Lingerie, Salle de bain, Dégagements.
- **2e étage (sous les toits)** : Grenier, Salle de jeux, Chambre 5,
  Salle de bain, Palier — l'aquarium des poissons se trouve au grenier.
- L'**escalier** occupe son alcôve du plan, au centre : on s'y place
  **horizontalement** (depuis le couloir / dégagement / palier) puis on marche
  **vers le nord pour monter**, **vers le sud pour descendre**.

## Lancer la version Python

```bash
pip install pygame
python main.py
```

## Comment jouer

Vous êtes l'enquêteur (manteau rouge, bonnet vert) dans une maison de
**trois étages** décorée pour Noël : cour côté rue, petit jardin de l'autre
côté, guirlandes, sapin, cheminée, neige…

- **ZQSD / WASD / flèches** : se déplacer
- **E** : fouiller les indices et interroger les 6 personnes
- **J** : journal d'enquête
- **A** : déduire — choisir un **lieu** parmi les cachettes possibles
- **Escalier directionnel** : marchez vers le **nord** dans l'escalier pour
  **monter**, vers le **sud** pour **descendre** (traverser à l'horizontale ne
  fait rien) — toutes les pièces des 3 étages restent accessibles
- **ÉCHAP** : quitter, **R** : rejouer

### Une pièce à la fois & panneau latéral

- L'écran principal montre **UNE SEULE PIÈCE à la fois**, agrandie pour
  remplir la vue (style aventures classiques). On franchit une porte →
  **transition fondue** vers la pièce suivante.
- **Panneau latéral droit** : mini-carte de l'étage avec la **pièce actuelle
  surlignée en or**, point blanc pulsant = enquêteur, points de couleur =
  suspects, carrés or = indices restants, + compteurs (indices, témoins)
  et nom de la pièce où l'on se trouve.
- Chaque pièce a son propre cadrage : le salon apparaît en très gros,
  le long couloir en bande horizontale, la cour en panorama.
- Esprit Noël : étoiles des sapins et ampoules des guirlandes qui
  **scintillent**, liseré guirlande tricolore, torches et lampes chaudes.

6 suspects, 6 indices, 3 étages (rez-de-chaussée, 1er étage, grenier).
Recoupez les témoignages avec les indices, puis désignez le lieu où se
cachent les poissons. Une mauvaise déduction termine la partie.

## Version web / iPhone (PWA)

Le jeu est aussi porté en HTML/JS dans `docs/` — jouable dans Safari sur
iPhone, installable sur l'écran d'accueil comme une application et jouable
hors ligne. Lien direct (dépôt public, servi via CDN) :

```
https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html?v=8
```

Sur iPhone :

1. Bouton **Partager** (carré avec flèche)
2. **Sur l'écran d'accueil**
3. **Ajouter** — l'app apparaît avec son icône, en plein écran

En local : `python -m http.server -d docs 8080` puis ouvrir
`http://localhost:8080`. Contrôles tactiles sur iPhone (croix directionnelle
+ boutons Fouiller / Journal / Déduire) ; clavier sur desktop.

> Si une ancienne version reste affichée : ouvrez le lien avec `?v=8`
> (nouveau cache) ou supprimez puis ré-ajoutez l'app sur l'écran d'accueil.

## Vérification de la circulation (BFS)

`test_reachability.py` exécute un parcours en largeur **par étage** et prouve
que l'enquêteur peut circuler sans obstacle :

- toutes les cases praticables non « Toit » sont atteignables depuis le départ
- chaque **pièce nommée** du plan réel (séjour, salle à manger, lobby,
  cuisine, placard garage, chambres 1 à 5, lingerie, salles de bain,
  dégagements, salle de jeux, grenier, cour, jardin…) contient au moins
  une case accessible
- chaque **suspect**, chaque **indice**, chaque **porte** et les deux
  **marches d'escalier** sont atteignables

## Tests

```bash
node --check docs/app.js   # syntaxe du moteur web
node test_web.js           # 65 assertions (logique, escalier directionnel, reachabilité BFS)
node test_rooms_bot.js     # robot de marche : visite réelle de toutes les pièces
python test_smoke.py       # partie complète headless (SDL dummy)
python test_reachability.py
```

## Pourquoi pas un vrai exécutable iOS ?

Un `.ipa` natif exige macOS + Xcode + la signature Apple (compte
développeur). La PWA est l'équivalent installable sans aucun de ces
prérequis.
