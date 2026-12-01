"""L'Affaire du Manoir Noir — jeu d'enquête 2D.

Déplacement : ZQSD / WASD / flèches
Interagir : E    Journal : J    Accuser : A    Quitter : ÉCHAP
"""
import math
import random
import sys

import pygame

TILE = 32
MAP_W, MAP_H = 30, 20
WIDTH, HEIGHT = MAP_W * TILE, MAP_H * TILE + 64
WORLD_H = MAP_H * TILE
HUD_H = 64
FPS = 60

WHITE = (240, 240, 240)
YELLOW = (250, 210, 80)
GREEN = (120, 220, 120)
RED = (230, 90, 90)
GOLD = (232, 213, 160)
DARK = (16, 15, 22)

ZONES = [
    ((0, 0, 30, 2), "Jardin"),
    ((0, 2, 8, 18), "Jardin"),
    ((8, 2, 14, 4), "Allée"),
    ((0, 18, 30, 2), "Jardin"),
    ((22, 2, 8, 18), "Jardin"),
    ((8, 2, 14, 18), "Manoir"),
    ((8, 6, 6, 6), "Grand salon"),
    ((8, 12, 6, 8), "Cuisine"),
    ((14, 6, 8, 5), "Bibliothèque"),
    ((14, 11, 8, 9), "Couloir / chambres"),
    ((19, 14, 3, 3), "Chambre d'Iris"),
]

WALLS = [
    (8, 5, 14, 1), (13, 6, 1, 6), (13, 12, 1, 8), (14, 11, 8, 1),
    (18, 6, 1, 5), (18, 12, 1, 8), (14, 14, 3, 1), (17, 16, 1, 2),
    (22, 6, 1, 5), (22, 12, 1, 8),
]

DOORS = [(11, 5), (20, 5), (10, 11), (14, 14), (16, 14), (18, 11), (21, 11), (17, 16), (21, 16)]

SUSPECTS = {
    "iris": {
        "name": "Madame Iris",
        "pos": (20, 15),
        "look": {"body": (122, 58, 138), "hair": (36, 26, 32), "skin": (232, 185, 138)},
        "testimony": (
            "Madame Iris : « J'ai passé toute la soirée dans ma chambre, "
            "à lire près de la bougie. Je n'ai rien entendu. »"
        ),
    },
    "marcel": {
        "name": "Marcel le cuisinier",
        "pos": (10, 15),
        "look": {"body": (216, 210, 200), "hair": (90, 58, 30), "skin": (223, 168, 120), "hat": (240, 237, 230)},
        "testimony": (
            "Marcel : « J'étais en cuisine. Vers minuit, j'ai vu une silhouette "
            "violette traverser le couloir... et une odeur de cire chaude. »"
        ),
    },
    "gardien": {
        "name": "Le gardien",
        "pos": (11, 3),
        "look": {"body": (46, 74, 114), "hair": (58, 42, 26), "skin": (216, 168, 120), "hat": (34, 54, 78)},
        "testimony": (
            "Le gardien : « Il pleuvait hier. Seule Madame Iris est sortie "
            "au jardin ce matin-là, ses chaussures étaient propres pourtant... »"
        ),
    },
}

CLUES = {
    "carnet": {
        "name": "Carnet intime",
        "pos": (20, 16),
        "text": "Un carnet : « Rendez-vous à minuit, signé I. » La page est arrachée d'urgence.",
    },
    "tissu": {
        "name": "Tissu violet",
        "pos": (9, 17),
        "text": "Un morceau de tissu violet accroché à la porte de la cuisine.",
    },
    "bougie": {
        "name": "Bougie tiède",
        "pos": (16, 8),
        "text": "Dans la bibliothèque, une bougie éteinte... encore tiède à 6h du matin.",
    },
    "chaussures": {
        "name": "Chaussures boueuses",
        "pos": (3, 9),
        "text": "Au jardin, des chaussures boueuses cachées sous un buisson. Taille fine, femme.",
    },
}

CULPRIT = "iris"
SOLUTION = (
    "Le carnet (« signé I. »), le tissu violet, la bougie tiède contredisant son alibi "
    "et les chaussures boueuses cachées accablent Madame Iris."
)

LIGHTS = [
    {"pos": (11 * TILE, 6.4 * TILE), "r": 110, "warm": 0.5, "phase": 0.0},
    {"pos": (10.5 * TILE + 16, 8.6 * TILE + 16), "r": 55, "warm": 0.6, "phase": 1.3},
    {"pos": (16.5 * TILE + 16, 8.8 * TILE + 16), "r": 55, "warm": 0.6, "phase": 2.1},
    {"pos": (21.5 * TILE + 13, 14.3 * TILE - 6), "r": 60, "warm": 0.6, "phase": 0.7},
    {"pos": (16.5 * TILE, 11.6 * TILE), "r": 50, "warm": 0.5, "phase": 3.0},
    {"pos": (10.5 * TILE, 4.2 * TILE), "r": 70, "warm": 0.4, "phase": 2.6},
    {"pos": (19.5 * TILE, 4.2 * TILE), "r": 70, "warm": 0.4, "phase": 4.2},
]

