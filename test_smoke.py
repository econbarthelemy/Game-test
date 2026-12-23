"""Test de fumée headless : démarrage, déplacement, escalier, fouille,
interrogatoire, déduction (lieu des poissons), rejouage."""
import os
import sys

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pygame  # noqa: E402

from main import (CLUES, HIDDEN_GIFTS, PAC_CAT_SP, PAC_CELL, PAC_MAZE,  # noqa: E402
                  PAC_SP, PAC_X0)
from main import PAC_Y0, SONGS, STAIR_DOWN, STAIR_UP  # noqa: E402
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

    # Rendu de base (les 3 étages)
    for f in (0, 1, 2):
        game.floor = f
        game.draw()
    game.floor = 0

    # Déplacement : collision par rects (départ dans la cour, devant la porte)
    game.player.rect.topleft = (13 * TILE + 6, 3 * TILE + 6)
    start_y = game.player.rect.centery
    game.player.move(0, -1, game.solids_f[0])  # vitesse 3.5 integree (accumulateur)
    assert game.player.rect.centery < start_y, "le joueur avance vers le nord (cour)"
    assert game.zone_at() == "Cour"
    # la porte d'entree nord (13,5) n'est pas solide : on peut franchir la facade
    hits = [s for s in game.solids_f[0] if s.collidepoint(13 * TILE + 16, 5 * TILE + 16)]
    assert not hits, "la porte d'entree (13,5) doit etre franchissable"

    # Escalier directionnel : marcher vers le nord = monter, vers le sud = descendre
    teleport(game, STAIR_UP, 0)
    game.player.last_dy = -1
    game.check_stairs()
    assert game.floor == 1 and game.stair_lock, "montée automatique (direction nord)"
    game.player.rect.center = (10 * TILE + 16, 10 * TILE + 16)  # quitte les marches (colonne x12)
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
    teleport(game, (10, 12), 0)
    key(game, pygame.K_e)
    assert game.state == "play" and game.banner == "Rien à fouiller ici."

    # Fin de partie : fouiller SOUS la grande table -> mini-jeu pacman
    assert not game.fish_found, "l'aquarium est caché au début"
    teleport(game, (10, 8), 2)
    key(game, pygame.K_e)
    assert game.state == "pacintro", "fouiller sous la table -> pacman"
    # victoire forcée : pac téléporté sur chaque poisson, chat écarté
    game.init_pac()
    game.pac["freeze"] = 0
    game.pac["cat"]["x"] = -999
    game.pac["cat"]["y"] = -999
    for f in game.pac["fish"]:
        cx, cy = game.pac_center(f["cx"], f["cy"])
        game.pac["p"]["x"] = cx
        game.pac["p"]["y"] = cy
        game.update_pac({})
    assert game.state == "pacwin" and game.pac["got"] == 6, "6 poissons -> pacwin"
    game.finish_pac()
    assert game.state == "win" and game.fish_found, "pacman gagné -> victoire"
    assert "[TROUVÉ]" in game.journal[-1]
    key(game, pygame.K_r)
    assert game.state == "play" and not game.fish_found and len(game.clues_left) == 6

    # v52 : pacman doit réellement se déplacer (bug v51 : fixé sur place)
    assert PAC_CELL > 28, "plateau pacman agrandi"
    game.start_pac_intro()
    game.init_pac()
    game.pac["freeze"] = 0
    game.state = "pac"
    px0 = game.pac["p"]["x"]
    for _ in range(90):
        if game.state != "pac":
            break
        game.update_pac({pygame.K_RIGHT: True})
    assert game.pac["p"]["x"] > px0 + PAC_CELL, "pacman avance à droite (bug v51 corrigé)"
    game.start_pac_intro()
    game.init_pac()
    game.pac["freeze"] = 0
    game.state = "pac"
    py0 = game.pac["p"]["y"]
    for _ in range(90):
        if game.state != "pac":
            break
        game.update_pac({pygame.K_DOWN: True})
    assert game.pac["p"]["y"] > py0 + PAC_CELL, "pacman descend réellement"
    game.start_pac_intro()
    game.init_pac()
    game.pac["freeze"] = 0
    game.state = "pac"
    cat_cells = set()
    in_wall = 0
    for _ in range(1200):
        if game.state != "pac":
            break
        game.update_pac({})
        cx = int((game.pac["cat"]["x"] - PAC_X0 - PAC_CELL / 2) / PAC_CELL + 0.5)
        cy = int((game.pac["cat"]["y"] - PAC_Y0 - PAC_CELL / 2) / PAC_CELL + 0.5)
        cat_cells.add((cx, cy))
        if PAC_MAZE[cy][cx] == "#":
            in_wall += 1
    assert len(cat_cells) >= 8 and in_wall == 0, "le chat patrouille (%d cases, jamais dans un mur)" % len(cat_cells)
    game.reset()

    # La touche A ne fait plus rien (déduction retirée)
    key(game, pygame.K_a)
    assert game.state == "play"

    # Petits cadeaux cachés : fouiller le premier de la liste (boudoir)
    gift = HIDDEN_GIFTS[0]
    teleport(game, tuple(gift["pos"]), gift["floor"])
    key(game, pygame.K_e)
    assert len(game.gifts_found) == 1 and "[CADEAU]" in game.journal[-1], \
        "cadeau caché déniché en fouillant"
    assert game.state == "play", "la trouvaille d'un cadeau continue l'enquête"
    game.reset()
    assert len(game.gifts_found) == 0, "reset : cadeaux remis en jeu"
    assert game.music_name is None, "reset : pas de musique au titre"

    # v53 : chat ralenti, musique dediee du pacman
    assert PAC_CAT_SP < PAC_SP, "Moustache plus lent que l'enqueteur (v53)"
    assert "pac" in SONGS and SONGS["pac"]["bpm"] == 150, \
        "musique dediee du mini-jeu pacman (v53)"

    for state in ("memintro", "snowintro", "cuisineintro"):
        game.reset()
        game.state = state
        game.draw()

    game.reset()
    teleport(game, (9, 3), 0)
    key(game, pygame.K_e)
    assert game.state == "dialog" and "cageots" in game.dialog[0].lower(), \
        "fouille de la cour prioritaire sur la bataille de neige"
    key(game, pygame.K_e)
    teleport(game, (14, 7), 2)
    key(game, pygame.K_e)
    assert game.state == "dialog" and "coffre" in game.dialog[0].lower(), \
        "fouille de la salle de jeux prioritaire sur le Memory"

    for state in ("plat", "ark", "inv", "pac", "mem", "snow", "cuisine"):
        game.reset()
        game.state = state
        key(game, pygame.K_ESCAPE)
        assert game.state == "play", "Échap quitte %s sans quitter le jeu" % state

    game.init_mem()
    game.init_snow()
    game.init_cuisine()
    game.start_pac_intro()
    game.reset()
    assert game.pac is None and game.mem is None and game.snow is None \
        and game.cuisine is None, "reset : tous les mini-jeux sont réinitialisés"

    game.draw()
    pygame.quit()
    print("OK: smoke test passed (escalier, 6 indices, 6 suspects, table du grenier)")


if __name__ == "__main__":
    main()
