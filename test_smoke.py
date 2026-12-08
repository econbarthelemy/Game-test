"""Test de fumée headless : démarrage, déplacement, escalier, fouille,
interrogatoire, déduction (lieu des poissons), rejouage."""
import os
import sys

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pygame  # noqa: E402

from main import ANSWER, CLUES, LOCATIONS, STAIR_DOWN, STAIR_UP  # noqa: E402
from main import SUSPECTS, TILE, Game  # noqa: E402


def key(game, k):
    game.handle_key(pygame.event.Event(pygame.KEYDOWN, key=k))


def teleport(game, pos, floor):
    game.floor = floor
    game.stair_lock = False
    game.player.rect.center = (pos[0] * TILE + TILE // 2, pos[1] * TILE + TILE // 2)


def main():
    game = Game()
    assert game.state == "title", "écran-titre au démarrage"
    key(game, pygame.K_SPACE)
    assert game.state == "intro", "Jouer -> introduction"
    key(game, pygame.K_SPACE)
    assert game.state == "play", "intro passée -> jeu"
    assert game.floor == 0
    assert len(CLUES) == 6 and len(SUSPECTS) == 6
    assert len(LOCATIONS) == 4

    # Rendu de base (les 3 étages)
    for f in (0, 1, 2):
        game.floor = f
        game.draw()
    game.floor = 0

    # Déplacement : collision par rects (départ dans la cour, devant la porte)
    game.player.rect.topleft = (22 * TILE + 6, 8 * TILE + 6)
    start_y = game.player.rect.centery
    game.player.move(0, -3 * TILE, game.solids_f[0])
    assert game.player.rect.centery < start_y, "le joueur avance vers le nord"
    assert game.zone_at() in ("Cour", "Hall", "Salon", "Rez-de-chaussée")

    # Escalier directionnel : marcher vers le nord = monter, vers le sud = descendre
    teleport(game, STAIR_UP, 0)
    game.player.last_dy = -1
    game.check_stairs()
    assert game.floor == 1 and game.stair_lock, "montée automatique (direction nord)"
    game.player.rect.center = (10 * TILE + 16, 10 * TILE + 16)  # quitte les marches
    game.check_stairs()
    assert not game.stair_lock, "verrou relâché en quittant les marches"
    # ping-pong corrigé : depuis le palier du 1er, marcher vers le SUD descend
    teleport(game, STAIR_UP, 1)
    game.player.last_dy = 1
    game.check_stairs()
    assert game.floor == 0, "du 1er étage, marcher vers le sud -> rez-de-chaussée"
    teleport(game, STAIR_DOWN, 1)
    game.player.last_dy = 1
    game.check_stairs()
    assert game.floor == 0, "descente automatique (direction sud)"
    teleport(game, STAIR_UP, 1)
    game.player.last_dy = -1
    game.check_stairs()
    assert game.floor == 2, "montée jusqu'au grenier (direction nord)"
    game.floor = 0
    game.player.last_dy = 0

    # Fouille : téléport sur chaque indice, tous trouvés
    for key_name, data in CLUES.items():
        teleport(game, data["pos"], data["floor"])
        key(game, pygame.K_e)
        assert game.state == "dialog", f"indice {key_name} ramassé"
        assert key_name not in game.clues_left
        key(game, pygame.K_e)
        assert game.state == "play"
    assert not game.clues_left and len(game.journal) == 6

    # Journal
    key(game, pygame.K_j)
    assert game.state == "journal"
    key(game, pygame.K_j)
    assert game.state == "play"

    # Interrogatoire des six suspects
    for key_name, data in SUSPECTS.items():
        teleport(game, data["pos"], data["floor"])
        key(game, pygame.K_e)
        assert game.state == "dialog", f"{key_name} interrogé"
        assert key_name in game.heard
        key(game, pygame.K_e)
        assert game.state == "play"
    assert len(game.heard) == 6

    # Rien à fouiller ici
    teleport(game, (15, 17), 0)
    key(game, pygame.K_e)
    assert game.state == "play" and game.banner == "Rien à fouiller ici."

    # Déduction : mauvais lieu -> défaite, puis R -> rejouer
    key(game, pygame.K_a)
    assert game.state == "accuse"
    key(game, pygame.K_e)  # index 0 != ANSWER
    assert game.state == "lose"
    key(game, pygame.K_r)
    assert game.state == "play" and len(game.clues_left) == 6

    # Déduction : bon lieu (ANSWER) -> victoire
    key(game, pygame.K_a)
    while game.accuse_index != ANSWER:
        key(game, pygame.K_RIGHT)
    key(game, pygame.K_e)
    assert game.state == "win", "bon lieu -> victoire"
    key(game, pygame.K_r)
    assert game.state == "play"

    game.draw()
    pygame.quit()
    print("OK: smoke test passed (escalier, 6 indices, 6 suspects, déduction)")


if __name__ == "__main__":
    main()