WINDOWS = [
    (9, 5), (15, 5), (17, 5),
    (13, 7), (13, 9), (18, 7), (18, 9),
    (22, 7), (22, 9), (16, 11), (20, 11),
    (15, 14), (13, 14), (13, 17), (18, 15),
]
LIT_WINDOWS = {(9, 5), (17, 5), (22, 7), (16, 11)}

_MASK_CACHE = {}


def zone_name_at(tx, ty):
    for (x, y, w, h), name in ZONES:
        if x <= tx < x + w and y <= ty < y + h:
            return name
    return "Manoir"


def is_wall_tile(tx, ty):
    if tx in (0, MAP_W - 1) or ty in (0, MAP_H - 1):
        return True
    return any(x <= tx < x + w and y <= ty < y + h for (x, y, w, h) in WALLS)


def is_door_tile(tx, ty):
    return (tx, ty) in DOORS


def shade(color, f):
    return tuple(max(0, min(255, int(c * f))) for c in color)


# ------------------------------------------------------------------ textures

def grass_tile(surf, x, y, rng):
    surf.fill(shade((47, 90, 52), 0.92 + rng.random() * 0.16), (x, y, TILE, TILE))
    for _ in range(7):
        hx, hy = x + rng.random() * (TILE - 2), y + rng.random() * (TILE - 4)
        color = (120, 190, 120) if rng.random() > 0.5 else (20, 50, 25)
        pygame.draw.line(surf, color, (hx, hy + 3), (hx + (rng.random() - 0.5) * 3, hy))


def path_tile(surf, x, y, rng):
    surf.fill(shade((125, 116, 102), 0.95 + rng.random() * 0.1), (x, y, TILE, TILE))
    for _ in range(9):
        color = (150, 140, 125) if rng.random() > 0.5 else (95, 88, 78)
        pygame.draw.circle(surf, color, (int(x + 3 + rng.random() * (TILE - 6)), int(y + 3 + rng.random() * (TILE - 6))), rng.randint(1, 2))


def wood_tile(surf, x, y, rng, base):
    surf.fill(shade(base, 0.9 + rng.random() * 0.2), (x, y, TILE, TILE))
    for i in range(0, TILE + 1, 16):
        pygame.draw.line(surf, (30, 18, 8), (x + i, y), (x + i, y + TILE))
    seam = y + 8 + rng.randint(0, 15)
    pygame.draw.line(surf, shade((30, 18, 8), 0.6), (x, seam), (x + TILE, seam))
    if rng.random() > 0.75:
        pygame.draw.circle(surf, (40, 22, 8), (int(x + 6 + rng.random() * 20), int(y + 6 + rng.random() * 20)), 2)


def checker_tile(surf, x, y, tx, ty):
    light, dark = (138, 131, 120), (110, 104, 94)
    for i in range(2):
        for j in range(2):
            color = light if (tx + ty + i + j) % 2 == 0 else dark
            surf.fill(color, (x + i * 16, y + j * 16, 16, 16))
    pygame.draw.rect(surf, (50, 46, 40), (x, y, TILE, TILE), 1)
    pygame.draw.line(surf, (50, 46, 40), (x + 16, y), (x + 16, y + TILE))
    pygame.draw.line(surf, (50, 46, 40), (x, y + 16), (x + TILE, y + 16))


def stone_tile(surf, x, y, ty, rng):
    surf.fill(shade((95, 94, 104), 0.94 + rng.random() * 0.12), (x, y, TILE, TILE))
    off = (ty % 2) * 16
    pygame.draw.line(surf, (40, 38, 48), (x + (off + 16) % 32, y), (x + (off + 16) % 32, y + 16))
    pygame.draw.line(surf, (40, 38, 48), (x, y + 16), (x + TILE, y + 16))
    surf.fill((250, 250, 255), (x, y, TILE, 1))


def wall_tile(surf, x, y, ty, rng):
    surf.fill(shade((84, 81, 92), 0.92 + rng.random() * 0.16), (x, y, TILE, TILE))
    off = ((ty * 2) % 2) * 16
    pygame.draw.line(surf, (30, 28, 38), (x, y + 16), (x + TILE, y + 16))
    pygame.draw.line(surf, (30, 28, 38), (x + (off + 16) % 32, y), (x + (off + 16) % 32, y + 16))
    surf.fill((255, 255, 255), (x, y, TILE, 2))
    surf.fill((0, 0, 0), (x, y + TILE - 2, TILE, 2))


def hedge_tile(surf, x, y, rng):
    surf.fill(shade((36, 66, 42), 0.9 + rng.random() * 0.2), (x, y, TILE, TILE))
    for _ in range(10):
        color = (80, 140, 80) if rng.random() > 0.5 else (10, 30, 15)
        pygame.draw.circle(surf, color, (int(x + rng.random() * TILE), int(y + rng.random() * TILE)), rng.randint(2, 4))


def door_tile(surf, x, y):
    surf.fill((93, 67, 38), (x, y, TILE, TILE))
    for i in range(6, TILE, 8):
        pygame.draw.line(surf, (25, 14, 4), (x + i, y), (x + i, y + TILE))
    surf.fill((58, 42, 20), (x, y, 3, TILE))
    surf.fill((58, 42, 20), (x + TILE - 3, y, 3, TILE))


