"""Test de fumée headless : le jeu démarre, se déplace, fouille, accuse, rejoue."""
import os
import sys

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pygame  # noqa: E402

from main import CLUES, CULPRIT, SUSPECTS, Game  # noqa: E402


def key(game, k):
    game.handle_key(pygame.event.Event(pygame.KEYDOWN, key=k))


def main():
    game = Game()
    assert game.state == "play"

    # Déplacement vers la droite pendant quelques frames
    game.player.rect.x += 40
    game.draw()

    # Fouille : téléport sur un indice puis E
    name, data = next(iter(CLUES.items()))
    game.player.rect.center = (data["pos"][0] * 32 + 16, data["pos"][1] * 32 + 16)
    key(game, pygame.K_e)
    assert game.state == "dialog", "ramassage d'indice attendu"
    assert len(game.journal) == 1
    key(game, pygame.K_e)
    assert game.state == "play"

    # Journal
    key(game, pygame.K_j)
    assert game.state == "journal"
    key(game, pygame.K_j)
    assert game.state == "play"

    # Interrogatoire d'un suspect
    name, data = next(iter(SUSPECTS.items()))
    game.player.rect.center = (data["pos"][0] * 32 + 16, data["pos"][1] * 32 + 16)
    key(game, pygame.K_e)
    assert game.state == "dialog"
    key(game, pygame.K_e)
    assert game.state == "play"

    # Accusation : naviguer jusqu'au coupable et accuser -> victoire
    key(game, pygame.K_a)
    assert game.state == "accuse"
    keys = list(SUSPECTS)
    while keys[game.accuse_index] != CULPRIT:
        key(game, pygame.K_RIGHT)
    key(game, pygame.K_e)
    assert game.state == "win", "accusation correcte -> victoire"

    # Rejouer
    key(game, pygame.K_r)
    assert game.state == "play"
    assert not game.journal and len(game.clues_left) == len(CLUES)

    game.draw()
    pygame.quit()
    print("OK: smoke test passed")


if __name__ == "__main__":
    main()
