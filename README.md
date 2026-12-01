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

## Prochaines étapes possibles

- Sprites et tileset à la place des rectangles colorés
- Fiches de suspects dans le journal avec recoupement automatique
- Plusieurs affaires / niveaux, chronomètre, système de réputation
- Dialogues à choix (presser un suspect sur une contradiction)
- Sauvegarde de la progression