# ------------------------------------------------------------------ mobilier

def draw_window(surf, tx, ty, lit):
    x, y = tx * TILE + 5, ty * TILE + 6
    w, h = TILE - 10, TILE - 12
    pygame.draw.rect(surf, (58, 50, 48), (x - 2, y - 2, w + 4, h + 4))
    surf.fill((247, 217, 138) if lit else (28, 36, 56), (x, y, w, h))
    pygame.draw.line(surf, (58, 50, 48), (x + w // 2, y), (x + w // 2, y + h), 2)
    pygame.draw.line(surf, (58, 50, 48), (x, y + h // 2), (x + w, y + h // 2), 2)
    if not lit:
        pygame.draw.line(surf, (160, 190, 230), (x + 2, y + h - 2), (x + w - 8, y + 2))


def draw_fireplace(surf):
    x, y, w, h = int(9.6 * TILE), int(5.9 * TILE), 3 * TILE - 6, 34
    pygame.draw.rect(surf, (110, 106, 118), (x, y, w, h))
    pygame.draw.rect(surf, (30, 28, 38), (x, y, w, h), 1)
    pygame.draw.rect(surf, (138, 109, 59), (x - 3, y - 4, w + 6, 6))
    pygame.draw.rect(surf, (20, 16, 12), (x + 10, y + 8, w - 20, h - 12))


def draw_table(surf, cx, cy, r):
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - r + 3, cy - int(r * 0.7) + 5, 2 * r, int(1.4 * r)))
    pygame.draw.circle(surf, (122, 82, 48), (cx, cy), r)
    pygame.draw.circle(surf, (143, 100, 64), (cx, cy - 2), r - 4)


def draw_chair(surf, cx, cy):
    pygame.draw.rect(surf, (0, 0, 0), (cx - 6, cy - 4, 14, 14))
    pygame.draw.rect(surf, (93, 67, 38), (cx - 7, cy - 6, 14, 14))
    pygame.draw.rect(surf, (110, 82, 48), (cx - 5, cy - 4, 10, 10))


def draw_couch(surf):
    x, y, w, h = int(8.2 * TILE), 7 * TILE, 26, 84
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (122, 42, 46), (x, y, w, h))
    pygame.draw.rect(surf, (143, 58, 62), (x + 4, y + 6, w - 8, 34))
    pygame.draw.rect(surf, (143, 58, 62), (x + 4, y + 44, w - 8, 34))
    pygame.draw.rect(surf, (94, 30, 34), (x, y, 6, h))
    pygame.draw.rect(surf, (94, 30, 34), (x, y, w, 6))
    pygame.draw.rect(surf, (94, 30, 34), (x, y + h - 6, w, 6))


def draw_shelf(surf, x, y, w, h, seed):
    rng = random.Random(seed)
    pygame.draw.rect(surf, (62, 44, 24), (x, y, w, h))
    spine_colors = [(138, 48, 48), (58, 90, 138), (58, 106, 58), (138, 109, 59), (106, 58, 106), (160, 106, 42)]
    if w >= h:
        for row in range(2):
            bx = x + 3
            while bx < x + w - 8:
                bw = int(4 + rng.random() * 4)
                pygame.draw.rect(surf, spine_colors[rng.randrange(len(spine_colors))], (bx, int(y + 4 + row * (h / 2)), bw, int(h / 2 - 8)))
                bx += bw + 2
            pygame.draw.rect(surf, (0, 0, 0), (x, int(y + h / 2 - 1), w, 2))
    else:
        for col in range(2):
            by = y + 3
            while by < y + h - 8:
                bh = int(4 + rng.random() * 4)
                pygame.draw.rect(surf, spine_colors[rng.randrange(len(spine_colors))], (int(x + 4 + col * (w / 2)), by, int(w / 2 - 8), bh))
                by += bh + 2
            pygame.draw.rect(surf, (0, 0, 0), (int(x + w / 2 - 1), y, 2, h))
    pygame.draw.rect(surf, (42, 28, 14), (x, y, w, h), 2)


def draw_stove(surf):
    x, y, w, h = int(8.2 * TILE), int(12.2 * TILE), 58, 86
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (69, 69, 78), (x, y, w, h))
    pygame.draw.rect(surf, (46, 46, 54), (x + 6, y + 8, w - 12, h - 16))
    for i in range(4):
        cx = x + 16 + (i % 2) * 26
        cy = y + 20 + (i // 2) * 26
        pygame.draw.circle(surf, (26, 26, 32), (cx, cy), 9)
        pygame.draw.circle(surf, (200, 200, 210), (cx, cy), 9, 1)
    pygame.draw.rect(surf, (138, 48, 48), (x + 8, y + h - 14, w - 16, 6))


def draw_bed(surf):
    x, y, w, h = int(19.4 * TILE), int(14.2 * TILE), 76, 56
    pygame.draw.rect(surf, (0, 0, 0), (x + 5, y + 7, w, h))
    pygame.draw.rect(surf, (93, 67, 38), (x, y, w, h))
    pygame.draw.rect(surf, (216, 210, 200), (x + 4, y + 4, w - 8, h - 8))
    pygame.draw.rect(surf, (122, 58, 138), (x + 4, y + 22, w - 8, h - 26))
    pygame.draw.rect(surf, (143, 74, 160), (x + 4, y + 22, w - 8, 6))
    pygame.draw.rect(surf, (239, 233, 223), (x + 8, y + 7, 24, 12))
    pygame.draw.rect(surf, (93, 67, 38), (x, y, w, 5))


def draw_nightstand(surf):
    x, y = int(21.2 * TILE), int(14.3 * TILE)
    pygame.draw.rect(surf, (0, 0, 0), (x + 3, y + 5, 26, 26))
    pygame.draw.rect(surf, (110, 82, 48), (x, y, 26, 26))
    pygame.draw.rect(surf, (93, 67, 38), (x, y + 12, 26, 2))
    pygame.draw.rect(surf, (202, 160, 74), (x + 11, y + 5, 4, 2))
    pygame.draw.rect(surf, (232, 226, 210), (x + 10, y - 10, 7, 12))


def draw_desk(surf):
    x, y, w, h = int(15.7 * TILE), int(8.3 * TILE), 64, 42
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (93, 67, 38), (x, y, w, h))
    pygame.draw.rect(surf, (110, 82, 48), (x + 3, y + 3, w - 6, h - 6))
    pygame.draw.rect(surf, (232, 226, 210), (x + 12, y + 12, 40, 18))
    pygame.draw.line(surf, (60, 50, 30), (x + 32, y + 12), (x + 32, y + 30))


