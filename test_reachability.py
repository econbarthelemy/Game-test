"""Test de reachabilité : BFS par étage pour prouver que l'enquêteur peut
circuler dans TOUTES les pièces sans obstacle, et atteindre chaque suspect,
chaque indice, chaque porte et les deux marches d'escalier."""
import os
import sys
from collections import deque

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from main import (CLUES, FLOOR_DOORS, FLOOR_NAMES, FLOOR_WALLS, FLOOR_ZONES,
                  MAP_H, MAP_W, STAIR_DOWN, STAIR_UP, SUSPECTS, is_door_tile,
                  is_wall_tile)

STARTS = {0: (13, 3), 1: STAIR_UP, 2: STAIR_UP}  # RDC : départ dans la cour


def walkable(f, x, y):
    return (not is_wall_tile(f, x, y)) or is_door_tile(f, x, y)


def reachable(f, start):
    seen = {start}
    q = deque([start])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < MAP_W and 0 <= ny < MAP_H and (nx, ny) not in seen \
                    and walkable(f, nx, ny):
                seen.add((nx, ny))
                q.append((nx, ny))
    return seen


def main():
    failures = []
    for f in (0, 1, 2):
        reach = reachable(f, STARTS[f])
        assert STARTS[f] in reach

        # 1) Toutes les cases praticables non "Toit" de l'étage sont atteignables
        blocked = []
        for y in range(MAP_H):
            for x in range(MAP_W):
                if not walkable(f, x, y):
                    continue
                # les rects "Toit" englobent des cases praticables hors maison :
                # ils sont volontairement inaccessibles (idem Rue/Terrasse/Jardin)
                if any(zname in ("Toit", "Rue", "Terrasse", "Jardin")
                       for (zx, zy, zw, zh), zname
                       in FLOOR_ZONES[f] if zx <= x < zx + zw and zy <= y < zy + zh):
                    continue
                if (x, y) not in reach:
                    blocked.append((x, y))
        if blocked:
            failures.append(f"{FLOOR_NAMES[f]}: cases bloquées {blocked[:10]}")

        # 2) Suspects, indices, portes et marches accessibles
        for key, s in SUSPECTS.items():
            if s["floor"] == f and s["pos"] not in reach:
                failures.append(f"{FLOOR_NAMES[f]}: suspect {key} inaccessible")
        for key, c in CLUES.items():
            if c.get("decor"):
                continue  # l'étang du jardin est purement décoratif
            if c["floor"] == f and c["pos"] not in reach:
                failures.append(f"{FLOOR_NAMES[f]}: indice {key} inaccessible")
        for door in FLOOR_DOORS[f]:
            d = (int(door[0]), int(door[1]))
            if d not in reach:
                failures.append(f"{FLOOR_NAMES[f]}: porte {d} inaccessible")
        for stair in (STAIR_UP, STAIR_DOWN):
            if stair not in reach:
                failures.append(f"{FLOOR_NAMES[f]}: escalier {stair} inaccessible")

        # 3) Chaque zone nommée (hors Toit) contient au moins une case atteignable
        for (zx, zy, zw, zh), zname in FLOOR_ZONES[f]:
            if zname in ("Toit", "Rue", "Terrasse", "Jardin"):
                continue
            zone_tiles = [(x, y) for y in range(zy, zy + zh)
                          for x in range(zx, zx + zw) if walkable(f, x, y)]
            if zone_tiles and not any(t in reach for t in zone_tiles):
                failures.append(f"{FLOOR_NAMES[f]}: zone « {zname} » inaccessible")

    # 4) Le joueur pygame traverse réellement les portes : aucune tuile
    #    praticable (non mur) ne doit être solide, sauf erreur de portes
    import pygame
    os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
    pygame.init()
    pygame.display.set_mode((1, 1))
    from main import Game
    game = Game()
    for f in (0, 1, 2):
        solid_tiles = {(r.x // 32, r.y // 32) for r in game.solids_f[f]}
        for y in range(MAP_H):
            for x in range(MAP_W):
                if walkable(f, x, y) and (x, y) in solid_tiles \
                        and not any(zname in ("Toit", "Rue", "Terrasse", "Jardin")
                                    for (zx, zy, zw, zh), zname in FLOOR_ZONES[f]
                                    if zx <= x < zx + zw and zy <= y < zy + zh):
                    failures.append(
                        f"{FLOOR_NAMES[f]}: tuile praticable ({x},{y}) solide !")
    pygame.quit()

    # Aucune tuile de mur ne doit manquer dans solids (couverture des rects)
    for f in (0, 1, 2):
        solid_tiles = {(r.x // 32, r.y // 32) for r in game.solids_f[f]}
        for (rx, ry, rw, rh) in FLOOR_WALLS[f]:
            for x in range(rx, rx + rw):
                for y in range(ry, ry + rh):
                    if not is_door_tile(f, x, y) and (x, y) not in solid_tiles:
                        failures.append(
                            f"{FLOOR_NAMES[f]}: mur ({x},{y}) non solide !")

    if failures:
        print("ÉCHEC :")
        for msg in failures:
            print("  -", msg)
        sys.exit(1)
    print("OK: reachability — circulation garantie dans toutes les pièces "
          "des 3 étages (suspects, indices, portes et escalier accessibles).")


if __name__ == "__main__":
    main()
