# L'Affaire du Manoir Noir

Prototype de jeu d'enquête 2D en Python / pygame — premier test jouable.

## Lancer

```bash
pip install pygame
python main.py
```

## Comment jouer

Vous êtes un inspecteur (le carré vert) dans un manoir. Un crime a été commis
pendant la nuit. Pour résoudre l'affaire :

- **ZQSD / WASD / flèches** : se déplacer
- **E** : fouiller les indices (points jaunes) et interroger les suspects
- **J** : ouvrir le journal d'enquête
- **A** : accuser un suspect
- **ÉCHAP** : quitter, **R** : rejouer

3 suspects, 4 indices. Recoupez les témoignages avec les indices pour trouver
le coupable, puis accusez. Une mauvaise accusation termine la partie.

## Version web / iPhone (PWA)

Le jeu est aussi porté en HTML/JS dans `docs/` — jouable dans Safari sur iPhone,
installable sur l'écran d'accueil comme une application et jouable hors ligne.

Pour l'héberger : GitHub → **Settings → Pages** → Source : `Deploy from a branch`,
branche `main`, dossier `/docs`. Puis sur iPhone, ouvrez l'URL du site dans Safari :

1. Bouton **Partager** (carré avec flèche)
2. **Sur l'écran d'accueil**
3. **Ajouter** — l'app apparaît avec son icône, en plein écran, sans barre Safari

En local : `python -m http.server -d docs 8080` puis ouvrir `http://localhost:8080`.
Sur iPhone, `docs/` contient des contrôles tactiles (croix directionnelle + boutons
Fouiller / Journal / Accuser) ; sur desktop, le clavier fonctionne aussi (ZQSD/WASD/flèches).

Test : `node test_web.js` (14 assertions sur la logique du portage JS).

### Pourquoi pas un vrai exécutable iOS ?

Un `.ipa` natif exige macOS + Xcode + la signature Apple (compte développeur).
La PWA est l'équivalent installable sans aucun de ces prérequis.

## Prochaines étapes possibles

- Sprites et tileset à la place des rectangles colorés
- Fiches de suspects dans le journal avec recoupement automatique
- Plusieurs affaires / niveaux, chronomètre, système de réputation
- Dialogues à choix (presser un suspect sur une contradiction)
- Sauvegarde de la progression