def draw_counter(surf):
    x, y, w, h = int(8.2 * TILE), int(13.6 * TILE), 26, 96
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (107, 74, 47), (x, y, w, h))
    pygame.draw.rect(surf, (138, 131, 120), (x, y, w, 8))
    pygame.draw.circle(surf, (85, 85, 94), (x + 13, y + 30), 9)
    pygame.draw.circle(surf, (119, 119, 127), (x + 13, y + 30), 6)


def draw_kitchen_table(surf):
    x, y, w, h = int(10.2 * TILE), int(15.3 * TILE), 92, 50
    pygame.draw.rect(surf, (0, 0, 0), (x + 5, y + 7, w, h))
    pygame.draw.rect(surf, (122, 82, 48), (x, y, w, h))
    pygame.draw.rect(surf, (143, 100, 64), (x + 4, y + 4, w - 8, h - 8))
    pygame.draw.rect(surf, (200, 168, 106), (x + 12, y + 14, 26, 18))
    pygame.draw.rect(surf, (90, 60, 20), (x + 12, y + 14, 26, 18), 1)


def draw_painting(surf, tx, ty, seed):
    rng = random.Random(seed)
    x, y, w, h = tx * TILE + 5, ty * TILE + 8, 22, 16
    pygame.draw.rect(surf, (202, 160, 74), (x - 2, y - 2, w + 4, h + 4))
    pygame.draw.rect(surf, (42, 36, 24), (x, y, w, h))
    pygame.draw.rect(surf, (58, 90, 106) if rng.random() > 0.5 else (90, 58, 42), (x + 2, y + 2, w - 4, h - 6))


def draw_side_table(surf):
    x, y, w, h = int(14.3 * TILE), int(15.4 * TILE), 30, 40
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (93, 67, 38), (x, y, w, h))
    pygame.draw.rect(surf, (110, 82, 48), (x + 3, y + 3, w - 6, h - 6))
    pygame.draw.circle(surf, (58, 106, 138), (x + 15, y - 2), 6)
    pygame.draw.rect(surf, (216, 210, 200), (x + 12, y - 10, 6, 9))


def draw_bush(surf, tx, ty, seed):
    rng = random.Random(seed)
    cx, cy = tx * TILE + 16, ty * TILE + 16
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - 13, cy, 32, 16))
    for dx, dy, r in ((-8, 0, 10), (6, -3, 11), (-1, 4, 9)):
        pygame.draw.circle(surf, shade((46, 90, 52), 0.85 + rng.random() * 0.3), (cx + dx, cy + dy), r)
    pygame.draw.circle(surf, (120, 190, 120), (cx - 4, cy - 6), 4)


def draw_fountain(surf):
    cx, cy = 5 * TILE + 16, 13 * TILE + 16
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - 17, cy - 10, 40, 30))
    pygame.draw.circle(surf, (138, 138, 146), (cx, cy), 19)
    pygame.draw.circle(surf, (58, 106, 138), (cx, cy), 14)
    pygame.draw.circle(surf, (90, 138, 170), (cx, cy), 8)
    pygame.draw.circle(surf, (138, 138, 146), (cx, cy), 4)


def draw_lantern_post(surf, tx, ty):
    cx, cy = tx * TILE + 16, ty * TILE + 20
    pygame.draw.rect(surf, (0, 0, 0), (cx - 2, cy, 5, 22))
    pygame.draw.rect(surf, (42, 42, 48), (cx - 2, cy - 26, 4, 48))
    pygame.draw.rect(surf, (28, 28, 34), (cx - 6, cy - 34, 12, 12))
    pygame.draw.rect(surf, (240, 200, 96), (cx - 4, cy - 32, 8, 8))
    pygame.draw.rect(surf, (42, 42, 48), (cx - 7, cy - 36, 14, 3))


