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
- **E** : fouiller les indices et interroger les 6 habitants
- **J** : journal d'enquête
- **Fin de partie** : les indices mènent au **grenier** — fouillez **SOUS la
  grande table** (l'aquarium y est caché !) : partie gagnée dès la découverte,
  sans écran de déduction
- **Escalier directionnel** : marchez vers le **nord** dans l'escalier pour
  **monter**, vers le **sud** pour **descendre** (traverser à l'horizontale ne
  fait rien) — toutes les pièces des 3 étages restent accessibles
- **ÉCHAP** : quitter, **R** : rejouer

### Sons & musiques (100 % synthétisés, aucun fichier à charger)

- **Carillon de Noël** à l'ouverture du jeu (écran-titre → intro).
- **Une musique par étage pendant l'enquête** : Rez-de-chaussée (132 bpm),
  1er étage (138 bpm), 2e étage (144 bpm, plus mystérieuse) — mélodies
  entraînantes **avec ligne de basse**, et une **transition en fondu** quand on
  change d'étage.
- **Une musique par mini-jeu** : plateforme (Moustache), casse-briques
  (souris), space invaders (araignée).
- **« Les petits poissons dans l'eau »** jouée à la victoire finale.
- **Bruits de pas** quand on marche, **bulles** quand un habitant parle,
  **fouille** en appuyant sur E, **coup de balai**, **fanfares**, **lasers**,
  **explosions**, **écrasements de petits chats**… bref, ça vit !
- Sur iPhone, le son démarre au premier toucher (contrainte iOS), tout est
  généré en WebAudio côté web et en synthèse pygame côté Python.
- **Bouton « Son 🔊 »** à l'écran (et préférence mémorisée) pour couper ou
  réactiver le son à tout moment.
- **Toujours rien sur iPhone ?** Le curseur **mode silencieux** (côté du
  téléphone, curseur orange visible) coupe le WebAudio : remettez la sonnerie
  et montez le volume avec les boutons du téléphone.

### Petits cadeaux cachés 🎁

- **6 petits cadeaux** sont dissimulés dans la maison et les extérieurs
  (jardin, cour, cuisine, dégagement, chambre, grenier).
- Fouillez (**E**) aux bons endroits : quand un cadeau est déniché, un message
  l'annonce et il **apparaît sous le grand sapin du séjour**.
- Le compteur **« Cadeaux x/6 »** s'affiche dans le bandeau supérieur.
- Les cadeaux ne font pas avancer l'enquête : c'est une chasse annexe, rien
  qu'pour le plaisir de Noël. Un **reset** les remet en jeu.

### Qualité visuelle (v29)

- **Rendu haute résolution** : le jeu se dessine en **Hi-DPI (Retina 2x)** sur
  iPhone — tuiles, personnages et éclairage sont nets, plus jamais flous.
- **Tuiles repensées** : parquet à planches aux teintes variées avec veines,
  nœuds et reflets ; papier peint à motif damask avec cimaise dorée et
  plinthes ; carrelage brillant biseauté ; pierre granitée ; neige à cristaux
  de givre ; portes à panneaux moulurés et poignée laiton.
- **Occlusion ambiante** : ombres douces au pied des murs pour donner de la
  profondeur aux pièces.
- **Éclairage enrichi** : obscurité à deux tons, halos colorés (feu
  incandescent, guirlande dorée, clair de lune froid), cœur lumineux des
  lampes, halo chaud de la torche du joueur.
- **Post-FX** : vignette et fin grain de « peinture » pré-rendus (gratuits à
  l'image), très léger voile chaud de bougie.
- **Personnages améliorés** : contours, modelé du visage, joues, reflets dans
  les yeux, bonnet à pompon, ombre portée douce.

### Design plus réaliste & étage des chambres (v30)

- **Boiseries (wainscoting)** : le bas de tous les murs est désormais habillé de
  lambris sombres avec moulure haute, panneau creusé et plinthe — le damask ne
  subsiste que sur la partie haute du mur, comme dans une vraie demeure.
- **Lits remodelés** : pieds de bois, cadre, tête de lit, matelas en dégradé,
  couverture avec revers et pli, oreiller blanc ombré.
- **Canapé remodelé** : caisse, modelé du tissu, deux coussins séparés,
  accoudoirs et plaid — plus proche d'un vrai mobilier.
- **1er étage refait : 4 chambres lisibles** (Chambre 1, 2, 3, 4) autour d'un
  **grand palier central** avec grand tapis, tableaux et console. Chaque chambre
  a son lit, son bureau ou table de nuit, son tapis et ses objets ; les 4 portes
  ouvrent toutes sur le palier.

### Commandes, découverte progressive & étage refait (v31)

- **Commandes tactiles compactes** (surimpressions, l'écran de jeu prend toute
  la place) : en bas à gauche la croix directionnelle avec, au-dessus des
  flèches gauche et droite, **Fouiller (?)** et **Balai (🧹)** ; en haut à
  droite une colonne **Journal (📖)**, **Son (🔊)** puis **Zoom + / −**.
  Le bouton Son affiche 🔇 quand le son est coupé.
- **Découverte au fur et à mesure** : seules les zones déjà visitées sont
  visibles (brouillard de guerre, sur l'écran comme sur la mini-carte) — la
  maison se révèle en explorant.
- **1er étage réellement praticable** : les 4 portes (2 tuiles de large)
  s'affichent désormais comme de vraies ouvertures béantes (chambranle bois,
  seuil, battant ouvert) — elles étaient dessinées comme des murs, d'où
  l'impression de chambres inaccessibles. Éclairage plus généreux : une lampe
  par pièce, tapis/tableaux/console du palier dégagés des passages.

### Faux 3D spectaculaire & zoom corrigé (v36)

- **Les murs ont une vraie hauteur** : le dessus du mur (dalle de pierre
  claire) déborde de **16 px** au-dessus de la tuile, avec **arête très
  lumineuse au sommet**, lattes de pierre et séparation marquée avec la face
  — le contraste face sombre / dessus clair rend le volume évident.
- **Ombre portée** : chaque mur dressé projette une ombre sur le toit ou la
  haie situés derrière lui ; les ombres de contact au sol sont plus profondes.
- **Zoom corrigé** : les niveaux sont **relatifs à la vue adaptée** — le
  premier « + » **zoome toujours** (en portrait, on part de ×2,1 et le
  premier « + » donne ×2,9 ; en paysage, de ×1 vers ×1,4). Jusqu'à
  ×4,8 en paysage, ×10 en portrait (très proche du personnage).

### Faux 3D renforcé : les murs se dressent (v35)

- **Extrusion 3/4 visible** : la face sud des murs **déborde maintenant de
  10 px au-dessus de sa tuile** (elle passe devant le toit ou la haie situés
  derrière) et porte sa **dalle sombre au sommet** avec arête éclairée — le
  mur a une vraie hauteur au lieu d'une simple bande.
- **Dalle de toit avec arêtes** : les murs vus de plongée ont une arête
  claire côté sol et une ombre de l'autre — l'épaisseur se lit d'un coup d'œil.
- **Haies en volume** : la clôture du jardin/cour a une face avant sombre et
  une arête claire sous la neige (buisson en 3/4, pas un tapis plat).

### Faux 3D, zooms rapprochés & extérieur sécurisé (v34)

- **Rendu en faux 3D (vue 3/4)** : les murs montrent désormais leur **face sud**
  (boiseries, wainscoting) coiffée d'une **dalle sombre** — et leur **dessus**
  (dalle de toit) quand on les voit de plongée. La maison se lit comme un
  volume : pièces en creux, épaisseur des murs, toiture sombre tout autour.
- **Superpositions corrigées** : les personnages (suspects + enquêteur) sont
  dessinés triés par profondeur (celui qui est plus bas passe devant) ; les
  étiquettes de noms n'apparaissent plus sur les zones cachées par le
  brouillard de guerre.
- **2 niveaux de zoom supplémentaires** : 8 niveaux au total
  (vue adaptée, x1, x1.4, x1.9, x2.4, x3, x3.8, x4.8) — on peut désormais
  être très près du personnage. La caméra est recalée sur l'enquêteur à
  chaque changement de zoom.
- **Impossible de sortir de l'écran à l'extérieur** : le jardin et la cour
  sont ceinturés d'une haie solide ; le personnage bute dessus au lieu de
  quitter la carte. La caméra reste bornée à la carte à tous les zooms.

### Ajustements de confort (v32)

- **Boutons du côté droit déplacés en bas à droite** (Journal, Son, Zoom +/−) :
  toutes les commandes sont désormais dans les deux coins inférieurs, le pouce
  garde tout à portée.
- **Écran de jeu agrandi en vertical** : sur un téléphone en portrait, la vue
  devient plus haute (960×1344) et remplit l'écran — la caméra suit alors
  l'enquêteur horizontalement. Sur écran paysage/desktop, la vue classique
  « tout l'étage » est conservée.
- **Zooms étendus** : 6 niveaux (vue adaptée, x1, x1.4, x1.9, x2.4, x3).
- **Palier de l'étage** : le grand tapis ne recouvre plus l'escalier — deux
  tapis de part et d'autre de la cage d'escalier.

### Vue d'ensemble & panneau latéral

- **Tout l'étage tient à l'écran** (dézoom complet) : la maison, la cour et le
  jardin visibles en même temps — les murs, les portes à franchir et les
  suspects : impossible de se perdre.
- **Panneau latéral droit** : mini-carte de l'étage avec la **pièce actuelle
  surlignée en or**, point blanc pulsant = enquêteur, points de couleur =
  suspects, carrés or = indices restants, + compteurs (indices, témoins)
  et nom de la pièce où l'on se trouve.
- Esprit Noël : étoiles des sapins et ampoules des guirlandes qui
  **scintillent**, liseré guirlande tricolore, torches et lampes chaudes.

**Écran de jeu plein cadre** : toute la fenêtre montre la scène. La
mini-carte est **masquée par défaut** — touche **M** (ou bouton sur la
barre) pour l'afficher ; les compteurs indices/témoins restent dans le
bandeau haut.

**Déplacement tactile** : croix directionnelle sous l'écran — ou
**glissez le doigt sur l'image** vers le haut/bas/gauche/droite
(diagonales possibles) ; un cercle montre la direction.
Clavier : ZQSD/flèches.

**Zoom +/−** : boutons ＋/－ à gauche des actions (ou touches +/− du
clavier) — 4 niveaux : *tout l'étage* par défaut, puis x1, x1.4, x1.9 où
la caméra suit doucement l'enquêteur pour lire les détails (plinthes,
papier peint rayé, veines du parquet, briques de la cheminée avec le feu
réaligné, appuis de fenêtre).

**Animaux farceurs à chasser au balai** : une araignée au grenier, une
souris dans la cuisine et Moustache le chat dans le séjour rôdent près de
chez eux. Approchez-vous : l'indicateur balai apparaît, appuyez sur
**Balai (B)** — c'est le **seul** qui fonctionne près d'eux (E ne fouille pas
ici). Au 3e coup, ils
déguerpissent avec un mot pour la route (points violets sur la mini-carte
tant qu'ils sont là).

**Écran-titre + introduction BD** : le jeu s'ouvre sur un écran-titre
(guirlandes de Noël, titre, bouton **JOUER**) puis une **introduction très
rapide façon bande dessinée** en 3 cases : « 3, rue Coli — Nuit de
Noël… » → « Terrible nouvelle : les six petits poissons ont disparu ! »
→ « Menez l'enquête ! ». Un toucher (ou E/Espace) fait défiler.

**Niveau bonus secret « Moustache »** : donnez un **premier coup de balai
au chat** et l'écran est emporté dans une **boule de neige magique**
(transition surprise, esprit Noël) → place à un niveau de plateforme façon
rétro-cours de récré, en **gros plan sur l'action** (peu de ciel, caméra
qui suit en hauteur) : courez avec les flèches, sautez avec **Haut / E**,
**écrasez les petits chats** en leur sautant dessus (comme des Goombas !),
attrapez les **8 cadeaux**, franchissez les **fosses étroites** (2 tuiles,
saut généreux ; les sauts en diagonale qui frôlent le rebord sont
pardonnés) avec vos **3 cœurs**… et touchez
**l'étoile** tout au bout : Moustache, dehors, lâche un **indice bonus**
affiché en grand et noté au journal (sans fausser le compteur d'indices).
Disponible dans les deux moteurs (web et pygame).

**Niveau bonus secret « souris » (casse-briques)** : donnez un **premier
coup de balai à la souris** et elle s'enfuit dans une **boule de Noël
rouge et or** (transition surprise, esprit Noël) → place à un niveau type
**Arkanoid** : déplacez la **raquette-traîneau** (flèches / joystick),
renvoyez la **boule de Noël** pour casser les **72 briques-colis**. Des
**cadeaux dorés** lâchent des bonus à attraper : **rouge = canon (E)**,
**or = canon double**, **vert = raquette double (25 s)** — et les
**briques étoilées explosent** en chaîne et libèrent des **multiballes** !
3 cœurs (balle perdue = un cœur de moins) ; toutes les briques cassées →
la souris, dehors, lâche un **indice bonus** affiché en grand et noté au
journal. Disponible dans les deux moteurs (web et pygame).

**Niveau bonus secret « araignée » (space invaders)** : donnez un **premier
coup de balai à l'araignée** du grenier et elle n'a pas du tout aimé :
une **toile se tisse sur tout l'écran** (transition surprise) → place à un
niveau type **Space Invaders** : un **bonhomme de neige lanceur** défend le
grenier contre une **toile de 32 araignées** (reine dorée, araignées,
bébés) qui descend par vagues. Déplacez-vous (flèches / joystick) et tirez
des **boules de neige** (E / Espace / B ou bouton Balai). Des **cadeaux
qui tombent** offrent des bonus : **rouge = tir double**, **or = tir
triple**, **bleu = bouclier** (absorbe une goutte de soie). Les
gouttes de soie sont freinées par **3 bunkers de neige** ; si une goutte
touche le bonhomme de neige ou si la toile touche le sol, c'est **un cœur
en moins** (0 cœur → l'araignée rit et la toile recommence). Toile
entièrement déchirée → l'araignée, dehors, lâche un **indice bonus**
affiché en grand et noté au journal. Disponible dans les deux moteurs
(web et pygame).

6 habitants, 6 indices, 3 étages (rez-de-chaussée, 1er étage, grenier).
Recoupez les témoignages avec les indices : l'un parle du **grenier**, un
autre dit de **fouiller sous la table**. Le jeu se termine quand vous fouillez
**sous la grande table du grenier** : l'**aquarium** avec les six poissons s'y
trouve ! **Pauline** (40 ans, brune, en cuisine), **Jean** (40 ans, peu de
cheveux, au séjour), **Martin** (militaire de 18 ans, à la salle à manger),
**Agathe** (15 ans, chante tout le temps, chambre 2), **Édouard** (13 ans, en
tenue d'escrime, salle de jeux) et **Louis** (9 ans, déguisé en Harry Potter,
chambre 5) — chacun a son apparence dessinée (lunettes et écharpe pour Louis,
casquette pour Martin, veste blanche d'escrime pour Édouard…).

## Version web / iPhone (PWA)

Le jeu est aussi porté en HTML/JS dans `docs/` — jouable dans Safari sur
iPhone, installable sur l'écran d'accueil comme une application et jouable
hors ligne. Lien direct (dépôt public, servi via CDN) :

```
https://raw.githack.com/econbarthelemy/Game-test/main/docs/v76/index.html
```

Lien canonical :

```
https://raw.githack.com/econbarthelemy/Game-test/main/docs/index.html
```

### Jeu annexe : Codename des Servants de Saint-Louis de Vincennes

Page autonome (aucune dépendance) avec 3 manches de 25 cartes 5×5 —
objets liturgiques, Noël, lieux de l'église — cliquables en cycle
blanc → bleu → rouge → vert (neutre). Fond : photo incrustée de
l'église Saint-Louis de Vincennes, quatre servants d'autel et
guirlandes de Noël.

Crédit photo : « Église Saint-Louis de Vincennes - rue Fays.jpg »
de Jean Rebiffé (Jeanot), Wikimedia Commons, licence CC BY-SA 3.0
(`docs/eglise-saint-louis.jpg`).

```
https://raw.githack.com/econbarthelemy/Game-test/main/docs/codenames.html
```

Sur iPhone :

1. Bouton **Partager** (carré avec flèche)
2. **Sur l'écran d'accueil**
3. **Ajouter** — l'app apparaît avec son icône, en plein écran

En local : `python -m http.server -d docs 8080` puis ouvrir
`http://localhost:8080`. Contrôles tactiles sur iPhone (croix directionnelle
ou glissez sur l'image + boutons Balai / Fouiller / Journal) ;
clavier sur desktop.

> Si une ancienne version reste affichée : ouvrez le **lien du dossier
> versionné** (`/docs/v76/index.html`) — ce chemin n'est jamais dans le cache
> du CDN ni dans le vieux service worker, il arrive donc toujours frais.
> Pensez aussi à supprimer puis ré-ajouter l'app sur l'écran d'accueil depuis
> ce nouveau lien (l'ancienne icône pointe vers l'ancien chemin, bloqué).

## v76 : skis du jardin, vie synchronisée et confort iPhone

- **Nouveau Memory intégré** : les grandes cartes et les six sujets agrandis et
  contrastés de la v75 sont inclus dans cette version.
- **Bataille de boules de neige** : les cœurs restants et la jauge de vie
  changent ensemble et partagent la même couleur — vert, jaune puis rouge.
- **Confort iPhone** : un appui long pour charger un tir n'affiche plus le cadre
  bleu de sélection, le menu contextuel ou le glisser-déposer du navigateur.
- **Skis dans le jardin** : une paire de skis avec bâtons peut être chaussée et
  retirée avec **E / ?**, comme la voiture dans la cour. Déplacement rapide et
  fluide avec glisse, traces, bruitages et cri de départ **« Waou !! »**.
- Les skis restent **uniquement dans le jardin**, jamais sur la terrasse ; leurs
  extrémités et les bâtons sont compris dans les collisions pour ne pas traverser
  les murs. Rendu et toucher vérifiés sur ordinateur et téléphone 390 × 844.

## v75 : Memory beaucoup plus lisible sur téléphone

- Les cartes passent de **110 × 130 à 240 × 170 pixels** et la grille utilise
  désormais **3 colonnes × 4 rangées** au lieu de 4 × 3.
- Les six sujets sont dessinés **3 fois plus grands**, avec leurs détails :
  poisson avec œil, sapin avec étoile, bougie avec contour, bonhomme de neige
  avec visage et boutons.
- Un fond bleuté derrière chaque dessin et des contours améliorent le contraste,
  notamment pour la bougie et le bonhomme de neige blancs.
- Les « ? » au dos des cartes sont également agrandis. Le rendu a été vérifié
  dans Chromium sur ordinateur et sur un écran de téléphone de 390 × 844 pixels.

## v74 : Memory, nage et plateforme améliorés + quatre seconds niveaux

Les nouveautés de cette version concernent la **PWA web / iPhone**.

### Améliorations des mini-jeux 3, 5 et 7

- **3 — Memory de Noël** : aperçu de toutes les cartes pendant **3 secondes**,
  chronomètre, compteur de paires, évaluation de **1 à 3 étoiles** selon le
  nombre de coups et rejeu immédiat par toucher ou **R**.
- **5 — La grande nage** : **3 super-bulles bleues** dans le labyrinthe. Pendant
  **6 secondes**, Moustache devient bleu et fuit le joueur ; le capturer rapporte
  **300 points** et l'assomme temporairement sans faire perdre de cœur. Les
  poissons et les super-bulles alimentent aussi un score final.
- **7 — La plateforme de Moustache** : **drapeau-checkpoint**, petite tolérance
  de saut en quittant le sol (*coyote time*) et **un cœur offert tous les 4
  cadeaux** si la jauge n'est pas pleine.

### Seconds niveaux débloqués après la victoire du niveau 1

- **1 — Bataille de boules de neige : « La tempête »** : relief différent avec
  une colline centrale, vent **45 % plus fort** et changeant plus vite,
  adversaire plus précis qui réfléchit plus vite, et **4 cœurs** au lieu de 5.
  Une défaite relance le même niveau ; le bouton Quitter reste disponible.
- **4 — L'invasion d'araignées : « Le retour de la reine »** : **40 araignées**,
  reine blindée qui encaisse **2 tirs**, descente **25 % plus rapide**, chutes
  plus marquées et gouttes de soie plus fréquentes et plus rapides.
- **6 — Arkanoïd de Noël : « Les cadeaux blindés »** : nouvelle forme de
  **48 briques**, dont **12 briques bleues à deux impacts**, balle plus rapide
  et raquette de base raccourcie de 120 à 100 pixels. Les cadeaux et les
  multiballes restent présents pour garder le niveau ludique.
- **7 — La plateforme : « Les toits de Moustache »** : parcours plus long,
  fosses de 3 tuiles au lieu de 2, **10 chats plus rapides**, **10 cadeaux**,
  plateformes réorganisées et nouveau checkpoint. Un robot de test parcourt
  réellement tout le niveau jusqu'à l'étoile dans la suite de tests.

Sur les jeux 1, 4, 6 et 7, **E / Espace / Entrée ou un toucher** lance le niveau
2 après la victoire du niveau 1. La victoire du niveau 2 donne l'indice bonus
final et ramène à l'enquête. **Échap** ou le bouton **Quitter** permet de sortir.

## v73 : jeu de l'araignée agrandi et amélioré

- **Tout est plus grand et plus lisible** (surtout sur téléphone) :
  - **Araignées ~40 % plus grosses** (corps, tête, pattes, yeux) ; la **reine
    porte une couronne dorée** ; anneaux de bonus agrandis.
  - **Bonhomme de neige lanceur plus grand**, **boules de neige plus grosses**
    (avec contour), **gouttes de soie plus grosses**, **bunkers de neige plus
    grands**, **cadeaux bonus plus grands**, **cœurs et textes du HUD agrandis**.
  - Cellules de la toile élargies (64×40) pour que les araignées respirent.
- **Améliorations de feeling** :
  - **La toile ÉCLATE** quand on touche une araignée (fils qui se brisent +
    particules blanches) — « Eclatez les toiles ! » se voit maintenant.
  - **Grande toile de fond** derrière les araignées (fils rayonnants +
    spirales) pour un vrai décor de toile.
  - Araignée de l'intro agrandie ; texte des bonus déplacé pour ne plus
    passer sous le bouton QUITTER.
- Collisions ajustées aux nouvelles tailles (zones de touche élargies).

## v72 : jauge Worms animée + shows des suspects

- **Worms — jauge de force en temps réel** : la jauge **oscille** (0 → 1 → 0)
  tant qu'on maintient, avec bordure dorée pulsée et curseur mobile — on voit
  le lancer **commencer**. Au relâchement, flash vert **« TIR ! »** avec la
  force verrouillée — on voit le lancer **finir**. Au repos, la jauge est
  estompée avec l'indication « maintenir pour charger ».
- **Shows périodiques des suspects** (étage 1, chacun avec SON bruitage) :
  - **Louis** dit **« Allohomora ! »** et lance un **sort lumineux** de sa
    baguette (orbe, halo, rayons, étincelles) — arpège magique montant.
  - **Martin** se **jette par terre toutes les 30 s** et **tire dans tous les
    sens** (traînées + flashes qui tournent) — coups de feu « pan ».
  - **Agathe** se met à **danser toutes les 30 s** (sauts, notes, étoiles) —
    petit air de danse + notes.
  - **Édouard** enfile un **masque d'escrime blanc à grillage** et fait de
    l'**escrime tout seul** au fleuret (fentes, étincelles de touche) —
    « poc » du masque, « shing » de lame, « ting » des touches.
- Rendu visuel inspecté (moteur de dessin réel) pour les 4 shows et la jauge.

## v71 : voiture de la cour + correctif « titre qui tombe deux fois »

- **Voiture dans la cour** (nouvelle façon de se déplacer, pas un mini-jeu) :
  une petite voiture rouge est garée dans la cour. Près d'elle, une bulle « ? »
  apparaît : **E / bouton ? pour monter**, les flèches pour **conduire vite**
  (2× plus rapide qu'à pied, avec inertie), **E à nouveau pour descendre**.
  - Conduite **limitée à la cour** : impossible de rentrer dans la maison.
  - **Pouet pouet** en montant, **moteur** dont le régime suit la vitesse,
    **pneus qui crissent** quand on braque fort, **phares allumés** (faisceaux
    visibles) et conducteur visible quand on est dedans.
- **Correctif « le titre tombe deux fois »** : le service worker utilisait
  `cache.match(..., { ignoreSearch: true })` qui ignorait le `?v=NN` des URL —
  l'ancien `app.js` était servi après chaque mise à jour, puis le contrôle de
  version rechargeait la page (2e chute du titre). Désormais correspondance
  **exacte** de l'URL en cache + le titre **ne retombe pas** après un
  rechargement dans la même session (sessionStorage).
- Tests : régression SW sur les URL ?v= (test_sw.js) + 13 assertions voiture
  (test_web.js) + vérification dédiée du correctif titre.

## v70 : piano face à Pauline

- **Piano de Pauline** : rotation de 90° dans le sens **horaire** (par rapport
  à la v69) — corps vertical, clavier intégré sur la face **gauche** du corps,
  bien **face à Pauline**. Elle joue dessus naturellement (sa main glisse le
  long des touches), plus sur le côté. Pauline elle-même n'a pas été modifiée.
- Rendu vérifié visuellement (capture du vrai moteur de dessin) : clavier,
  touches noires côté corps, notes qui montent, piano dégagé du mur.

## v69 : piano tourné et gameplay Worms amélioré

- **Piano de Pauline** : tourné de 90° dans le sens anti-horaire (corps
  horizontal), clavier intégré dans le corps — la petite table à côté est
  enlevée.
- **Worms — vies bien visibles** : panneaux TOI/ADV. avec cœurs pleins/vides
  et valeur numérique (ex. 3/5).
- **Worms — dégâts de chute** : tomber de trop haut (sol détruit sous soi)
  fait perdre une vie, avec texte flottant "-1 ❤ CHUTE !".
- **Worms — visée complète** : de tout en bas (quasi vertical vers le sol) à
  tout en haut (zenith et au-delà).
- **Worms — jauge de force** : grande jauge verte/jaune/rouge avec pourcentage,
  qui se remplit quand on maintient pour charger.
- **Worms — adversaire** : visée balistique (il vise vraiment juste en
  montant en compétence, avec une petite erreur résiduelle).

## v68 : retouches (brouillard, portes, piano, Jean, Worms)

- **Brouillard de guerre** : rayon reduit (380 -> 270) pour un halo plus resserre.
- **Portes interieures** : design harmonise avec les murs fins clairs (bois
  chaud, montants fins, sans halo lumineux).
- **Piano de Pauline** : partition retiree, piano droit simple et correct.
- **Jean** : main animee retiree (rendu plus propre).
- **Worms** : destruction = intersection cercle (centre = impact) ∩ decor,
  ce qui creuse un vrai trou en arc de cercle.

## v67 : nouveau titre et bouton JOUER temporise

- **Titre réécrit** : « 3, rue Coli, le mystère de la nuit de Noël » (sur 3
  lignes, toujours en chute mot par mot avec impact).
- **Bouton JOUER retardé** : il n'apparait qu'après 4 secondes, pour laisser
  l'animation du titre se dérouler (web + Python).

## v66 : retouches visuelles et Worms (demande utilisateur)

- **1. Vignettes d'intro enrichies** : texte plus grand, maison detaillee
  (briques, toit neige, fenetres lumineuses, cheminee qui fume, sapin),
  aquarium avec reflets et bulles, loupe sur des traces de pas.
- **2. Piano de Pauline** : piano DROIT vertical a sa droite (plus sur le mur),
  partition, clavier face a ses doigts (touches dans le bon sens), notes.
- **3. Jean lisible** : table basse + echiquier clair devant lui, main animee,
  chaise parasite supprimee.
- **4. Worms** : vrais trous dans le relief (plus d'ellipses noires),
  destruction progressive, gravite de l'apercu alignee sur le reel, tirs
  modulables (plus doux), personnages ecartes et dezoomes.

## v65 : improvements visuelles et gameplay (demande utilisateur)

- **1. Titre qui tombe du ciel** : chaque mot du titre tombe avec gravite,
  rebond, onde de choc et poussière d'impact (web + Python).
- **2. Intro spectaculaire** : vignettes qui arrivent en trombe (alternance
  gauche/droite, lignes de vitesse, tremblement), texte plus gros, et
  cutscene ou l'enqueteur marche tout seul de la rue jusqu'a la cour.
- **3. Brouillard de guerre en rond fondu** : degrade radial doux centre sur
  le perso (halo lanterne), plus de tuiles.
- **4. Doublons corriges** : une seule Pauline (piano a sa droite, bras anime,
  notes), un seul piano ; echiquier de Jean reduit.
- **5. Arkanoid plus dynamique** : briques et balle plus grandes, balle plus rapide.
- **6. Cuisine refaite** : vrai four en email creme (porte vitree, feu, boutons
  dores), sablés dores sur tapis, partie plus longue et progression plus douce.
- **7. Neige** : trous visibles dans le decor, persos qui tombent dedans,
  ligne de visee plus visible, IA adverse qui s'ameliore apres 4 tirs.

## v64 : numéro de version bien visible

- **Version en gros en haut de l'écran-titre** (56 px doré lumineux, web et
  Python) et sur l'écran d'intro — pour vérifier d'un coup d'œil que la
  dernière version est bien chargée.
- Sinon identique à v63 (toutes les corrections de bugs conservées).

## v63 : corrections de bugs (audit) portées sur la base nettoyée

Reprise des corrections de la PR #2 (session d'audit interrompue), portées
sur la structure nettoyée de la v62 :

- **Reset complet** : zoom, mini-carte, caméra, effets et tous les mini-jeux
  (pacman, memory, neige, cuisine) sont réinitialisés par R.
- **Priorité d'interaction corrigée** : les spots de fouille et la table du
  grenier sont vérifiés AVANT les mini-jeux de zone — on peut fouiller la
  cuisine sans déclencher le mini-jeu cuisine.
- **Bataille de neige repensée** : tours alternés joueur/adversaire, tir
  chargé (maintenir puis relâcher), IA adverse qui vise et tire.
- **Cuisine fiabilisée** : fonction `cuisineMiss` factorisée, gardes d'état.
- **Intros des mini-jeux** : écrans-titres pour Memory, neige et cuisine
  (web et Python).
- **Tactile amélioré** : joystick à seuils X/Y séparés, anti double-tap sur
  JOUER, bouton Son avec le bon état dès le démarrage.
- **Python** : états des mini-jeux initialisés (plus de plantages), ÉCHAP ne
  quitte plus l'application pendant un mini-jeu.
- **Service worker réel** : cache `manoir-noel-v63`, navigation network-first,
  assets cache-first, isolation des anciennes versions, mode hors ligne.
- **Tests** : 162 assertions web + tests SW (réseau/hors ligne/isolation) +
  test de publication (pages, manifestes, SW) + robot + smoke + reachability.

## v62 : version propre et consolidée

- **Structure nettoyée** : suppression des 17 dossiers de versions (v45-v61)
  et ~100 fichiers dupliqués. Il ne reste que `docs/` (racine canonique) et
  `docs/v62/` (dossier versionné).
- **Nommage cohérent** : `app.js` partout (fini `app2.js`/`app3.js`/`app4.js`).
- **Versions synchronisées** : `docs/app.js`, `docs/v62/app.js` et `main.py`
  affichent tous v62. Le `sw.js` ne référence plus de fausse version.
- **Bug arkanoid corrigé** : `ARK_EXPLO` référençait la colonne 11 qui
  n'existe plus avec `COLS: 10` (v61) — remplacée par la colonne 9.
  Le jeu compte maintenant 60 briques (10×6) au lieu de 72.
- **Tests mis à jour** : mocks DOM complets (style, classList, storage),
  positions arkanoid adaptées à la nouvelle raquette (`MG_BOTTOM - 165`).
  136 assertions web + 8 robot + smoke + reachability, tous verts.
- **index.html allégé** : suppression du script anti-cache agressif qui
  effaçait localStorage/sessionStorage/caches à chaque chargement.

## v55 : 1er etage clarifie — grand palier, pieces d'eau, portes visibles, chambres riches

- La bibliotheque sans usage du centre-sud laisse place a **deux petites pieces
  d'eau** : une **buanderie** (machine a laver, bac a laver) cote chambre de
  Martin, une **salle de bain** (baignoire, lavabo, miroir, serviette) cote
  chambre d'Agathe.
- Le **palier est agrandi** : direct depuis l'escalier, il s'ouvre en L sur
  toutes les pieces (4 chambres + buanderie + salle de bain).
- **Portes tres visibles** : encadrements avec poteaux sombres, seuil lumineux
  dore et halo chaud autour des 6 portes de l'etage (et sur tous les etages).
- **Chambres richement meublees**, trait force (contours epais sombres) :
  - Louis (Harry Potter) : etagere de fioles, chaudron fument, chapeau de
    sorcier en plus du lit, bureau, tapis et tableau ;
  - Edouard (escrime) : ratelyer de 3 fleurets et cible d'entrainement ;
  - Martin (militaire) : cantine, drapeau tricolore et casque ;
  - Agathe (danse/chant) : coiffeuse a miroir et portant de 3 robes, en plus
    du tapis rose et de son animation de danse.
- Web et pygame.

## v54 : le 1er etage recompose — 4 chambres thematiques autour du palier

- En montant l'escalier, le palier donne maintenant acces a **quatre chambres
  dans les quatre coins de la maison** :
  - **nord-ouest : la chambre de Louis**, theme **Harry Potter** (tapis rouge
    et or, tableau, Louis et sa baguette) ;
  - **nord-est : la chambre d'Edouard**, theme **escrime** (tapis bleu nuit,
    Edouard et son fleuret) ;
  - **sud-ouest : la chambre de Martin**, theme **militaire** (tapis kaki,
    Martin de faction) ;
  - **sud-est : la chambre d'Agathe**, qui **danse et chante** (tapis rose,
    personnages animes d'un balancement + notes de chant).
- Louis et Edouard quittent le 2e etage, Martin quitte le rez-de-chaussee ;
  temoignages harmonises. La bibliotheque du centre reste accessible.
- Web et pygame.

## v53 : pacman plus facile, plein ecran, musique et fin festive

- **Moustache ralenti** : vitesse de base 2,05 -> 1,80 cases/s et acceleration
  par poisson pris 0,18 -> 0,14 : le mini-jeu reste vif mais nettement plus
  indulgent (a 6 poissons il reste plus lent que l'enqueteur).
- **Plateau pacman agrandi** : cases de 48 a 49 px, marges reduites au
  minimum ; le labyrinthe occupe presque tout l'ecran, hors boutons de
  controle, et reste centred verticalement.
- **Musique et bruitages du pacman** : nouvelle boucle carree rapide et
  joyeuse (bpm 150) dediee au mini-jeu (a la place de celle d'Arkanoid) et
  un "waka-waka" a chaque poisson ramasse ; on garde le son de coeur perdu
  et la fanfare.
- **Fin festive** : nouvel ecran de victoire — ciel etoile, feux d'artifice
  multicolores, anneau dore scintillant avec les 6 poissons en orbite,
  gros "BRAVO, les poissons sont retrouves !", "Joyeux Noel !", la solution
  de l'enigme, et la musique de Noel (jingle) a la place des petits
  poissons. Web et pygame.

## v52 : pacman corrigé — grand, mobile, textes énormes

- **Correction du bug de déplacement** : en v51, pacman et Moustache étaient
  fixés sur place (décision reprise à chaque frame au centre de case) — on ne
  pouvait plus bouger ni à droite ni à gauche et le chat semblait bloqué.
  Les décisions se prennent maintenant une seule fois par case, au passage de
  son centre : les 4 directions répondent, le chat patrouille et poursuit.
- **Correction du spawn pygame** : après une perte de cœur, pacman et le chat
  réapparaissaient hors du plateau (0,0) — ils renaissent maintenant bien sur
  leurs cases de départ.
- **Plateau agrandi** : cases de 28 à 48 px (le labyrinthe occupe presque
  toute la largeur de l'écran), vitesses remises à l'échelle.
- **Textes de fouille et d'interrogatoire énormes** : corps 42 px (web) et
  38 px (pygame), titre 46/40 px — le journal n'affiche que les entrées qui
  tiennent dans le cadre.
- Intro du mini-jeu skippable (E/Space), écran de victoire fermable au tap.

## v51 : fouille partout, mini-jeu pacman et textes lisibles

- **L'indice écrit « fouille sous la table » a disparu** : plus aucun texte
  flottant au-dessus de la table, et l'indice des paillettes dit seulement
  « Que cache-t-elle dessous ? » — c'est au joueur de fouiller.
- **13 nouveaux lieux à fouiller** (marmite, buffet, bottes, canapé, cageots,
  bonhomme de neige, lit, malle, armoire, baignoire, cartons, chapeaux,
  coffre) : marqueur doré pulsant « ? » au-dessus de chaque lieu, petite
  animation (poussière + étincelles + halo) et un texte clair qui explique ce
  qu'on y trouve. Les poissons ne s'y trouvent jamais.
- **Mini-jeu pacman sous la grande table** : fouiller près de la table du
  grenier réveille **Moustache le chat**, qui garde l'aquarium ! Récupérez les
  6 petits poissons dans le labyrinthe sans vous faire attraper (3 cœurs, le
  chat accélère à chaque poisson ramassé).
- **Textes de fouille et d'interrogatoire beaucoup plus gros** (corps 24 px
  dans les deux moteurs) pour être lisibles sur iPhone comme sur desktop.

## v50 : esthetique des murs

- **Facade nord (cote rue) en briques rouges** a joints clairs ; facade sud
  (cote terrasse/jardin) en enduit blanc.
- **Cloisons interieures en peinture blanche/beige**, deux fois plus fines
  (16 px), avec le sol des pieces voisines qui continue visuellement de part
  et d'autre. Collisions strictement inchangees.

Lien direct : https://raw.githack.com/econbarthelemy/Game-test/main/docs/v73/index.html

## v49 : bruitages et effets sonores plus lisibles

- **Bus SFX renforce** : le volume des effets passe de 0.4 a 0.72 (web) et le
  canal pygame a 1.0 — les bruitages se detachent nettement de la musique.
- **Compresseur en sortie** (web) : plusieurs sons superposes ne s'ecrasent plus
  ni ne saturent, tout reste intelligible.
- **Chaque effet rehausse individuellement** : pas, fouille, carillon d'indice,
  cadeau, fanfare, escalier, porte, neige, balai, bulles, mini-jeux (saut,
  boules, lasers, aliens...) — meme caractere, plus de presence.

Lien direct : https://raw.githack.com/econbarthelemy/Game-test/main/docs/v73/index.html

## v48 : jardin carre, enqueteur plus vif, bonus et sons d'action

- **Jardin carre a l'echelle de la maison** : 12 x 12 tuiles (meme largeur que la
  maison), entoure de murs mitoyens comme la cour, avec etang gele (indice),
  sapins, bonhomme de neige, arbustes, lampadaire et cadeau cache ; le cadeau
  « cour » quitte le mur mitoyen ou il etait coince (v46) pour la cour.
- **Enqueteur plus rapide** : vitesse 3 -> 3.5 (accumulateur sous-pixel en
  pygame pour eviter la perte de fraction de pixel).
- **Bonus de fouille** : chaque fouille (E) declenche halo dore, anneau lumineux,
  etincelles et son doux ; effets amplifies pour un indice (carillon), un cadeau
  cache et les poissons.
- **Sons + animations d'action** : grincement de porte + nuage a chaque changement
  de piece du meme etage, arpege + poussiere a l'escalier, crissement + nuage de
  neige sous les pas dehors, arc d'etincelles au coup de balai (B).
- Mini-carte ajustee (30 x 34) ; livraison dossier versionne `docs/v48/`,
  `v45/`/`v46/`/`v47/` redirigent vers `v48/`.

Lien direct : https://raw.githack.com/econbarthelemy/Game-test/main/docs/v73/index.html

## v47 : redirection avant-seulement (correctif « ca saute »)

Constat : la redirection automatique comparait la version annoncee par
`version.json` a celle de la page avec une simple inegalite. Or le cache de
raw.githubusercontent peut servir une copie perimee pendant quelques minutes
apres un push : la page v46 rebondissait alors vers v45, qui la renvoyait
vers v46 — d'ou des allers-retours sans que le jeu s'ouvre.

Correctif : la redirection ne part que **vers l'avant** (v cible > v de la
page) et une garde anti-boucle (2 redirections max / 30 s, sessionStorage)
coupe toute suite anormale. Livre dans le dossier neuf `docs/v47/` ; les
dossiers `v45/` et `v46/` redirigent desormais vers `v47/`.

Lien direct : https://raw.githack.com/econbarthelemy/Game-test/main/docs/v73/index.html

## v46 : maison raffinee + mises a jour automatiques renforcees

- **Cour** reduite a l'empreinte de la maison (les mitoyens occupent le
  reste jusqu'a la rue) : table de ping-pong, tas de bois, lampadaires et
  sapin repositionnes dans la cour.
- **Boudoir** elargi est-ouest (la cloison avec l'escalier est retiree).
- **Piano** de Pauline pivote contre le mur qui separe la salle a manger
  et la cuisine : laque noire polie, liseres dores, clavier vers l'ouest.
- **Table de salle a manger ovale et grande** : bois sombre, liseres dores,
  chemin de table bordeaux, chandelier a trois bougies, six chaises (3+3) ;
  sapin, cadeau et echecs repositionnes pour ne rien chevaucher.
- **Mobilier bourgeois** : bois sombre et liseres dorures partout.
- **Trois grandes baies vitrees traversables** (2 tuiles chacune, cote sud) :
  on passe de la salle a manger et de la cuisine a la terrasse et au jardin.
- **Ecran-titre** : titre agrandi (80 px web / 70 px pygame), lignes plus
  espacees, sous-titre et accroche agrandis.
- **Mini-jeux** : le bas de l'ecran de jeu est remonte au-dessus des fleches
  tactiles (MG_BOTTOM) pour une meilleure jouabilite.
- **Bootstrap anti-blocage** : la page verifie la derniere version publiee
  et redirige d'elle-meme vers le dossier versionne courant (`/docs/v46/`,
  puis `/docs/v55/`...). L'ancien dossier `v45/` redirige aussi vers la
  derniere version.

Lien direct : https://raw.githack.com/econbarthelemy/Game-test/main/docs/v73/index.html

## v45 : dossier versionne — sortie de secours anti-cache

Constat : le CDN raw.githack a gelé son cache pour les anciens chemins de ce
dépôt (`/docs/index.html`, `/docs/version.json` servent une copie v42 même
avec un paramètre d'URL unique). Une page bloquée sur ces chemins ne peut
plus recevoir aucune mise à jour.

Solution : chaque version dispose d'un **dossier versionné** jamais mis en
cache (`docs/v46/` : index.html, app.js, style.css, sw.js, manifest,
version.json). Ses chemins étant neufs, même un vieux service worker les
rapatrie frais. Le SW télécharge désormais sa copie fraîche depuis
raw.githubusercontent.com en suivant le chemin de la page (canonical ou
`/vNN/`). Recipe : à chaque version, copier les fichiers dans `docs/vNN/` et
bumper les ?v=N. (Plus propre à terme : GitHub Pages.)

## v44 : ecran-titre retouche

- **Titre sur deux lignes** (ne depasse plus jamais l'ecran, meme en portrait)
- **Guirlande plus grande** : festons profonds, grosses ampoules colorees
- **Animaux farceurs en 1,5x** : Moustache, la souris et l'araignee sont bien plus visibles
- **Accroche agrandie (28/30 px)** et **mention des poissons retiree** (pas de spoiler)
- **Vrais flocons de neige a 6 branches**, gros, qui tournoient et se balancent en tombant
- **Petite maison retiree** (pas assez lisible)
- Applique au web et au miroir pygame

## v43 : deblocage de la mise a jour (apprest reste sur une vieille copie)

Symptome : l'app s'ouvre sur l'ancien ecran-titre et « il ne se passe rien ».
Cause : le reseau (ou le CDN) repond en plus de 3 s -> l'ancien SW servait sa
copie en cache et jetait la copie fraiche arrivee trop tard ; la garde
anti-boucle bloquait ensuite definitivement toute nouvelle tentative.

Corrige (web) :

- **Reponse instantanee depuis le cache**, copie fraiche telechargee en
  tache de fond (raw.githubusercontent.com d'abord, plus de CDN intermediaire
  perime, puis le CDN) ; si elle differe, le cache est repare et les pages
  ouvertes sont prevenues -> banniere + rechargement automatique
- La verification de version interroge aussi raw.githubusercontent.com en
  premier ; garde-fous anti-boucle a duree limitee (1 essai/min, 5 essais max
  par 10 min) au lieu du blocage definitif
- Livraison v43 (index.html ?v=43, cache SW manoir-noel-v43, version.json)

## v42 : une vraie accroche sous JOUER

Les trois petites lignes grises sous le bouton JOUER sont remplacees par
une accroche grande et lisible, qui donne envie de jouer sans rien spoiler :

- **« Retrouve les six petits poissons disparus… »** (26 px, ivoire)
- *Fouille, interroge les habitants,* / *et mefie-toi des animaux farceurs !* (22 px, bleu glacier)
- La silhouette de la maison descend d'un cran pour laisser respirer le texte
- Applique au web et au miroir pygame ; mise a jour automatique v41+ (version.json)

## v41 : mises à jour quasi instantanées

Fini l'attente : l'app se met à jour **toute seule**, en quelques secondes.

- **Anti-cache du CDN contourné** : à chaque lancement, la page est
  re-téléchargée avec une requête unique (jamais une copie périmée du
  CDN), avec repli sur la copie locale si le réseau est lent ou absent.
- **Chargement instantané des fichiers de jeu** : les assets sont
  identifiés par leur numéro de version, donc servis directement depuis le
  cache du téléphone (plus de re-téléchargement complet à chaque fois).
- **Détection automatique** : un minuscule `version.json` (jamais mis en
  cache) est vérifié au démarrage et au retour sur l'app ; si une nouvelle
  version existe, l'app affiche « Nouvelle version : mise à jour… » puis
  **se recharge toute seule**.

## v40 : écran-titre enchanteur

- **Flocons de neige lents et moelleux** : 110 flocons en 3 couches de
  profondeur qui descendent doucement en ondulant.
- **Titre beaucoup plus grand** (72 px sur le web, 64 px en pygame) avec un
  halo doré lumineux.
- **Les trois animaux farceurs se baladent** sur l'écran-titre :
  **Moustache** le chat traverse l'écran en marchant (queue qui ondule,
  pattes qui alternent), la **souris** file en sens inverse, et
  **l'araignée** descend le long de son fil de soie en se balançant.
- **Version affichée en grand** (v40) en bas à droite.

## v39 : maison réorganisée (entrée nord, cour, baies sud, terrasse et jardin)

La maison est entièrement reconstruite (30x26 cases, web + pygame) pour
correspondre à la vraie description :

- **Côté rue (nord)** : une **rue** borde la parcelle ; entre la rue et la
  maison, une **cour déneigée** avec **table de ping-pong**, **tas de bois**,
  sapin et lampadaires. La **porte d'entrée est au nord** (avec sa couronne
  de Noël).
- **Maison mitoyenne** est/ouest : aucun mur latéral percé de fenêtres.
- **Rez-de-chaussée** : en entrant dans le **hall**, l'**escalier est à
  droite** (il ne fait que monter) ; à gauche, la **porte du garage**
  (garage nord-est plein de bidules : vélo, musculation, chaudière) ; tout
  droit, sans porte, la **salle à manger** : table à 6 chaises, sapin,
  **cheminée qui crépite** au fond ouest ; à droite depuis la cheminée, le
  **boudoir** (canapés, table basse), **ouvert sur la salle à manger** avec
  sa petite **fenêtre nord** ; le **piano** le long du mur est, derrière lui
  une **embrasure sans porte** donnant sur la **cuisine** (sud-est).
- **Côté sud** : **trois longues baies vitrées identiques** (2 dans la salle
  à manger, 1 dans la cuisine) ; au sud, la **terrasse en bois exotique**
  puis le **jardin** (herbe et jolis petits arbustes sous la neige, étang
  gelé, sapins, bonhomme de neige).
- **1er étage** : 4 chambres autour d'un grand palier + une **bibliothèque**
  (étagères, fauteuil, table de lecture) ; **2e étage** : grenier, salle de
  jeux, salle de bain, chambre 5.
- **Correctif de circulation** : en franchissant l'escalier, l'enquêteur
  atterrit **au centre de la colonne d'escalier** (il ne reste plus calé
  contre une cloison du nouvel étage).

## v38 : vraie 3/4 (murs qui se dressent) + personnages vivants

- **Murs qui dépassent vraiment** : chaque mur qui fait face au sud se
  **dresse maintenant de 52 px au-dessus de sa tuile** (hautes boiseries
  avec moulure, panneau et plinthe) coiffé d'une **dalle de pierre** qui
  déborde encore de 12 px avec son arête lumineuse, plus une ombre portée
  sur le sol derrière.
- **Murs transparents PAR-DESSUS le personnage** : ces murs hauts sont
  dessinés sur une couche compositée à 72 % **après** les personnages —
  quand l'enquêteur marche derrière un mur, **on le voit à travers** (la
  fenêtres et les tableaux sont accrochés à cette couche).
- **Personnages vivants** :
  - **Pauline** a quitté la cuisine : elle **joue du piano** au RDC, côté
    sud près de la cuisine (piano droit dessiné dans le couloir) ;
  - **Jean** a de nouveau des cheveux **bruns** (et plus nombreux) et
    **joue aux échecs seul** (échiquier sur sa table du séjour) ;
  - **Martin** porte une **mitraillette** et **fait la ronde** (il patrolle
    en va-et-vient dans la salle à manger — suivez-le pour l'interroger) ;
  - **Édouard** brandit son **fleuret** et fait périodiquement des
    **fentes d'escrime** ;
  - **Agathe** chante : une petite bulle **« lalalala »** et des **notes de
    musique qui défilent** au-dessus d'elle ;
  - **Louis** tient sa **baguette magique** (étincelle au bout).
- **Noms des personnages plus grands** (16 px gras sur le web, 18 px gras
  dans la version pygame) pour être bien lisibles.

## v37 : murs translucides, portes logiques, boutons discrets

- **Murs translucides** : les murs sont désormais dessinés sur une couche
  séparée, compositée à 78 % d'opacité — on **devine les pièces derrière**
  les murs pendant qu'on se déplace. Les fenêtres et tableaux suivent la
  transparence. Le faux 3D v36 (extrusion pierre + arête lumineuse + ombre
  portée) est conservé, appliqué à cette couche.
- **RDC : cloisons intérieures cohérentes** — chaque porte mène maintenant
  logiquement d'une pièce à l'autre : Séjour↔Salle à manger, Séjour↔Lobby,
  Séjour↔Couloir, Couloir↔Cuisine, Couloir↔Dégagement, Lobby↔Dégagement,
  Dégagement↔Placard, plus 2 nouvelles ouvertures (Séjour↔Lobby et
  Cuisine↔Placard). Les portes orphelines du grenier (sans mur) sont
  supprimées, et le bug pygame des portes du RDC (chaînes au lieu de
  tuples) est corrigé.
- **Boutons** : les 4 boutons de droite (Journal, Son, +, −) passent en
  grille 2×2 alignée avec les flèches, et **tous les boutons** deviennent
  plus translucides pour agrandir le terrain de jeu visible.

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
node test_web.js           # 250 assertions (dont Memory, skis, niveaux 2 et parcours complet)
node test_rooms_bot.js     # robot de marche : visite réelle de toutes les pièces
python test_smoke.py       # partie complète headless (SDL dummy)
python test_reachability.py
```

## Pourquoi pas un vrai exécutable iOS ?

Un `.ipa` natif exige macOS + Xcode + la signature Apple (compte
développeur). La PWA est l'équivalent installable sans aucun de ces
prérequis.
