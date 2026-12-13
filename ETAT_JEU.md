# ÉTAT SACRALISÉ DU JEU — « Le Mystère de la Nuit de Noël — 3, rue Coli »

_Mis à jour après la livraison v54 (1er étage recomposé, poussé sur main + vibe)._
_Branche de travail : `vibe/enquete-2d-prototype-e1740f`. Auteur commits : « Vibe Code » `<vibe@mistral.ai>`._

## Version courante : v54 (EN LIGNE)

- Lien : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v54/index.html`
- **v54 (DERRIÈRE v53, voir § suivant)** : 1er étage recomposé — palier central + 4 chambres dans les 4 coins : NO Louis (Harry Potter, tapis rouge/or, tableau seed 71), NE Édouard (escrime, tapis bleu nuit, tableau 72), SO Martin (militaire, tapis kaki, tableau 73), SE Agathe (danse+chant : `dance:true`, balancement `sin(tsec*6)` web/py, tapis rose, tableau 74). Bibliothèque centrale conservée. Suspects déplacés : louis floor 1 [10,7], edouard floor 1 [17,8], martin floor 1 [10,13], agathe floor 1 [17,13] ; témoignages Martin (« De faction devant ma chambre ») et Édouard (« escrime dans ma chambre. L'autre jour, dans la salle de jeux… ») harmonisés. Zones renommées « Chambre de Louis/d'Édouard/de Martin/d'Agathe ». Murs/portes INCHANGÉS (portes existantes 11,8 / 16,8 / 11,10 / 14,10 / 16,14 déjà aux bons endroits). Livraison docs/v54/ + redirecteurs v45..v53. Tests : test_web **135 assertions** (nouvelles : 4 enfants étage 1, agathe dance, positions), boot_sim rendu robuste (hearts=99 + 60 frames — l'ancien flaky venait du chat qui rattrape pacman via Math.random).

## Version précédente : v53 (commit 217faaa)

- Lien : `https://raw.githack.com/econbarthelemy/Game-test/main/docs/v53/index.html`
- Contenu v53 : (1) chat du pacman ralenti — `PAC_CAT_SP = PAC_CELL*1.8/28`, `PAC_CAT_ACC = 0.14*PAC_CELL/28` ; (2) plateau agrandi — `PAC_CELL = max(18, min((WIDTH-20)//PAC_COLS, (MG_BOTTOM-110)//PAC_ROWS))` = 49, `PAC_X0 = (WIDTH-PAC_BW)//2 = 14`, `PAC_Y0 = max(96, min((MG_BOTTOM-PAC_BH)//2-12, MG_BOTTOM-PAC_BH-20))` ; (3) musique pacman dédiée `SONGS.pac` (square, bpm 150) + `setMusic("pac")` dans initPac/init_pac + bruitage **waka** (`sfxWaka` web / `AUDIO["sfx"]["waka"]` py) à chaque poisson ramassé (remplace bubble) ; (4) fin festive : `drawWin(t)` web + `draw_win(t)` py (ciel étoilé déterministe, 9 feux d'artifice multicolores, anneau doré + 6 poissons `pacDrawFish`/`draw_fish` en orbite, « BRAVO… » 54/52 px, « Joyeux Noël ! », SOLUTION wrap 40, indices + R pour rejouer), `finishPac`/`finish_pac` → `setMusic("jingle")`.
- Livraison : `docs/v53/` complet (app.js, index.html ?v=53 + MY=53, style.css, sw.js manoir-noel-v53, manifest, version.json), `docs/index.html` ?v=53+MY=53, `docs/sw.js` v53, `docs/version.json` v53, redirecteurs v45..v52 → ../v53/, README section v53.
- Tests : test_web.js **132 assertions** (exports __G : ... PAC_SP, PAC_CAT_SP, SONGS, sfxBubble...), test_smoke.py (assert PAC_CAT_SP < PAC_SP, SONGS["pac"]), test_rooms_bot 8, test_reachability, sw_sim 12, boot_sim 11 (`/tmp/boot_sim_wrap.js`, `/tmp/sw_sim.mjs` — à recréer si /tmp perdu). pygame-ce 2.5.8 installé (pygame absent). Mixer indisponible en sandbox → AUDIO ok=False.
- Deux moteurs synchronisés : `docs/app.js` (~5250 l.) et `main.py` (~4400 l.). TILE=32, carte 30×34, WIDTH=960, py HEIGHT=1152, web HEIGHT=1152 (2240 si TALL_VIEW iPhone), MG_BOTTOM=HEIGHT-170. Vitesse joueur 3.5, jardin carré 12×12 (y21-32).

## v54 : FAIT (voir ci-dessus). Idées possibles pour la suite

- Décor thématique plus riche (chapeau de sorcier, panoplie d'escrime, drapeau militaire, scène de danse) au-delà des tapis/tableaux posés en v54.

Étapes : (1) `FLOOR_WALLS[1]` : cloisons formant 4 coins + palier central autour de l'escalier (11..15, 6..10 env.), portes du palier vers chaque chambre (FLOOR_DOORS[1]) ; (2) `FLOOR_ZONES[1]` : « Chambre de Louis » [9,6,...], « Chambre d'Édouard » [17,6,...], « Chambre de Martin » [9,11,...], « Chambre d'Agathe » [17,11,...], « Palier » centre ; (3) décor par thème (affiches/chapeau sorcier HP ; trophées/panoplie escrime ; sac de couchage/drapeau militaire ; scène de danse) + **déplacement des SUSPECTS** : louis floor 1, edouard floor 1, martin floor 1 (quitter floor 0), agathe floor 1 SE ; (4) harmoniser les témoignages (Édouard ne parle plus de « salle de jeux » de l'étage 2 ou adapter) et les indices CLUES qui référencent les pièces ; (5) le 2e étage (grenier/salle de jeux/chambre 5/sdb) reste mais ses occupants partent → prévoir une phrase (personnages « descendent ») ; (6) miroir **web ET py**, tests (test_web, test_smoke, reachability — attention aux positions), livraison **v54** (recette : bump VERSION + "v54"×2 py, index ?v=54+MY=54, sw manoir-noel-v54, version.json, docs/v54/ depuis v53, v53→redirecteur, repointer v45..v52, README section v54, commit+push HEAD:main + vibe).

## Divers
- Deux versions car : `main.py` (pygame) = moteur d'origine pour PC/local ; `docs/app.js` = portage PWA web pour iPhone (jouable en ligne, hors ligne). Chaque fonctionnalité est implémentée en double, miroir.
- Pièges : patches par scripts Python à ancres (`assert cnt == n`), re-vérifier par grep ; write_file avec `path` ; accents UTF-8 réels ; `v=52` ne contient pas `v52` ; raw.githack gèle les anciens chemins → dossiers versionnés ; analyze_image peu fiable pour mesures (préférer scans couleurs) ; vérifier version en ligne via raw.githubusercontent (curl interdit → web_fetch).