def build_background():
    bg = pygame.Surface((WIDTH, WORLD_H))
    rng = random.Random(20240601)
    for ty in range(MAP_H):
        for tx in range(MAP_W):
            x, y = tx * TILE, ty * TILE
            if is_wall_tile(tx, ty):
                if tx in (0, MAP_W - 1) or ty in (0, MAP_H - 1):
                    hedge_tile(bg, x, y, rng)
                else:
                    wall_tile(bg, x, y, ty, rng)
            elif is_door_tile(tx, ty):
                door_tile(bg, x, y)
            else:
                name = zone_name_at(tx, ty)
                if name == "Jardin":
                    grass_tile(bg, x, y, rng)
                elif name == "Allée":
                    path_tile(bg, x, y, rng)
                elif name == "Cuisine":
                    checker_tile(bg, x, y, tx, ty)
                elif name == "Couloir / chambres":
                    stone_tile(bg, x, y, ty, rng)
                elif name == "Bibliothèque":
                    wood_tile(bg, x, y, rng, (78, 58, 36))
                else:
                    wood_tile(bg, x, y, rng, (107, 74, 47))

    zx, zy, zw, zh = ZONES[6][0]
    rx, ry, rw, rh = zx * TILE + 12, zy * TILE + 12, zw * TILE - 24, zh * TILE - 24
    bg.fill((110, 42, 48), (rx, ry, rw, rh))
    pygame.draw.rect(bg, (202, 160, 74), (rx + 4, ry + 4, rw - 8, rh - 8), 2)
    for i in range(-rh, rw, 20):
        pygame.draw.line(bg, (202, 160, 74), (max(rx, rx + i), ry), (min(rx + rw, rx + i + rh), ry + rh))

    pygame.draw.circle(bg, (74, 42, 90), (20 * TILE + 16, 15 * TILE + 48), 26)
    pygame.draw.circle(bg, (202, 160, 74), (20 * TILE + 16, 15 * TILE + 48), 26, 2)

    for tx, ty in WINDOWS:
        draw_window(bg, tx, ty, (tx, ty) in LIT_WINDOWS)

    draw_fireplace(bg)
    draw_table(bg, int(10.5 * TILE), int(8.6 * TILE), 22)
    draw_chair(bg, int(9.7 * TILE), int(8.6 * TILE))
    draw_chair(bg, int(11.3 * TILE), int(8.6 * TILE))
    draw_couch(bg)
    draw_stove(bg)
    draw_counter(bg)
    draw_kitchen_table(bg)
    draw_shelf(bg, int(14.3 * TILE), int(6.2 * TILE), 150, 26, 11)
    draw_shelf(bg, int(18.4 * TILE), int(6.2 * TILE), 100, 26, 22)
    draw_shelf(bg, int(21.5 * TILE), int(6.8 * TILE), 24, 86, 33)
    draw_desk(bg)
    draw_bed(bg)
    draw_nightstand(bg)
    draw_side_table(bg)
    draw_painting(bg, 15, 11, 7)
    draw_painting(bg, 19, 11, 13)
    draw_painting(bg, 17, 5, 5)

    for i, (tx, ty) in enumerate([(3, 6), (5, 11), (25, 8), (27, 13), (2, 15), (26, 3), (26, 17)]):
        draw_bush(bg, tx, ty, 101 + i)
    draw_fountain(bg)
    draw_lantern_post(bg, 10, 4)
    draw_lantern_post(bg, 19, 4)

    for _ in range(26):
        tx, ty = rng.randrange(MAP_W), rng.randrange(MAP_H)
        if zone_name_at(tx, ty) != "Jardin" or is_wall_tile(tx, ty):
            continue
        color = (216, 216, 160) if rng.random() > 0.5 else (200, 106, 138)
        pygame.draw.circle(bg, color, (int(tx * TILE + 4 + rng.random() * 24), int(ty * TILE + 4 + rng.random() * 24)), 2)
    return bg


# ------------------------------------------------------------------ lumières

def make_light_mask(r):
    r = int(r)
    key = f"mask-{r}"
    if key in _MASK_CACHE:
        return _MASK_CACHE[key]
    mask = pygame.Surface((2 * r, 2 * r), pygame.SRCALPHA)
    steps = 20
    for i in range(steps, 0, -1):
        frac = i / steps
        alpha = int(235 * (1 - frac))
        pygame.draw.circle(mask, (255, 255, 255, alpha), (r, r), max(1, int(r * frac)))
    _MASK_CACHE[key] = mask
    return mask


def make_warm_glow(r):
    glow = pygame.Surface((2 * r, 2 * r), pygame.SRCALPHA)
    steps = 14
    for i in range(steps, 0, -1):
        frac = i / steps
        alpha = int(40 * (1 - frac))
        pygame.draw.circle(glow, (255, 170, 70, alpha), (r, r), max(1, int(r * frac)))
    return glow


def make_vignette():
    vig = pygame.Surface((WIDTH, WORLD_H), pygame.SRCALPHA)
    for i in range(24):
        frac = i / 24
        alpha = int(70 * frac)
        rx = int(WIDTH * (0.55 + 0.35 * frac))
        ry = int(WORLD_H * (0.55 + 0.35 * frac))
        pygame.draw.ellipse(vig, (5, 5, 15, alpha), (WIDTH // 2 - rx, WORLD_H // 2 - ry, 2 * rx, 2 * ry), 10)
    return vig


# ------------------------------------------------------------------ personnages

def draw_character(surf, cx, cy, look, facing=0):
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - 11, cy + 6, 22, 9))
    pygame.draw.rect(surf, look["body"], (cx - 9, cy - 8, 18, 16), border_radius=5)
    pygame.draw.circle(surf, look["hair"], (cx, cy - 16), 7)
    pygame.draw.circle(surf, look["skin"], (cx, cy - 14), 7)
    if look.get("hat"):
        pygame.draw.ellipse(surf, look["hat"], (cx - 10, cy - 21, 20, 7))
        pygame.draw.circle(surf, look["hat"], (cx, cy - 21), 6)
        pygame.draw.rect(surf, look["hat"], (cx - 6, cy - 21, 12, 4))
    eo = int(facing * 1.5)
    pygame.draw.circle(surf, (26, 26, 26), (cx - 3 + eo, cy - 14), 1)
    pygame.draw.circle(surf, (26, 26, 26), (cx + 3 + eo, cy - 14), 1)


def draw_clue_object(surf, key, cx, cy):
    if key == "carnet":
        pygame.draw.rect(surf, (58, 58, 82), (cx - 7, cy - 5, 14, 10))
        pygame.draw.rect(surf, (232, 226, 210), (cx - 5, cy - 4, 11, 8))
        pygame.draw.line(surf, (40, 40, 60), (cx, cy - 4), (cx, cy + 4))
    elif key == "tissu":
        pygame.draw.polygon(surf, (190, 120, 230), [(cx - 8, cy + 4), (cx - 2, cy - 6), (cx + 2, cy + 2), (cx + 8, cy - 4), (cx + 6, cy + 5)])
    elif key == "bougie":
        pygame.draw.rect(surf, (232, 226, 210), (cx - 3, cy - 6, 6, 12))
        pygame.draw.rect(surf, (202, 160, 74), (cx - 5, cy + 5, 10, 3))
        pygame.draw.rect(surf, (240, 160, 70), (cx - 1, cy - 11, 2, 5))
    elif key == "chaussures":
        pygame.draw.rect(surf, (93, 67, 38), (cx - 8, cy - 4, 6, 8))
        pygame.draw.rect(surf, (93, 67, 38), (cx + 1, cy - 4, 6, 8))
        pygame.draw.rect(surf, (58, 42, 20), (cx - 8, cy + 2, 6, 2))
        pygame.draw.rect(surf, (58, 42, 20), (cx + 1, cy + 2, 6, 2))


def wrap(text, width):
    words, lines, cur = text.split(), [], ""
    for word in words:
        if len(cur) + len(word) + 1 > width:
            lines.append(cur)
            cur = word
        else:
            cur = f"{cur} {word}".strip()
    if cur:
        lines.append(cur)
    return lines


class Player:
    def __init__(self):
        self.rect = pygame.Rect(11 * TILE + 6, 3 * TILE + 6, 20, 20)
        self.speed = 3
        self.facing = 1

    def move(self, dx, dy, solids):
        if dx:
            self.facing = dx
        self.rect.x += dx * self.speed
        for solid in solids:
            if self.rect.colliderect(solid):
                self.rect.x -= dx * self.speed
                break
        self.rect.y += dy * self.speed
        for solid in solids:
            if self.rect.colliderect(solid):
                self.rect.y -= dy * self.speed
                break


class Game:
    def __init__(self):
        pygame.init()
        self.screen = pygame.display.set_mode((WIDTH, HEIGHT))
        pygame.display.set_caption("L'Affaire du Manoir Noir")
        self.clock = pygame.time.Clock()
        self.font = pygame.font.SysFont("consolas,dejavusansmono,monospace", 16)
        self.big = pygame.font.SysFont("georgia,dejavuserif,serif", 30, bold=True)
        self.small = pygame.font.SysFont("consolas,dejavusansmono,monospace", 14)

        self.solids = []
        for (x, y, w, h) in WALLS:
            for tx in range(x, x + w):
                for ty in range(y, y + h):
                    if not is_door_tile(tx, ty):
                        self.solids.append(pygame.Rect(tx * TILE, ty * TILE, TILE, TILE))
        for tx in range(MAP_W):
            self.solids.append(pygame.Rect(tx * TILE, 0, TILE, TILE))
            self.solids.append(pygame.Rect(tx * TILE, (MAP_H - 1) * TILE, TILE, TILE))
        for ty in range(MAP_H):
            self.solids.append(pygame.Rect(0, ty * TILE, TILE, TILE))
            self.solids.append(pygame.Rect((MAP_W - 1) * TILE, ty * TILE, TILE, TILE))

        self.bg = build_background()
        self.darkness = pygame.Surface((WIDTH, WORLD_H), pygame.SRCALPHA)
        self.darkness.fill((6, 8, 24, 140))
        self.warm_glows = {L["r"]: make_warm_glow(L["r"]) for L in LIGHTS}
        self.vignette = make_vignette()

        self.reset()

    def reset(self):
        self.player = Player()
        self.clues_left = set(CLUES)
        self.journal = []
        self.heard = set()
        self.state = "play"
        self.banner = "Fouillez le manoir (E), interrogez les suspects, puis accusez (A)."
        self.dialog = None
        self.accuse_index = 0

    def near(self, pos):
        sense = pygame.Rect(0, 0, 56, 56)
        sense.center = self.player.rect.center
        return sense.colliderect(pygame.Rect(pos[0] * TILE, pos[1] * TILE, TILE, TILE))

    def interact(self):
        for key in list(self.clues_left):
            data = CLUES[key]
            if self.near(data["pos"]):
                self.clues_left.discard(key)
                self.journal.append(f"[INDICE] {data['name']} — {data['text']}")
                self.dialog = data["text"]
                self.state = "dialog"
                return
        for key, data in SUSPECTS.items():
            if self.near(data["pos"]):
                self.heard.add(key)
                self.dialog = data["testimony"]
                self.state = "dialog"
                return
        self.banner = "Rien à fouiller ici."

    def accuse(self):
        keys = list(SUSPECTS)
        self.state = "accuse"
        self.banner = "Qui accusez-vous ? (gauche/droite + E)"
        if keys[self.accuse_index] == CULPRIT:
            self.state = "win"
            self.banner = "L'affaire est résolue !"
        else:
            self.state = "lose"
            self.banner = "Fausse accusation... le vrai coupable s'est enfui."

    def zone_at(self):
        cx, cy = self.player.rect.centerx // TILE, self.player.rect.centery // TILE
        return zone_name_at(cx, cy)

    def draw_lighting(self, t):
        overlay = self.darkness.copy()
        px, py = self.player.rect.center
        flick = 1 + 0.07 * math.sin(t / 100)
        for L in LIGHTS:
            r = int(L["r"] * flick)
            mask = make_light_mask(r)
            overlay.blit(mask, (L["pos"][0] - r, L["pos"][1] - r), special_flags=pygame.BLEND_RGBA_SUB)
        for radius in (150, 260):
            mask = make_light_mask(radius)
            overlay.blit(mask, (px - radius, py - radius), special_flags=pygame.BLEND_RGBA_SUB)
        self.screen.blit(overlay, (0, 0))

        for L in LIGHTS:
            r = int(L["r"] * flick)
            glow = self.warm_glows[L["r"]]
            glow.set_alpha(int(255 * min(1.0, L["warm"])))
            self.screen.blit(glow, (L["pos"][0] - r, L["pos"][1] - r), special_flags=pygame.BLEND_RGB_ADD)

    def draw_fire(self, t):
        x, y = int(11 * TILE), int(6.4 * TILE)
        for i, (dx, h, color) in enumerate([(-6, 10, (240, 120, 40)), (0, 14, (250, 180, 60)), (6, 9, (240, 120, 40))]):
            sway = int(2 * math.sin(t / 90 + i * 2))
            pygame.draw.polygon(self.screen, color, [
                (x + dx - 4 + sway, y + 6),
                (x + dx + 4 + sway, y + 6),
                (x + dx + sway, y + 6 - h),
            ])

    def draw_clues(self, t):
        for key in self.clues_left:
            tx, ty = CLUES[key]["pos"]
            cx, cy = tx * TILE + 16, ty * TILE + 16
            pulse = 0.5 + 0.5 * math.sin(t / 300)
            glow = pygame.Surface((64, 64), pygame.SRCALPHA)
            pygame.draw.circle(glow, (250, 210, 80, int(30 + 25 * pulse)), (32, 32), int(22 + 4 * pulse))
            self.screen.blit(glow, (cx - 32, cy - 32), special_flags=pygame.BLEND_RGB_ADD)
            draw_clue_object(self.screen, key, cx, cy)

    def draw_hud(self):
        y0 = WORLD_H
        for i in range(HUD_H):
            f = i / HUD_H
            color = shade((20, 18, 26), 1 - f * 0.4)
            pygame.draw.line(self.screen, color, (0, y0 + i), (WIDTH, y0 + i))
        pygame.draw.rect(self.screen, (138, 109, 59), (0, y0, WIDTH, 2))
        zone = self.small.render(f"Lieu : {self.zone_at()}", True, GOLD)
        goal = self.small.render(
            f"Indices : {len(self.journal)}/{len(CLUES)}   Temoignages : {len(self.heard)}/{len(SUSPECTS)}",
            True, YELLOW,
        )
        help_txt = self.small.render("E fouiller/parler   J journal   A accuser   ECHAP quitter", True, (154, 148, 168))
        self.screen.blit(zone, (10, y0 + 10))
        self.screen.blit(goal, (WIDTH - goal.get_width() - 10, y0 + 10))
        self.screen.blit(help_txt, (10, y0 + 38))
        if self.banner and self.state in ("play", "accuse"):
            tip = self.small.render(self.banner, True, GREEN)
            self.screen.blit(tip, (WIDTH // 2 - tip.get_width() // 2, y0 + 24))

    def draw_panel(self, lines, color=GOLD):
        overlay = pygame.Surface((WIDTH, WORLD_H), pygame.SRCALPHA)
        overlay.fill((8, 7, 12, 224))
        self.screen.blit(overlay, (0, 0))
        bx, by, bw, bh = 30, 24, WIDTH - 60, WORLD_H - 48
        pygame.draw.rect(self.screen, (23, 19, 16), (bx, by, bw, bh))
        pygame.draw.rect(self.screen, (138, 109, 59), (bx, by, bw, bh), 3)
        pygame.draw.rect(self.screen, (106, 84, 48), (bx + 7, by + 7, bw - 14, bh - 14), 1)
        y = 60
        for i, line in enumerate(lines):
            surf = self.big.render(line, True, color) if i == 0 else self.font.render(line, True, WHITE)
            self.screen.blit(surf, (56, y))
            y += 38 if i == 0 else 24

    def draw(self):
        t = pygame.time.get_ticks()
        self.screen.fill(DARK)
        self.screen.blit(self.bg, (0, 0))

        self.draw_clues(t)
        for data in SUSPECTS.values():
            cx, cy = data["pos"][0] * TILE + 16, data["pos"][1] * TILE + 16
            draw_character(self.screen, cx, cy, data["look"])
            label = self.small.render(data["name"].split()[0], True, (0, 0, 0))
            self.screen.blit(label, (cx - label.get_width() // 2 + 1, cy + 13))
            label = self.small.render(data["name"].split()[0], True, WHITE)
            self.screen.blit(label, (cx - label.get_width() // 2, cy + 12))

        p = self.player.rect
        draw_character(self.screen, p.centerx, p.centery, {"body": (46, 58, 46), "hair": (58, 42, 26), "skin": (232, 185, 138), "hat": (74, 58, 38)}, self.player.facing)
        pygame.draw.rect(self.screen, (202, 160, 74), (p.x + 2, p.y + 2, 4, 3))
        pygame.draw.rect(self.screen, (202, 160, 74), (p.x + 14, p.y + 2, 4, 3))

        self.draw_fire(t)
        self.draw_lighting(t)
        self.screen.blit(self.vignette, (0, 0))
        self.draw_hud()

        if self.state == "dialog":
            self.draw_panel(["Témoignage / Découverte", "", *wrap(self.dialog, 64), "", "(E pour continuer)"])
        elif self.state == "journal":
            lines = ["Journal d'enquête"]
            if not self.journal:
                lines += ["", "Aucun indice pour l'instant."]
            lines += ["", *self.journal, "", "(J pour fermer)"]
            self.draw_panel(lines)
        elif self.state == "accuse":
            lines = ["Accusation", "", "Choisissez un suspect :"]
            for i, data in enumerate(SUSPECTS.values()):
                mark = ">" if i == self.accuse_index else " "
                lines.append(f"  {mark} {data['name']}")
            lines += ["", "(E pour accuser, A pour revenir)"]
            self.draw_panel(lines, RED)
        elif self.state in ("win", "lose"):
            title = "BRAVO, l'affaire est résolue !" if self.state == "win" else "Raté..."
            lines = [title, "", SOLUTION if self.state == "win" else "Le coupable était Madame Iris.",
                     "", f"Indices trouvés : {len(self.journal)}/{len(CLUES)}", "", "(R pour rejouer, ECHAP pour quitter)"]
            self.draw_panel(lines, GREEN if self.state == "win" else RED)
        pygame.display.flip()

    def run(self):
        while True:
            for event in pygame.event.get():
                if event.type == pygame.QUIT or (
                    event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE
                ):
                    pygame.quit()
                    sys.exit()
                if event.type == pygame.KEYDOWN:
                    self.handle_key(event)

            if self.state == "play":
                keys = pygame.key.get_pressed()
                dx = (keys[pygame.K_RIGHT] + keys[pygame.K_d]) - (keys[pygame.K_LEFT] + keys[pygame.K_q])
                dy = (keys[pygame.K_DOWN] + keys[pygame.K_s]) - (keys[pygame.K_UP] + keys[pygame.K_z] + keys[pygame.K_w])
                dx = max(-1, min(1, dx))
                dy = max(-1, min(1, dy))
                self.player.move(dx, dy, self.solids)

            self.clock.tick(FPS)
            self.draw()

    def handle_key(self, event):
        k = event.key
        if self.state == "play":
            if k in (pygame.K_e, pygame.K_RETURN):
                self.interact()
            elif k == pygame.K_j:
                self.state = "journal"
            elif k == pygame.K_a:
                self.state = "accuse"
                self.banner = "Qui accusez-vous ? (gauche/droite + E)"
        elif self.state == "dialog":
            if k in (pygame.K_e, pygame.K_RETURN, pygame.K_SPACE):
                self.state = "play"
                self.banner = ""
        elif self.state == "journal":
            if k == pygame.K_j:
                self.state = "play"
        elif self.state == "accuse":
            keys = list(SUSPECTS)
            if k == pygame.K_LEFT:
                self.accuse_index = (self.accuse_index - 1) % len(keys)
            elif k == pygame.K_RIGHT:
                self.accuse_index = (self.accuse_index + 1) % len(keys)
            elif k in (pygame.K_e, pygame.K_RETURN):
                self.accuse()
            elif k == pygame.K_a:
                self.state = "play"
                self.banner = ""
        elif self.state in ("win", "lose"):
            if k == pygame.K_r:
                self.reset()


if __name__ == "__main__":
    Game().run()
