"""Le Mystère de la Nuit de Noël — 3, rue Coli — jeu d'enquête 2D.

Où sont passés les six petits poissons ? Maison de 3 étages, cour côté rue,
petit jardin de l'autre côté, décoration de Noël, 6 personnes à interroger.

Déplacement : ZQSD / WASD / flèches — marchez sur l'escalier pour changer d'étage.
Interagir : E    Balai : B    Journal : J    Mini-carte : M    Quitter : ÉCHAP
"""
import math
import random
import sys
from array import array

import pygame
from types import SimpleNamespace

TILE = 32
MAP_W, MAP_H = 30, 34
WIDTH, HEIGHT = MAP_W * TILE, MAP_H * TILE + 64
WORLD_H = MAP_H * TILE
HUD_H = 64
# vue pleine taille : la mini-carte et le HUD sont des surimpressions
# translucides -> toute la fenêtre sert à l'image du jeu
VIEW_W = WIDTH        # 960 : toute la largeur
VIEW_H = HEIGHT       # 704 : toute la hauteur
FPS = 60

TITLE = "Le Mystère de la Nuit de Noël — 3, rue Coli"
FLOOR_NAMES = ["Rez-de-chaussée", "1er étage", "2e étage"]
STAIR_UP = (12, 6)    # marcher vers le nord dans l'escalier = monter
STAIR_DOWN = (12, 7)  # marcher vers le sud = descendre
START = (13, 3)       # dans la cour, devant la porte d'entrée

WHITE = (240, 240, 240)
YELLOW = (250, 210, 80)
GREEN = (120, 220, 120)
RED = (230, 90, 90)
GOLD = (232, 213, 160)
DARK = (16, 15, 22)
BULB_COLORS = [(230, 90, 90), (250, 210, 80), (120, 220, 120), (110, 160, 250)]

# ------------------------------------------------------------------ carte (3 étages)
# Rects de tuiles (x, y, w, h) par étage.
FLOOR_WALLS = [
    [(0, 0, 30, 1), (0, 33, 30, 1), (0, 0, 1, 34), (29, 0, 1, 34), (0, 5, 30, 1), (0, 18, 10, 1), (12, 18, 1, 1), (15, 18, 1, 1), (18, 18, 12, 1), (1, 1, 7, 4), (20, 1, 9, 4), (0, 6, 8, 12), (20, 6, 10, 12), (8, 6, 1, 12), (19, 6, 1, 12), (15, 6, 1, 11), (15, 17, 1, 1), (16, 9, 3, 1), (1, 21, 7, 12), (20, 21, 9, 12)],
    [(0, 0, 30, 6), (0, 18, 30, 16), (0, 6, 8, 12), (20, 6, 10, 12), (8, 6, 1, 12), (19, 6, 1, 12), (11, 6, 1, 3), (16, 6, 1, 4), (9, 10, 2, 1), (11, 10, 1, 1), (17, 10, 2, 1), (12, 11, 1, 7), (16, 11, 1, 2), (16, 14, 1, 4), (12, 14, 4, 1), (14, 15, 1, 3)],
    [(0, 0, 30, 6), (0, 18, 30, 16), (0, 6, 8, 12), (20, 6, 10, 12), (8, 6, 1, 12), (19, 6, 1, 12), (13, 6, 1, 6), (9, 12, 10, 1), (12, 13, 1, 5)],
]

FLOOR_DOORS = [
    {(13, 5), (15, 7), (15, 14)},  # entree nord (couronne), garage (feuille), embrasure cuisine
    {(11, 8), (16, 8), (11, 10), (13, 14), (15, 14), (16, 13)},
    {(13, 8), (10, 12), (16, 12)},
]

FLOOR_ZONES = [
    [((0, 0, 30, 1), "Rue"), ((8, 1, 12, 4), "Cour"), ((9, 6, 3, 3), "Boudoir"), ((16, 6, 3, 3), "Garage"), ((13, 6, 2, 3), "Hall"), ((12, 6, 1, 3), "Escalier"), ((9, 9, 6, 9), "Salle à manger"), ((16, 10, 3, 8), "Cuisine"), ((1, 19, 28, 2), "Terrasse"), ((8, 21, 12, 12), "Jardin")],
    [((9, 6, 2, 4), "Chambre de Louis"), ((17, 6, 2, 4), "Chambre d'Édouard"), ((9, 11, 3, 7), "Chambre de Martin"), ((17, 11, 2, 7), "Chambre d'Agathe"), ((12, 14, 2, 4), "Buanderie"), ((14, 14, 2, 4), "Salle de bain"), ((11, 6, 5, 4), "Palier"), ((12, 10, 5, 4), "Palier"), ((0, 0, 30, 6), "Toit"), ((0, 18, 30, 16), "Toit")],
    [((9, 6, 4, 6), "Grenier"), ((14, 6, 5, 6), "Salle de jeux"), ((9, 13, 3, 5), "Salle de bain"), ((13, 13, 6, 5), "Chambre 5"), ((0, 0, 30, 6), "Toit"), ((0, 18, 30, 16), "Toit")],
]

SUSPECTS = {
    "pauline": {
        "name": "Pauline (40 ans)", "floor": 0, "pos": (14, 13),
        "look": {"body": (138, 58, 90), "hair": (90, 58, 30), "skin": (232, 185, 138)},
        "testimony": ("Pauline : « Je jouais du piano, juste à côté de la cuisine, quand "
                      "Louis est passé en coup de vent avec le grand seau... Il disait "
                      "qu'il allait \"sauver une créature\". »"),
    },
    "jean": {
        "name": "Jean (40 ans)", "floor": 0, "pos": (10, 14),
        "look": {"body": (46, 74, 114), "hair": (90, 58, 30), "skin": (216, 168, 120)},
        "testimony": ("Jean : « Je réchauffais mes pieds devant la cheminée. Par la "
                      "fenêtre, j'ai vu des petites traces de pas dans la neige... elles "
                      "allaient vers l'étang gelé du jardin. »"),
    },
    "martin": {
        "name": "Martin (18 ans)", "floor": 1, "pos": (10, 13), "patrol": True,
        "look": {"body": (106, 122, 74), "hair": (42, 32, 24), "skin": (223, 168, 120), "hat": (85, 100, 47), "gun": True},
        "testimony": ("Martin : « De faction devant ma chambre, j'ai entendu un bruit de "
                      "seau et des gouttes sur les marches. Un militaire ne se trompe pas : "
                      "il y a eu un passage ! »"),
    },
    "agathe": {
        "name": "Agathe (15 ans)", "floor": 1, "pos": (17, 13), "sing": True, "dance": True,
        "look": {"body": (194, 42, 106), "hair": (232, 201, 106), "skin": (232, 185, 138)},
        "testimony": ("Agathe : « La la la~ Je chantais des cantiques dans ma chambre ! "
                      "Entre deux couplets, j'ai entendu un glou-glou et une petite voix : "
                      "\"ils auront plus chaud là-haut\"... »"),
    },
    "edouard": {
        "name": "Édouard (13 ans)", "floor": 1, "pos": (17, 8), "lunge": True,
        "look": {"body": (232, 232, 240), "hair": (42, 42, 48), "skin": (232, 185, 138), "fleuret": True},
        "testimony": ("Édouard : « Riposte ! Je m'entraînais à l'escrime dans ma "
                      "chambre. L'autre jour, dans la salle de jeux, j'ai failli tomber sur la boîte de l'aquarium, VIDE, avec "
                      "une traînée d'eau qui filait vers le grenier ! »"),
    },
    "louis": {
        "name": "Louis (9 ans)", "floor": 1, "pos": (10, 7),
        "look": {"body": (42, 42, 58), "hair": (26, 26, 32), "skin": (232, 185, 138),
                 "scarf": (138, 26, 26), "glasses": True, "wand": True},
        "testimony": ("Louis : « Vous avez trouvé... C'est moi ! Avec mon sortilège de "
                      "Repelimoissons, j'ai mis les six poissons dans le vieil aquarium, "
                      "caché SOUS la grande table du grenier. Ils seront au chaud pour "
                      "Noël ! »"),
    },
}

CLUES = {
    "etang": {
        "name": "Étang gelé", "floor": 0, "pos": (11, 25), "decor": True,
        "text": ("L'étang du jardin est gelé... mais la glace est brisée en un endroit, "
                 "comme si quelqu'un avait creusé pour sortir quelque chose de l'eau !"),
    },
    "seau": {
        "name": "Seau mouillé", "floor": 0, "pos": (17, 14),
        "text": "Un grand seau traîne près de la cuisinière. Il est encore mouillé... et ça sent furieusement l'étang.",
    },
    "traces": {
        "name": "Traces mouillées", "floor": 1, "pos": (13, 8),
        "text": "De petites traces de pas mouillées traversent le palier de l’étage... elles montent deux par deux les marches, droit vers le GRENIER !",
    },
    "livre": {
        "name": "Grimoire de sorts", "floor": 1, "pos": (9, 9),
        "text": "Sur le bureau : « Soins des créatures aquatiques », un livre de sorts emprunté à la bibliothèque. La page « Garder l'eau tiède » est marquée.",
    },
    "paillettes": {
        "name": "Traînée de paillettes", "floor": 1, "pos": (10, 8),
        "text": "Des paillettes de nourriture à poissons forment une traînée qui serpente... jusqu'à la GRANDE TABLE du grenier. Que cache-t-elle dessous ?",
    },
    "aquarium": {
        "name": "Boîte d'aquarium", "floor": 2, "pos": (16, 8),
        "text": ("Dans la salle de jeux : la boîte cadeau de Louis est vide, c'était un "
                 "aquarium... Des gouttes d'eau forment une petite traînée vers le grenier !"),
    },
}

# La grande table du grenier : l'aquarium est caché dessous (fouillez avec E).
TABLE = (10.4 * TILE, 8 * TILE + 6)

# Zoom : 0 = tout l'étage tient à l'écran ; sinon la caméra suit l'enquêteur
ZOOMS = [0.0, 1.4, 1.9, 2.4, 3.0, 3.8, 4.8]  # 0 = vue adaptee (le 1er "+" zoome toujours)


def zoom_label(i):
    v = ZOOMS[i]
    return "Zoom : vue adaptée à l'écran" if v == 0 else f"Zoom x{v} — la caméra suit l'enquêteur"

# ---- Niveau bonus « Moustache » (plateforme, esprit Mario rétro) ---------
# Premier coup de balai sur le chat : boule de neige -> niveau de plateforme.
# Les méchants sont des petits chats ; l'étoile du bout donne un indice bonus.
PLAT = {
    "TILE": 32, "W": 96, "H": 15,
    "grounds": [(0, 18), (20, 39), (41, 64), (66, 96)],
    "platforms": [(8, 11, 5), (24, 9, 5), (34, 7, 5), (46, 11, 5), (56, 8, 5),
                  (70, 10, 5), (80, 8, 5), (88, 10, 3)],
    "cats": [(13, 13, 3), (26, 8, 1), (30, 13, 3), (49, 13, 2), (58, 7, 1),
             (72, 13, 3), (81, 7, 1), (86, 13, 3)],
    "gifts": [(10, 10), (26, 8), (36, 6), (48, 10), (58, 7), (72, 9), (82, 7), (89, 9)],
    "star": (93, 11),
}


# bas de l'ecran de jeu des mini-jeux : remonte au-dessus des fleches
MG_BOTTOM = HEIGHT - 170
PLAT_S = min(2.2, MG_BOTTOM / (PLAT["H"] * 32))  # gros plan sur l'action

# Niveau bonus "souris" (arkanoid) : 72 briques, 5 cadeaux, 8 explosives.
ARK = {"COLS": 12, "ROWS": 6, "BW": 74, "BH": 26, "GAP": 2, "TOP": 96, "LEFT": 25}
ARK_GIFTS = {(2, 2): "canon", (2, 9): "canon2", (4, 5): "pad2",
              (4, 1): "canon", (0, 6): "pad2"}
ARK_EXPLO = {(0, 2), (1, 4), (1, 7), (3, 3), (3, 8), (5, 0), (5, 6), (5, 11)}

# Niveau bonus "araignee" (space invaders) : 32 araignees, 3 aliens bonus.
INV = {"ROWS": 4, "COLS": 8, "CW": 56, "CH": 34, "GX": 8, "GY": 14,
       "TOP": 110, "LEFT": 228, "LINE": HEIGHT - 170}
INV_BONUS = {(0, 2): "double", (0, 5): "triple", (1, 4): "shield"}

# ---- Niveau bonus « Memory de Noël » ---------------------------------------
# 6 paires de cartes à thème Noël, mélangées. Trouvez toutes les paires.
MEM_CARDS = ["sapin", "cadeau", "bougie", "poisson", "etoile", "bonhomme"]
MEM_COLS = 4
MEM_ROWS = 3
MEM_CARD_W = 110
MEM_CARD_H = 130

# ---- Niveau bonus « Bataille de boules de neige » ---------------------------
# Dans la cour : lancez des boules de neige sur les cibles mouvantes.
SNOW_TARGETS = 8           # nombre de cibles à abattre
SNOW_TIME = 45.0           # secondes pour finir
SNOW_SPAWN = [(8, 2), (14, 2), (20, 3), (10, 3), (17, 1), (24, 2), (12, 4), (21, 4)]

# ---- Niveau bonus « Cuisine de Noël » (rythme) ------------------------------
# Appuyez sur E au bon moment quand la barre passe dans la zone verte.
CUISINE_STEPS = 12
CUISINE_SPEED = 1.6


def plat_solid(tx, ty):
    """Sol (rangée du bas, par tronçons) et plateformes cadeaux."""
    if ty == PLAT["H"] - 1:
        return any(g0 <= tx < g1 for g0, g1 in PLAT["grounds"])
    return any(ty == q[1] and q[0] <= tx < q[0] + q[2] for q in PLAT["platforms"])


# Animaux farceurs : à chasser au balai (B) — E ne fouille pas près d'eux, trois coups et ils déguerpissent !
CRITTERS = [
    {"key": "araignee", "name": "L'araignée", "floor": 2, "home": (10, 10), "radius": 3, "speed": 14,
     "scares": 0, "gone": False,
     "msgs": ["Paf ! L'araignée remonte par son fil : « Pas la guirlande ! »",
              "L'araignée se cache derrière le vieil aquarium...",
              "L'araignée s'est enfuie par la fenêtre de toit. Le grenier est tranquille !"]},
    {"key": "souris", "name": "La souris", "floor": 0, "home": (17, 13), "radius": 3, "speed": 18,
     "scares": 0, "gone": False,
     "msgs": ["Hop ! La souris file vers le placard garage !",
              "La souris se faufile sous le plan de travail...",
              "La souris s'est réfugiée dans sa cachette. La cuisine est calme."]},
    {"key": "chat", "name": "Moustache le chat", "floor": 0, "home": (12, 11), "radius": 6, "speed": 22,
     "scares": 0, "gone": False,
     "msgs": ["Moustache bondit et renverse une boule de Noël : « Miaou, c'est ma faute ? »",
              "Moustache vous fixe... puis plonge sous le sapin.",
              "Moustache va se coucher sur le fauteuil, vaincu. Rendez le balai à Léon."]},
]


def reset_critters():
    for c in CRITTERS:
        c["scares"] = 0
        c["gone"] = False
        c["x"] = c["home"][0] * TILE + 16
        c["y"] = c["home"][1] * TILE + 16
        c["tx"], c["ty"] = c["home"]
        c["retarget"] = 0.0
        c["flee_t"] = 0.0
        c["fdx"] = c["fdy"] = 0.0


reset_critters()


def update_critters(dt):
    for c in CRITTERS:
        if c["gone"]:
            continue
        if c["flee_t"] > 0:  # il décanille !
            c["flee_t"] -= dt
            c["x"] += c["fdx"] * 160 * dt
            c["y"] += c["fdy"] * 160 * dt
            continue
        c["retarget"] -= dt
        ddx = c["tx"] * TILE + 16 - c["x"]
        ddy = c["ty"] * TILE + 16 - c["y"]
        if c["retarget"] <= 0 or (abs(ddx) < 2 and abs(ddy) < 2):
            c["retarget"] = 1.2 + random.random() * 1.6
            for _ in range(12):
                nx = c["home"][0] + random.randint(-c["radius"], c["radius"])
                ny = c["home"][1] + random.randint(-c["radius"], c["radius"])
                if not is_wall_tile(c["floor"], nx, ny):
                    c["tx"], c["ty"] = nx, ny
                    break
        else:
            d = math.hypot(ddx, ddy) or 1
            c["x"] += ddx / d * c["speed"] * dt
            c["y"] += ddy / d * c["speed"] * dt
SOLUTION = ("Les six petits poissons nagent dans le vieil aquarium caché sous la grande "
            "table du grenier ! Louis les a sortis de l'étang gelé avec son seau pour les "
            "sauver du froid... et il a oublié de le dire à tout le monde.")


# ------------------------------------------------------------------ audio --
# Synthèse pure Python (pas de numpy) : petits sons + musiques séquencées.
# Tout est silencieusement dégradé si le mixer n'est pas disponible.
AUDIO = {"ok": False, "sfx": {}, "notes": {}}


def _synth(freq, dur_ms, wave="square", vol=0.9, sweep=0.0):
    """Onde simple avec enveloppe (attaque rapide, decay linéaire)."""
    n = max(8, int(22050 * dur_ms / 1000.0))
    out = array("h", bytearray(2 * n))
    ph = 0.0
    k = sweep / (1000.0 * 22050.0)  # dérive de fréquence par échantillon
    for i in range(n):
        f = max(30.0, freq + k * i)
        ph += 2.0 * math.pi * f / 22050.0
        if wave == "sine":
            v = math.sin(ph)
        elif wave == "triangle":
            v = 2.0 / math.pi * math.asin(math.sin(ph))
        elif wave == "sawtooth":
            v = 2.0 * ((ph / (2.0 * math.pi)) % 1.0) - 1.0
        else:
            v = 1.0 if math.sin(ph) >= 0.0 else -1.0
        env = min(1.0, i / 220.0) * (1.0 - i / n)
        out[i] = int(32760 * vol * env * v)
    return out


def _noise(dur_ms, vol=0.4, cutoff=900):
    """Bruit blanc filtré grossièrement (passe-bas), pour les percussions."""
    n = max(8, int(22050 * dur_ms / 1000.0))
    out = array("h", bytearray(2 * n))
    a = min(1.0, cutoff / 11025.0)
    prev = 0.0
    for i in range(n):
        v = random.random() * 2.0 - 1.0
        prev += a * (v - prev)
        env = 1.0 - i / n
        out[i] = int(32760 * vol * env * prev)
    return out


def _snd(data):
    return pygame.mixer.Sound(buffer=data.tobytes())


def _seq(*parts):
    out = array("h")
    for p in parts:
        out.extend(p)
    return out


def ensure_audio():
    """Initialise le mixer une seule fois (échec silencieux sinon)."""
    if AUDIO["ok"]:
        return
    try:
        pygame.mixer.init(22050, -16, 1, 512)
        AUDIO["sfx"] = {
            "step1": _snd(_noise(90, 0.3, 820)),
            "step2": _snd(_noise(90, 0.3, 620)),
            "bubble": _snd(_seq(_synth(280, 130, "sine", 0.6, 300),
                                _synth(520, 110, "sine", 0.36, 320))),
            "dig": _snd(_noise(150, 0.38, 520)),
            "sparkle": _snd(_seq(*[_synth(f, 150, "triangle", 0.5)
                                   for f in (880, 1174, 1568, 2093)])),
            "broom": _snd(_seq(_noise(200, 0.5, 1700),
                               _synth(170, 140, "sawtooth", 0.26, -70))),
            "jump": _snd(_synth(230, 170, "square", 0.34, 330)),
            "stomp": _snd(_seq(_noise(100, 0.55, 300),
                               _synth(110, 120, "square", 0.36, -55))),
            "blip": _snd(_synth(660, 70, "square", 0.44)),
            "boom": _snd(_seq(_noise(320, 0.66, 220),
                              _synth(85, 260, "triangle", 0.46, -40))),
            "laser": _snd(_synth(1250, 120, "sawtooth", 0.32, -950)),
            "alien": _snd(_seq(_synth(210, 100, "square", 0.42, -130),
                               _noise(80, 0.36, 800))),
            "hurt": _snd(_synth(220, 260, "sawtooth", 0.44, -150)),
            "stairs": _snd(_seq(*[_synth(f, 110, "triangle", 0.36)
                                  for f in (392, 523, 659, 784)])),
            "snow1": _snd(_noise(120, 0.28, 340)),
            "snow2": _snd(_noise(120, 0.28, 260)),
            "door": _snd(_seq(_synth(150, 220, "sawtooth", 0.2, -55),
                              _synth(110, 180, "sawtooth", 0.15, -30))),
            "search": _snd(_seq(_synth(740, 100, "triangle", 0.3),
                                _synth(1180, 120, "triangle", 0.22))),
            "chime": _snd(_seq(_synth(659, 160, "sine", 0.5),
                               _synth(988, 220, "sine", 0.44))),
            "fanfare": _snd(_seq(*[_synth(f, 240, "square", 0.36)
                                   for f in (523, 659, 784, 1047)])),
            "waka": _snd(_seq(_synth(500, 70, "square", 0.4, -260),
                              _synth(300, 70, "square", 0.34, 220))),
        }
        AUDIO["chan_sfx"] = pygame.mixer.Channel(0)
        AUDIO["chan_sfx"].set_volume(1.0)
        AUDIO["chan_music"] = pygame.mixer.Channel(1)
        AUDIO["chan_music"].set_volume(0.35)
        AUDIO["ok"] = True
    except Exception:
        AUDIO["ok"] = False


# musiques : [note MIDI (0 = silence), durée en temps] — mêmes chansons que le web
def _midi(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


SONGS = {
    "jingle": {"once": True, "wave": "triangle", "bpm": 132,
               "notes": [(72, 0.5), (76, 0.5), (79, 0.5), (84, 1), (0, 0.25), (79, 0.5), (84, 1.5)]},
    "rdc": {"wave": "triangle", "bpm": 132,
            "notes": [(72, 0.5), (76, 0.5), (79, 0.5), (76, 0.5), (81, 1), (79, 0.5), (76, 0.5), (72, 1),
                      (74, 0.5), (77, 0.5), (81, 0.5), (77, 0.5), (83, 1), (81, 0.5), (77, 0.5), (74, 1),
                      (76, 0.5), (79, 0.5), (84, 0.5), (79, 0.5), (81, 0.5), (79, 0.5), (76, 0.5), (72, 0.5),
                      (74, 1), (71, 1), (72, 2)]},
    "etage1": {"wave": "triangle", "bpm": 138,
               "notes": [(67, 0.5), (71, 0.5), (74, 0.5), (71, 0.5), (76, 1), (74, 0.5), (71, 0.5),
                         (69, 0.5), (72, 0.5), (76, 0.5), (72, 0.5), (77, 1), (76, 0.5), (72, 0.5),
                         (71, 0.5), (74, 0.5), (79, 0.5), (74, 0.5), (76, 0.5), (74, 0.5), (71, 0.5), (67, 0.5),
                         (69, 1), (66, 1), (67, 2)]},
    "etage2": {"wave": "triangle", "bpm": 144,
               "notes": [(69, 0.5), (72, 0.5), (76, 0.5), (75, 0.5), (72, 0.5), (69, 0.5), (68, 1),
                         (69, 0.5), (72, 0.5), (77, 0.5), (76, 0.5), (72, 0.5), (69, 0.5), (71, 1),
                         (72, 0.5), (76, 0.5), (81, 0.5), (79, 0.5), (76, 0.5), (72, 0.5), (71, 0.5), (68, 0.5),
                         (69, 1), (71, 1), (69, 2)]},

    "plat": {"wave": "square", "bpm": 150,
             "notes": [(60, 0.5), (64, 0.5), (67, 0.5), (64, 0.5), (69, 0.5), (67, 0.5), (64, 0.5), (60, 0.5),
                       (62, 0.5), (65, 0.5), (69, 0.5), (65, 0.5), (71, 0.5), (69, 0.5), (65, 0.5), (62, 0.5)]},
    "ark": {"wave": "square", "bpm": 126,
            "notes": [(57, 0.5), (64, 0.5), (69, 0.5), (64, 0.5), (60, 0.5), (67, 0.5), (72, 0.5), (67, 0.5)]},
    "inv": {"wave": "sawtooth", "bpm": 96,
            "notes": [(57, 0.5), (55, 0.5), (53, 0.5), (52, 0.5), (57, 0.5), (55, 0.5), (53, 0.5), (50, 0.5)]},
    "fish": {"once": True, "wave": "triangle", "bpm": 120,
             "notes": [(67, 0.5), (67, 0.5), (69, 0.5), (69, 0.5), (71, 0.5), (71, 0.5), (72, 1),
                       (74, 0.5), (74, 0.5), (72, 0.5), (72, 0.5), (69, 0.5), (69, 0.5), (67, 1),
                       (67, 0.5), (67, 0.5), (69, 0.5), (69, 0.5), (71, 0.5), (71, 0.5), (72, 1),
                       (74, 0.5), (72, 0.5), (71, 0.5), (69, 0.5), (67, 2)]},
    "pac": {"wave": "square", "bpm": 150,
            "notes": [(64, 0.25), (67, 0.25), (72, 0.25), (67, 0.25), (64, 0.25), (67, 0.25), (72, 0.25), (76, 0.25),
                      (62, 0.25), (65, 0.25), (71, 0.25), (65, 0.25), (62, 0.25), (65, 0.25), (71, 0.25), (74, 0.25),
                      (60, 0.25), (64, 0.25), (69, 0.25), (64, 0.25), (60, 0.25), (64, 0.25), (69, 0.25), (72, 0.25),
                      (59, 0.5), (62, 0.5), (64, 0.5), (59, 0.5)]},
}

# cadeaux cachés : trouvés en fouillant (E) aux bons endroits
HIDDEN_GIFTS = [
    {"key": "boudoir", "floor": 0, "pos": (10, 6)},
    {"key": "cour", "floor": 0, "pos": (12, 1)},
    {"key": "cuisine", "floor": 0, "pos": (17, 16)},
    {"key": "bibliotheque", "floor": 1, "pos": (14, 15)},
    {"key": "chambre", "floor": 1, "pos": (10, 15)},
    {"key": "grenier", "floor": 2, "pos": (9, 10)},
]
SEARCH_SPOTS = (
    # RDC
    { "key": "marmite", "floor": 0, "pos": (17, 12), "name": "La marmite de la cuisine",
      "text": "Vous soulevez le couvercle : des choux, des marrons... et un gros nuage de vapeur bien parfumée. Aucun poisson dans la marmite !" },
    { "key": "buffet", "floor": 0, "pos": (9, 16), "name": "Le buffet de la salle à manger",
      "text": "Nappes de fête, bougies, treize couverts supplémentaires... pas le moindre poisson dans le buffet !" },
    { "key": "bottes", "floor": 0, "pos": (13, 8), "name": "Les bottes de l'entrée",
      "text": "Trois paires de bottes enneigées... et une souris qui s'y cache ! Pas le moindre poisson." },
    { "key": "canape", "floor": 0, "pos": (10, 15), "name": "Sous le coussin du canapé",
      "text": "Pièces de monnaie, un ruban doré et beaucoup de poussière... toujours aucun poisson !" },
    { "key": "cageot", "floor": 0, "pos": (9, 3), "name": "Les cageots de la cour",
      "text": "Du bois de chauffage, une pelle et une luge au nez glacé. Dehors, aucun poisson à l'horizon !" },
    { "key": "bonhomme", "floor": 0, "pos": (9, 22), "name": "Le bonhomme de neige",
      "text": "Carotte, chapeau, écharpe... il n'a rien avalé, promis ! Les poissons ne sont pas dans la neige." },
    # 1er étage
    { "key": "lit", "floor": 1, "pos": (9, 7), "name": "Sous le lit de la chambre 2",
      "text": "Un chausson solitaire, un magazine plié et trois moutons de poussière. Aucun poisson sous le lit !" },
    { "key": "malle", "floor": 1, "pos": (9, 12), "name": "La malle de la chambre 4",
      "text": "Vêtements de fête, un vieux lutin et des guirlandes emmêlées... ni nageoires ni écailles !" },
    { "key": "armoire", "floor": 1, "pos": (15, 12), "name": "L'armoire de la bibliothèque",
      "text": "Des romans, des cartes postales et une boule à neige... les poissons ne se cachent pas ici !" },
    { "key": "baignoire", "floor": 1, "pos": (18, 13), "name": "La salle de bain",
      "text": "La baignoire est vide mais encore humide... juste un savon et trois brosses. Pas un poisson !" },
    # grenier
    { "key": "cartons", "floor": 2, "pos": (10, 10), "name": "Les cartons du grenier",
      "text": "Boules de No\u00ebl, guirlandes, un lutin en papier... les poissons ne sont pas dans les cartons !" },
    { "key": "chapeaux", "floor": 2, "pos": (12, 7), "name": "La malle à chapeaux",
      "text": "Un chapeau claque, un bonnet péruvien, un chapeau melon... aucune écaille à l'horizon !" },
    { "key": "coffre", "floor": 2, "pos": (14, 7), "name": "Le coffre à jouets",
      "text": "Sabots de renne, couronne de l'étoile, un vieux train en bois... que des jouets, pas de poissons !" },
)

PAC_MAZE = (
    "###################",
    "#P.......#.......F#",
    "#.##.###.#.###.##.#",
    "#........F........#",
    "#.##.#.#####.#.##.#",
    "#.F..#...#...#....#",
    "####.###.#.###.####",
    "#....#.......#.F..#",
    "#.##.#.#####.#.##.#",
    "#.#........#....#.#",
    "#F#.##.#.C.#.##.#F#",
    "###################",
)
PAC_ROWS = len(PAC_MAZE)
PAC_COLS = len(PAC_MAZE[0])
PAC_CELL = max(18, min((WIDTH - 20) // PAC_COLS, (MG_BOTTOM - 110) // PAC_ROWS))
PAC_SP = PAC_CELL * 2.7 / 28        # vitesse de l'enqueteur-pacman
PAC_CAT_SP = PAC_CELL * 1.8 / 28    # vitesse de Moustache (ralenti v53)
PAC_CAT_ACC = 0.14 * PAC_CELL / 28  # acceleration douce par poisson pris
PAC_BW = PAC_COLS * PAC_CELL
PAC_BH = PAC_ROWS * PAC_CELL
PAC_X0 = (WIDTH - PAC_BW) // 2
PAC_Y0 = max(96, min((MG_BOTTOM - PAC_BH) // 2 - 12, MG_BOTTOM - PAC_BH - 20))


def _pk(keys, *ks):
    """Touche pressee ? marche avec pygame.key.get_pressed() ET un dict (tests)."""
    for k in ks:
        try:
            v = keys[k]
        except (KeyError, IndexError, TypeError):
            continue
        if v:
            return True
    return False


GIFT_COLORS = (((194, 42, 42), (250, 210, 80)), ((46, 90, 138), (230, 90, 90)),
               ((46, 106, 52), (250, 210, 80)), ((138, 58, 138), (232, 213, 160)),
               ((200, 122, 42), (46, 90, 138)), ((190, 120, 230), (250, 210, 80)))

LIGHTS_F = [
    [
        {"pos": (11.5 * TILE, 12.5 * TILE), "r": 130, "warm": 0.9, "speed": 9, "phase": 0},
        {"pos": (9.7 * TILE, 11 * TILE), "r": 80, "warm": 1.0, "speed": 11, "phase": 1.3},
        {"pos": (17 * TILE, 13.5 * TILE), "r": 80, "warm": 0.7, "speed": 7, "phase": 2.1},
        {"pos": (13.5 * TILE, 7 * TILE), "r": 70, "warm": 0.7, "speed": 6, "phase": 0.7},
        {"pos": (17 * TILE, 7.5 * TILE), "r": 60, "warm": 0.5, "speed": 5, "phase": 3.0},
        {"pos": (9.8 * TILE, 7 * TILE), "r": 55, "warm": 0.6, "speed": 6, "phase": 2.6},
        {"pos": (13 * TILE, 2.5 * TILE), "r": 85, "warm": 0.35, "speed": 5, "phase": 1.8},
        {"pos": (23 * TILE, 3 * TILE), "r": 85, "warm": 0.35, "speed": 5, "phase": 4.2},
        {"pos": (13 * TILE, 28.5 * TILE), "r": 80, "warm": 0.3, "speed": 4, "phase": 2.9},
    ],
    [
        {"pos": (9.8 * TILE, 7.5 * TILE), "r": 85, "warm": 0.8, "speed": 7, "phase": 0},
        {"pos": (14 * TILE, 8 * TILE), "r": 90, "warm": 0.65, "speed": 6, "phase": 1.1},
        {"pos": (17.8 * TILE, 7.5 * TILE), "r": 85, "warm": 0.8, "speed": 8, "phase": 2.3},
        {"pos": (10 * TILE, 14 * TILE), "r": 95, "warm": 0.8, "speed": 8, "phase": 0.5},
        {"pos": (14 * TILE, 14 * TILE), "r": 90, "warm": 0.65, "speed": 6, "phase": 3.2},
        {"pos": (17.8 * TILE, 14 * TILE), "r": 85, "warm": 0.8, "speed": 7, "phase": 1.9},
    ],
    [
        {"pos": (10.5 * TILE, 8.5 * TILE), "r": 90, "warm": 0.25, "speed": 5, "phase": 0},
        {"pos": (16 * TILE, 8.5 * TILE), "r": 85, "warm": 0.5, "speed": 8, "phase": 1.4},
        {"pos": (10 * TILE, 15 * TILE), "r": 45, "warm": 0.4, "speed": 7, "phase": 0.9},
        {"pos": (15.5 * TILE, 15 * TILE), "r": 50, "warm": 0.5, "speed": 6, "phase": 3.4},
    ],
]

WINDOW_POS = [
    (0, 9, 5),
    (1, 9, 5), (1, 17, 5), (1, 9, 18), (1, 17, 18),
    (2, 10, 5), (2, 16, 5), (2, 10, 18), (2, 16, 18),
]
LIT_WINDOWS = [
    {"9,5"},
    {"17,5", "9,18"},
    {"16,5", "10,18"},
]

GARLANDS = [
    (0, [(12, 5), (13, 5), (14, 5)]),
    (0, [(9, 9), (10, 9), (11, 9), (12, 9)]),
    (0, [(13, 6), (14, 6)]),
    (1, [(13, 6), (14, 6), (15, 6)]),
    (1, [(9, 11), (10, 11), (11, 11)]),
    (1, [(13, 11), (14, 11), (15, 11)]),
    (2, [(9, 6), (10, 6), (11, 6)]),
    (2, [(14, 6), (15, 6), (16, 6), (17, 6)]),
]

OUTSIDE = {"Jardin", "Cour", "Terrasse"}

_MASK_CACHE = {}


def zone_name_at(floor, tx, ty):
    for (x, y, w, h), name in FLOOR_ZONES[floor]:
        if x <= tx < x + w and y <= ty < y + h:
            return name
    return FLOOR_NAMES[floor]


def is_wall_tile(floor, tx, ty):
    return any(x <= tx < x + w and y <= ty < y + h for (x, y, w, h) in FLOOR_WALLS[floor])


def is_door_tile(floor, tx, ty):
    return (tx, ty) in FLOOR_DOORS[floor]


def room_at(floor, tx, ty):
    """Pièce (rect, nom) contenant la tuile — une pièce à la fois."""
    for (x, y, w, h), name in FLOOR_ZONES[floor]:
        if name == "Toit":
            continue
        if x <= tx < x + w and y <= ty < y + h:
            return (x, y, w, h), name
    return None


def shade(color, f):
    return tuple(max(0, min(255, int(c * f))) for c in color)


# ------------------------------------------------------------------ textures

def snow_tile(surf, x, y, rng):
    surf.fill(shade((223, 230, 239), 0.96 + rng.random() * 0.08), (x, y, TILE, TILE))
    for _ in range(7):
        color = (255, 255, 255) if rng.random() > 0.5 else (178, 193, 214)
        pygame.draw.circle(surf, color,
                           (int(x + rng.random() * TILE), int(y + rng.random() * TILE)), rng.randint(1, 2))
    for _ in range(2):  # cristaux de givre scintillants
        sx, sy = int(x + 5 + rng.random() * 22), int(y + 5 + rng.random() * 22)
        pygame.draw.line(surf, (255, 255, 255), (sx - 2, sy), (sx + 2, sy))
        pygame.draw.line(surf, (255, 255, 255), (sx, sy - 2), (sx, sy + 2))
    surf.fill((200, 210, 228), (x, y + TILE - 5, TILE, 5))  # ombre bleutee du soir

def court_tile(surf, x, y, rng):
    surf.fill(shade((141, 134, 122), 0.94 + rng.random() * 0.12), (x, y, TILE, TILE))
    surf.fill((235, 240, 248), (x, y, TILE, 5))
    if rng.random() > 0.55:  # plaque de neige pietinee
        px, py = int(x + rng.random() * 16), int(y + 8 + rng.random() * 12)
        pygame.draw.ellipse(surf, (222, 229, 240), (px, py, 12, 7))
    for _ in range(7):
        color = (160, 152, 140) if rng.random() > 0.5 else (110, 104, 94)
        pygame.draw.circle(surf, color,
                           (int(x + rng.random() * TILE), int(y + 6 + rng.random() * 24)), rng.randint(1, 2))

def path_tile(surf, x, y, rng):
    surf.fill(shade((154, 144, 128), 0.95 + rng.random() * 0.1), (x, y, TILE, TILE))
    for _ in range(8):
        color = (210, 215, 225) if rng.random() > 0.5 else (120, 112, 100)
        pygame.draw.circle(surf, color, (int(x + 3 + rng.random() * (TILE - 6)), int(y + 3 + rng.random() * (TILE - 6))), rng.randint(1, 2))


def roof_tile(surf, x, y, ty, rng):
    surf.fill(shade((86, 80, 100), 0.92 + rng.random() * 0.16), (x, y, TILE, TILE))
    pygame.draw.line(surf, (20, 18, 28), (x, y + 16), (x + TILE, y + 16))
    off = (ty % 2) * 16
    pygame.draw.line(surf, (20, 18, 28), (x + off, y), (x + off, y + 16))


def wood_tile(surf, x, y, rng, base):
    for i in range(2):  # deux planches par tuile, teintes variees
        px = x + i * 16
        surf.fill(shade(base, 0.88 + rng.random() * 0.24), (px, y, 16, TILE))
        surf.fill(shade(base, 1.10), (px, y, 3, TILE))        # lumiere du bord
        surf.fill(shade(base, 0.80), (px + 13, y, 2, TILE))   # ombre du joint
        surf.fill((24, 12, 4), (px + 15, y, 1, TILE))
        for v in range(2):  # veines du bois
            gy = y + 3 + v * 13 + rng.randint(0, 5)
            pygame.draw.line(surf, (98, 70, 34), (px + 1, gy), (px + 8, gy + 2), 1)
            pygame.draw.line(surf, (98, 70, 34), (px + 8, gy + 2), (px + 15, gy - 1), 1)
    seam = y + 10 + rng.randint(0, 13)  # separation entre longueurs de planches
    pygame.draw.line(surf, (30, 18, 8), (x, seam), (x + TILE, seam))
    if rng.random() > 0.7:  # noeud du bois
        kx, ky = int(x + 4 + rng.random() * 22), int(y + 5 + rng.random() * 20)
        pygame.draw.circle(surf, (40, 22, 8), (kx, ky), 2, 1)
        pygame.draw.circle(surf, (40, 22, 8), (kx, ky), 1)
    surf.fill(shade(base, 1.12), (x, y, TILE, 1))  # reflet doux

def checker_tile(surf, x, y, tx, ty, light, dark):
    for i in range(2):
        for j in range(2):
            px, py = x + i * 16, y + j * 16
            base = light if (tx + ty + i + j) % 2 == 0 else dark
            surf.fill(base, (px, py, 16, 16))
            surf.fill(shade(base, 1.13), (px, py, 16, 3))    # reflet brillant en haut
            surf.fill(shade(base, 0.80), (px, py + 13, 16, 3))  # ombre en bas
            surf.fill(shade(base, 1.08), (px, py, 1, 16))    # arete gauche
            surf.fill(shade(base, 0.85), (px + 15, py, 1, 16))
    pygame.draw.rect(surf, (50, 46, 40), (x, y, TILE, TILE), 1)
    pygame.draw.line(surf, (50, 46, 40), (x + 16, y), (x + 16, y + TILE))
    pygame.draw.line(surf, (50, 46, 40), (x, y + 16), (x + TILE, y + 16))

def stone_tile(surf, x, y, ty, rng):
    surf.fill(shade((95, 94, 104), 0.94 + rng.random() * 0.12), (x, y, TILE, TILE))
    for _ in range(5):  # granit : taches minerales
        color = (110, 109, 120) if rng.random() > 0.5 else (72, 71, 80)
        pygame.draw.circle(surf, color,
                           (int(x + rng.random() * TILE), int(y + rng.random() * TILE)), rng.randint(1, 3))
    surf.fill((118, 117, 128), (x, y, TILE, 2))   # arete claire
    surf.fill((64, 62, 72), (x, y + 14, TILE, 2))  # ombre
    off = (ty % 2) * 16
    pygame.draw.line(surf, (40, 38, 48), (x + (off + 16) % 32, y), (x + (off + 16) % 32, y + 16))
    pygame.draw.line(surf, (40, 38, 48), (x, y + 16), (x + TILE, y + 16))

def wall_tile(surf, x, y, ty, rng):
    surf.fill(shade((90, 85, 96), 0.94 + rng.random() * 0.12), (x, y, TILE, TILE))
    dx, dy = x + 16, y + 9  # damask discret (partie haute)
    pygame.draw.line(surf, (102, 97, 108), (dx, dy - 4), (dx + 4, dy - 1), 1)
    pygame.draw.line(surf, (102, 97, 108), (dx + 4, dy - 1), (dx, dy + 3), 1)
    pygame.draw.line(surf, (102, 97, 108), (dx, dy + 3), (dx - 4, dy - 1), 1)
    pygame.draw.line(surf, (102, 97, 108), (dx - 4, dy - 1), (dx, dy - 4), 1)
    for i in range(0, TILE, 8):
        surf.fill((96, 92, 102), (x + i + ((ty * 3) % 4), y, 2, TILE))
    for _ in range(3):
        color = (100, 96, 106) if rng.random() > 0.5 else (70, 66, 78)
        surf.fill(color, (x + rng.randint(2, TILE - 4), y + rng.randint(2, 14), 2, 2))
    surf.fill((74, 56, 38), (x, y + 18, TILE, TILE - 18))     # boiseries (lambris)
    surf.fill((100, 82, 58), (x, y + 18, TILE, 2))            # moulure haute
    surf.fill((56, 42, 28), (x, y + 20, TILE, 1))
    pygame.draw.rect(surf, (40, 26, 12), (x + 5, y + 23, TILE - 11, 5), 1)  # panneau creuse
    pygame.draw.rect(surf, (51, 39, 26), (x, y + TILE - 4, TILE, 4))        # plinthe
    surf.fill((90, 74, 52), (x, y + TILE - 4, TILE, 1))
    off = ((ty * 2) % 2) * 16
    pygame.draw.line(surf, (34, 32, 42), (x + (off + 16) % 32, y), (x + (off + 16) % 32, y + 18))

def hedge_tile(surf, x, y, rng):
    surf.fill(shade((43, 74, 48), 0.9 + rng.random() * 0.2), (x, y, TILE, TILE))
    surf.fill((235, 240, 248), (x, y, TILE, 7))
    for _ in range(10):
        color = (90, 150, 90) if rng.random() > 0.5 else (12, 32, 18)
        pygame.draw.circle(surf, color, (int(x + rng.random() * TILE), int(y + 6 + rng.random() * (TILE - 6))), rng.randint(2, 4))
    # volume 3/4 : face avant plus sombre, arete claire sous la neige
    surf.fill((28, 49, 32), (x, y + TILE - 9, TILE, 9))
    surf.fill((96, 128, 100), (x, y + TILE - 9, TILE, 1))


def door_tile(surf, x, y, wreath=False):
    surf.fill((93, 67, 38), (x, y, TILE, TILE))
    for i in range(6, TILE, 8):
        pygame.draw.line(surf, (25, 14, 4), (x + i, y), (x + i, y + TILE))
    pygame.draw.rect(surf, (45, 26, 10), (x + 6, y + 4, TILE - 12, 9), 1)   # panneaux
    pygame.draw.rect(surf, (45, 26, 10), (x + 6, y + 19, TILE - 12, 9), 1)
    surf.fill((110, 82, 48), (x + 7, y + 5, TILE - 14, 1))
    surf.fill((110, 82, 48), (x + 7, y + 20, TILE - 14, 1))
    surf.fill((58, 42, 20), (x, y, 3, TILE))
    surf.fill((58, 42, 20), (x + TILE - 3, y, 3, TILE))
    pygame.draw.circle(surf, (202, 160, 74), (x + TILE - 7, y + 16), 2)  # poignee laiton
    if wreath:
        pygame.draw.circle(surf, (46, 106, 52), (x + 16, y + 14), 7, 5)
        pygame.draw.rect(surf, (194, 42, 42), (x + 12, y + 20, 8, 4))
        pygame.draw.rect(surf, (250, 210, 80), (x + 14, y + 12, 4, 4))

def stair_tile(surf, x, y, up):
    surf.fill((78, 58, 36), (x, y, TILE, TILE))
    for i in range(4):
        surf.fill(shade((138, 106, 68), 1 + i * 0.09), (x + 2, y + 4 + i * 7, TILE - 4, 6))
    tri = [(x + 16, y + 7), (x + 10, y + 15), (x + 22, y + 15)] if up else \
          [(x + 16, y + 25), (x + 10, y + 17), (x + 22, y + 17)]
    pygame.draw.polygon(surf, (232, 213, 160), tri)


# ------------------------------------------------------------------ mobilier de Noël

def draw_window(surf, tx, ty, lit):
    x, y = tx * TILE + 5, ty * TILE + 6
    w, h = TILE - 10, TILE - 12
    pygame.draw.rect(surf, (58, 50, 48), (x - 2, y - 2, w + 4, h + 4))
    surf.fill((247, 217, 138) if lit else (28, 36, 56), (x, y, w, h))
    pygame.draw.line(surf, (58, 50, 48), (x + w // 2, y), (x + w // 2, y + h), 2)
    pygame.draw.line(surf, (58, 50, 48), (x, y + h // 2), (x + w, y + h // 2), 2)
    if not lit:
        pygame.draw.line(surf, (200, 220, 245), (x + 2, y + h - 2), (x + w - 6, y + 2))
    pygame.draw.rect(surf, (74, 64, 72), (x - 4, y + h + 2, w + 8, 3))  # appui


def draw_rug(surf, tx, ty, tw, th, color, border):
    rx, ry = tx * TILE + 6, ty * TILE + 6
    rw, rh = tw * TILE - 12, th * TILE - 12
    surf.fill(color, (rx, ry, rw, rh))
    pygame.draw.rect(surf, border, (rx + 4, ry + 4, rw - 8, rh - 8), 2)


def draw_fireplace(surf):
    """Cheminée du RDC : fond ouest de la salle à manger, contre le mur x8."""
    x, y, w, h = 9 * TILE, 10 * TILE + 6, 30, 2 * TILE + 4
    pygame.draw.rect(surf, (30, 28, 38), (x + 4, y + 6, w, h))            # ombre
    pygame.draw.rect(surf, (110, 106, 118), (x, y, w, h))
    for by in range(y + 8, y + h - 6, 8):  # joints de briques décalés
        pygame.draw.line(surf, (80, 76, 88), (x + 2, by), (x + w - 2, by), 1)
        off = 10 if (by // 8) % 2 else 0
        for bx in range(x + 6 + off, x + w - 4, 20):
            pygame.draw.line(surf, (80, 76, 88), (bx, by), (bx, by + 8), 1)
    pygame.draw.rect(surf, (30, 28, 38), (x, y, w, h), 1)
    pygame.draw.rect(surf, (138, 109, 59), (x + w, y - 4, 6, h + 8))      # manteau
    pygame.draw.rect(surf, (20, 16, 12), (x + 8, y + 12, w - 14, h - 24))  # âtre
    pygame.draw.rect(surf, (138, 48, 24), (x + 11, y + h - 18, 13, 5))    # braises
    pygame.draw.rect(surf, (194, 42, 42), (x + w + 1, y + 8, 12, 8))      # chaussette
    pygame.draw.rect(surf, (240, 237, 230), (x + w, y + 6, 14, 4))


def draw_sapin(surf, cx, base_y, h):
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - int(h * 0.3), base_y, int(h * 0.64), 10))
    pygame.draw.rect(surf, (93, 67, 38), (cx - 4, base_y - 10, 8, 12))
    for w, ty in ((h * 0.62, base_y - 10), (h * 0.5, base_y - 10 - h * 0.3), (h * 0.36, base_y - 10 - h * 0.58)):
        pygame.draw.polygon(surf, (30, 90, 48), [
            (cx - w / 2, ty), (cx + w / 2, ty), (cx, ty - h * 0.36)])
    top = base_y - 10 - h * 0.9
    pygame.draw.polygon(surf, (250, 210, 80), [
        (cx, top - 8), (cx + 3, top - 2), (cx + 8, top), (cx + 2, top + 3),
        (cx + 4, top + 9), (cx, top + 5), (cx - 4, top + 9), (cx - 2, top + 3),
        (cx - 8, top), (cx - 3, top - 2)])
    for color, dx, dy in (((230, 90, 90), -10, -16), ((110, 160, 250), 9, -22),
                          ((250, 210, 80), -5, -30), ((190, 120, 230), 6, -38),
                          ((230, 90, 90), -2, -46)):
        pygame.draw.circle(surf, color, (int(cx + dx * h / 90), int(base_y - 12 + dy * h / 90)), 3)


def draw_gift(surf, x, y, w, h, color, ribbon):
    pygame.draw.rect(surf, (0, 0, 0), (x + 2, y + 3, w, h))
    pygame.draw.rect(surf, color, (x, y, w, h))
    pygame.draw.rect(surf, ribbon, (x + w // 2 - 1, y, 3, h))
    pygame.draw.rect(surf, ribbon, (x, y + h // 2 - 1, w, 3))


def draw_snowman(surf, cx, cy):
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - 13, cy + 10, 32, 10))
    pygame.draw.circle(surf, (238, 242, 248), (cx, cy + 5), 11)
    pygame.draw.circle(surf, (238, 242, 248), (cx, cy - 8), 8)
    pygame.draw.circle(surf, (42, 42, 48), (cx - 2, cy - 10), 1)
    pygame.draw.circle(surf, (42, 42, 48), (cx + 2, cy - 10), 1)
    pygame.draw.polygon(surf, (224, 138, 42), [(cx, cy - 8), (cx + 7, cy - 6), (cx, cy - 5)])
    pygame.draw.rect(surf, (138, 48, 48), (cx - 7, cy - 2, 14, 3))
    pygame.draw.rect(surf, (42, 42, 48), (cx - 9, cy - 17, 18, 3))
    pygame.draw.rect(surf, (42, 42, 48), (cx - 6, cy - 24, 12, 8))


def draw_pond(surf, cx, cy):
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - 49, cy - 26, 106, 62))
    pygame.draw.ellipse(surf, (188, 210, 226), (cx - 50, cy - 28, 100, 56))
    pygame.draw.ellipse(surf, (157, 189, 212), (cx - 46, cy - 24, 80, 42))
    pygame.draw.lines(surf, (70, 100, 130), False,
                      [(cx - 30, cy + 6), (cx - 12, cy - 4), (cx + 2, cy + 6), (cx + 20, cy - 8)])
    pygame.draw.ellipse(surf, (58, 106, 138), (cx + 12, cy + 2, 20, 12))   # trou dans la glace
    pygame.draw.ellipse(surf, (232, 242, 250), (cx + 12, cy + 2, 20, 12), 2)


def draw_lantern_post(surf, tx, ty):
    cx, cy = tx * TILE + 16, ty * TILE + 20
    pygame.draw.rect(surf, (0, 0, 0), (cx - 2, cy, 5, 22))
    pygame.draw.rect(surf, (42, 42, 48), (cx - 2, cy - 26, 4, 48))
    pygame.draw.rect(surf, (28, 28, 34), (cx - 6, cy - 34, 12, 12))
    pygame.draw.rect(surf, (240, 200, 96), (cx - 4, cy - 32, 8, 8))
    pygame.draw.rect(surf, (42, 42, 48), (cx - 7, cy - 36, 14, 3))


def draw_table_fete(surf, cx, cy):
    """Table ovale noble : bois sombre, liseres dores, chandelier, 6 chaises."""
    pygame.draw.ellipse(surf, (0, 0, 0), (cx - 71, cy - 28, 162, 78))      # ombre
    pygame.draw.rect(surf, (46, 32, 19), (cx - 7, cy - 6, 14, 30))         # pied
    pygame.draw.ellipse(surf, (36, 26, 16), (cx - 26, cy + 18, 52, 16))
    pygame.draw.ellipse(surf, (74, 48, 24), (cx - 75, cy - 37, 150, 74))   # plateau
    pygame.draw.ellipse(surf, (93, 61, 32), (cx - 71, cy - 39, 142, 66))
    pygame.draw.ellipse(surf, (202, 160, 74), (cx - 74, cy - 36, 148, 72), 2)
    pygame.draw.rect(surf, (106, 31, 36), (cx - 22, cy - 34, 44, 66))      # chemin
    pygame.draw.rect(surf, (84, 24, 28), (cx + 14, cy - 34, 6, 66))
    pygame.draw.rect(surf, (202, 160, 74), (cx - 2, cy - 16, 4, 12))       # chandelier
    pygame.draw.ellipse(surf, (202, 160, 74), (cx - 10, cy - 7, 20, 6))
    for bx, by in ((-8, -18), (0, -22), (8, -18)):
        pygame.draw.rect(surf, (232, 226, 210), (cx + bx - 1, cy + by, 3, 9))
        pygame.draw.rect(surf, (240, 160, 70), (cx + bx - 1, cy + by - 4, 2, 4))
    for dx in (-46, 0, 46):                                                # assiettes
        pygame.draw.ellipse(surf, (240, 237, 230), (cx + dx - 9, cy + 11, 18, 9))
        pygame.draw.ellipse(surf, (202, 160, 74), (cx + dx - 9, cy + 11, 18, 9), 1)
    for dx in (-44, 0, 44):                                                # chaises
        pygame.draw.rect(surf, (58, 42, 22), (cx + dx - 8, cy - 52, 16, 16))
        pygame.draw.rect(surf, (84, 64, 31), (cx + dx - 6, cy - 50, 12, 6))
        pygame.draw.rect(surf, (58, 42, 22), (cx + dx - 8, cy + 34, 16, 16))
        pygame.draw.rect(surf, (84, 64, 31), (cx + dx - 6, cy + 36, 12, 6))


def draw_stove(surf, x, y):
    w, h = 54, 46
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (69, 69, 78), (x, y, w, h))
    pygame.draw.rect(surf, (46, 46, 54), (x + 6, y + 8, w - 12, h - 16))
    pygame.draw.circle(surf, (26, 26, 32), (x + 18, y + 16), 9)
    pygame.draw.circle(surf, (26, 26, 32), (x + 38, y + 16), 9)
    pygame.draw.rect(surf, (58, 58, 68), (x + 10, y - 12, 24, 14))   # marmite
    pygame.draw.rect(surf, (85, 85, 94), (x + 8, y - 14, 28, 4))
    pygame.draw.rect(surf, (200, 200, 208), (x + 30, y - 8, 10, 3))


def draw_counter(surf, x, y, w, h):
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (107, 74, 47), (x, y, w, h))
    pygame.draw.rect(surf, (138, 131, 120), (x, y, w, 8))


def draw_bathtub(surf, x, y):
    w, h = 74, 40
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (232, 236, 240), (x, y, w, h))
    pygame.draw.rect(surf, (157, 189, 212), (x + 6, y + 6, w - 12, h - 14))
    pygame.draw.rect(surf, (255, 255, 255), (x + 10, y + 8, w - 20, 4))


def draw_bed(surf, x, y, w, h, blanket):
    pygame.draw.rect(surf, (45, 40, 50), (x + 5, y + 7, w, h))          # ombre portee
    pygame.draw.rect(surf, (62, 44, 24), (x + 2, y + h - 6, 5, 8))      # pieds
    pygame.draw.rect(surf, (62, 44, 24), (x + w - 7, y + h - 6, 5, 8))
    pygame.draw.rect(surf, (78, 58, 36), (x, y, w, h))                  # cadre
    pygame.draw.rect(surf, (93, 67, 38), (x, y - 6, w, 10))             # tete de lit
    pygame.draw.rect(surf, (110, 84, 56), (x, y - 6, w, 2))
    pygame.draw.rect(surf, (232, 226, 216), (x + 3, y + 3, w - 6, h - 6))   # matelas
    pygame.draw.rect(surf, shade(blanket, 0.88), (x + 3, y + 3, w - 6, 6))
    pygame.draw.rect(surf, blanket, (x + 3, y + int(h * 0.42), w - 6, int(h * 0.53)))
    pygame.draw.rect(surf, shade(blanket, 1.3), (x + 3, y + int(h * 0.42), w - 6, 5))  # revers
    pygame.draw.rect(surf, shade(blanket, 0.8), (x + 3, y + int(h * 0.75), w - 6, 2))  # pli
    pw = min(26, int(w * 0.32))
    pygame.draw.rect(surf, (242, 237, 228), (x + 7, y + 6, pw, 12))     # oreiller
    pygame.draw.rect(surf, (214, 208, 198), (x + 7, y + 16, pw, 2))

def draw_nightstand(surf, x, y):
    pygame.draw.rect(surf, (0, 0, 0), (x + 3, y + 5, 24, 24))
    pygame.draw.rect(surf, (110, 82, 48), (x, y, 24, 24))
    pygame.draw.rect(surf, (93, 67, 38), (x, y + 11, 24, 2))
    pygame.draw.rect(surf, (202, 160, 74), (x + 10, y + 5, 4, 2))


def draw_shelf(surf, x, y, w, h, seed):
    rng = random.Random(seed)
    pygame.draw.rect(surf, (62, 44, 24), (x, y, w, h))
    spine_colors = [(138, 48, 48), (58, 90, 138), (58, 106, 58), (138, 109, 59), (106, 58, 106)]
    if w >= h:
        for row in range(2):
            bx = x + 3
            while bx < x + w - 8:
                bw = int(4 + rng.random() * 4)
                pygame.draw.rect(surf, spine_colors[rng.randrange(5)], (bx, int(y + 4 + row * (h / 2)), bw, int(h / 2 - 8)))
                bx += bw + 2
    else:
        for col in range(2):
            by = y + 3
            while by < y + h - 8:
                bh = int(4 + rng.random() * 4)
                pygame.draw.rect(surf, spine_colors[rng.randrange(5)], (int(x + 4 + col * (w / 2)), by, int(w / 2 - 8), bh))
                by += bh + 2
    pygame.draw.rect(surf, (42, 28, 14), (x, y, w, h), 2)


def draw_desk(surf, x, y, w, h):
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, w, h))
    pygame.draw.rect(surf, (93, 67, 38), (x, y, w, h))
    pygame.draw.rect(surf, (110, 82, 48), (x + 3, y + 3, w - 6, h - 6))
    pygame.draw.rect(surf, (232, 226, 210), (x + 10, y + 9, w - 26, h - 16))


def draw_armchair(surf, x, y):
    pygame.draw.rect(surf, (0, 0, 0), (x + 4, y + 6, 30, 30))
    pygame.draw.rect(surf, (110, 42, 48), (x, y, 30, 30))
    pygame.draw.rect(surf, (143, 58, 62), (x + 4, y + 6, 22, 20))


def draw_couch(surf, x, y):
    pygame.draw.rect(surf, (45, 40, 50), (x + 4, y + 6, 26, 80))        # ombre portee
    pygame.draw.rect(surf, (106, 36, 40), (x, y, 26, 80))               # caisse
    for i in range(26):  # modele du tissu
        f = 1.0 - 0.22 * (i / 26.0)
        pygame.draw.line(surf, shade((118, 42, 46), f), (x + i, y), (x + i, y + 80))
    pygame.draw.rect(surf, (143, 58, 62), (x + 5, y + 8, 16, 30))       # coussins
    pygame.draw.rect(surf, (143, 58, 62), (x + 5, y + 44, 16, 30))
    pygame.draw.rect(surf, (86, 28, 32), (x + 5, y + 39, 16, 3))
    pygame.draw.rect(surf, (94, 30, 34), (x, y, 5, 80))                 # accoudoirs
    pygame.draw.rect(surf, (94, 30, 34), (x + 21, y, 5, 80))
    pygame.draw.rect(surf, (46, 90, 52), (x + 6, y + 18, 14, 8))        # plaid

def draw_boxes(surf, tx, ty, seed):
    rng = random.Random(seed)
    x, y, dy = tx * TILE + 3, ty * TILE + 6, 0
    for w, h in ((24, 18), (18, 14), (14, 12)):
        pygame.draw.rect(surf, shade((160, 128, 80), 0.9 + rng.random() * 0.2), (x, y + dy, w, h))
        pygame.draw.line(surf, (180, 160, 120), (x, y + dy + h // 2), (x + w, y + dy + h // 2))
        dy += h + 2


def draw_toys(surf, tx, ty, seed):
    rng = random.Random(seed)
    cols = [(230, 90, 90), (110, 160, 250), (250, 210, 80), (120, 220, 120), (190, 120, 230)]
    for i in range(5):
        x, y = tx * TILE + 6 + (i % 3) * 9, ty * TILE + 8 + (i // 3) * 10
        if rng.random() > 0.5:
            pygame.draw.circle(surf, cols[i], (x + 4, y + 4), 4)
        else:
            pygame.draw.rect(surf, cols[i], (x, y, 8, 8))


def draw_aquarium_empty(surf, cx, cy):
    pygame.draw.rect(surf, (93, 67, 38), (cx - 24, cy + 8, 48, 8))
    pygame.draw.rect(surf, (190, 225, 240), (cx - 22, cy - 16, 44, 24), 2)
    pygame.draw.line(surf, (138, 176, 192), (cx, cy - 16), (cx, cy + 8))


def draw_aquarium_big(surf, cx, cy):
    pygame.draw.rect(surf, (93, 67, 38), (cx - 30, cy + 16, 60, 8))
    pygame.draw.rect(surf, (150, 200, 220), (cx - 28, cy - 20, 56, 36))
    pygame.draw.rect(surf, (190, 225, 240), (cx - 28, cy - 20, 56, 10))
    pygame.draw.rect(surf, (160, 138, 90), (cx - 28, cy + 8, 56, 8))   # gravier
    pygame.draw.rect(surf, (46, 106, 52), (cx - 20, cy - 6, 4, 14))    # algues
    pygame.draw.rect(surf, (46, 106, 52), (cx + 14, cy - 10, 4, 18))
    pygame.draw.rect(surf, (188, 216, 232), (cx - 28, cy - 20, 56, 36), 2)


def draw_hidden_table(surf, cx, cy):
    """La grande table du grenier : le vieil aquarium est caché dessous !"""
    pygame.draw.ellipse(surf, (36, 30, 26), (cx - 42, cy + 28, 84, 10))
    pygame.draw.rect(surf, (93, 67, 38), (cx - 32, cy + 2, 7, 30))   # pieds
    pygame.draw.rect(surf, (93, 67, 38), (cx + 25, cy + 2, 7, 30))
    pygame.draw.rect(surf, (122, 42, 42), (cx - 42, cy - 12, 84, 12))  # nappe
    pygame.draw.rect(surf, (143, 53, 53), (cx - 42, cy - 12, 84, 4))
    for dx in (-28, -8, 14, 30):  # motifs dorés
        pygame.draw.rect(surf, (250, 210, 80), (cx + dx, cy - 9, 5, 3))
    pygame.draw.rect(surf, (74, 52, 32), (cx - 40, cy, 80, 4))     # dessous
    pygame.draw.rect(surf, (122, 42, 42), (cx - 42, cy + 4, 8, 12))  # nappe courte
    pygame.draw.rect(surf, (122, 42, 42), (cx + 34, cy + 4, 8, 12))


def draw_painting(surf, tx, ty, seed):
    rng = random.Random(seed)
    x, y = tx * TILE + 5, ty * TILE + 8
    pygame.draw.rect(surf, (202, 160, 74), (x - 2, y - 2, 26, 20))
    pygame.draw.rect(surf, (42, 36, 24), (x, y, 22, 16))
    pygame.draw.rect(surf, (58, 90, 106) if rng.random() > 0.5 else (90, 58, 42), (x + 2, y + 2, 18, 10))


def draw_wreath(surf, tx, ty):
    cx, cy = tx * TILE + 16, ty * TILE + 14
    pygame.draw.circle(surf, (46, 106, 52), (cx, cy), 9, 6)
    pygame.draw.rect(surf, (194, 42, 42), (cx - 5, cy + 6, 10, 5))
    for dx, dy in ((-6, -4), (5, -5), (0, -9), (-7, 3), (7, 3)):
        pygame.draw.circle(surf, (230, 90, 90), (cx + dx, cy + dy), 2)


def draw_roof_beams(surf):
    for ty in (6.6, 16.4):
        pygame.draw.line(surf, (40, 30, 20), (9 * TILE, int(ty * TILE)), (19 * TILE, int(ty * TILE)), 5)
    for tx in (9.5, 13.5, 17.5):
        pygame.draw.line(surf, (40, 30, 20), (int(tx * TILE), int(6.7 * TILE)), (int(tx * TILE) + 20, int(16.3 * TILE)), 3)


def draw_garland_static(surf, pts):
    for i in range(len(pts) - 1):
        (x1, y1), (x2, y2) = pts[i], pts[i + 1]
        ax, ay = x1 * TILE + 16, y1 * TILE + 10
        bx, by = x2 * TILE + 16, y2 * TILE + 10
        mx, my = (ax + bx) // 2, (ay + by) // 2 + 6
        pygame.draw.line(surf, (60, 50, 30), (ax, ay), (mx, my))
        pygame.draw.line(surf, (60, 50, 30), (mx, my), (bx, by))
        pygame.draw.circle(surf, BULB_COLORS[i % 4], (mx, my), 3)
    lx, ly = pts[-1]
    pygame.draw.circle(surf, BULB_COLORS[len(pts) % 4], (lx * TILE + 16, ly * TILE + 10), 3)


# ------------------------------------------------------------------ fond pré-rendu

def open_door_tile(surf, x, y):
    """Ouverture beante (etage des chambres) : chambranle bois, seuil, battant ouvert."""
    surf.fill((107, 74, 47), (x, y, TILE, TILE))
    pygame.draw.rect(surf, (60, 42, 26), (x, y + 2, TILE, 3))
    pygame.draw.rect(surf, (138, 109, 59), (x + 2, y + TILE - 9, TILE - 4, 5))
    pygame.draw.rect(surf, (93, 67, 38), (x, y, 6, TILE))
    pygame.draw.rect(surf, (93, 67, 38), (x + TILE - 6, y, 6, TILE))
    pygame.draw.rect(surf, (74, 56, 38), (x + 6, y, 2, TILE))
    pygame.draw.rect(surf, (74, 56, 38), (x + TILE - 8, y, 2, TILE))
    pygame.draw.rect(surf, (122, 92, 56), (x + 7, y + 4, 5, TILE - 10))
    pygame.draw.rect(surf, (200, 168, 106), (x + 8, y + 14, 3, 3))


def _mix(a, b, t):
    """Interpolation lineaire entre deux couleurs RGB."""
    t = max(0.0, min(1.0, t))
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def wall_tile_for(surf, f, tx, ty, rng):
    """Tuile de mur vue de plongee : facade nord en briques rouges, facade sud
    en enduit blanc, cloisons interieures FINES (16 px) peintes blanc/beige."""
    x, y = tx * TILE, ty * TILE
    if f == 0 and ty == 0:  # côté rue
        rue_tile(surf, x, y, rng)
        return
    if tx in (0, MAP_W - 1) or ty == MAP_H - 1:
        hedge_tile(surf, x, y, rng)
        return
    facade_n = ty == 5
    facade_s = ty == 18
    interior = not facade_n and not facade_s and 6 <= ty <= 17 and 9 <= tx <= 18
    if interior:
        # cloison interieure FINE (16 px) : dalle centree ; les bandes de sol
        # des pieces voisines sont ajoutees en fin de build_background
        tmp = pygame.Surface((TILE, TILE))
        roof_tile(tmp, 0, 0, ty, rng)
        tint = pygame.Surface((TILE, TILE), pygame.SRCALPHA)
        tint.fill((240, 232, 216, 128))
        tmp.blit(tint, (0, 0))
        surf.blit(tmp, (x + 8, y), (8, 0, 16, TILE))
        pygame.draw.rect(surf, (235, 228, 214), (x + 8, y, 2, TILE))   # arete claire
        pygame.draw.rect(surf, (120, 108, 92), (x + 22, y, 2, TILE))   # arete sombre
        return
    roof_tile(surf, x, y, ty, rng)
    if facade_n:   # facade nord cote rue : briques rouges
        brick = pygame.Surface((TILE, TILE), pygame.SRCALPHA)
        brick.fill((150, 62, 42, 140))
        surf.blit(brick, (x, y))
        for yy in range(y + 8, y + TILE, 8):
            pygame.draw.line(surf, (240, 228, 214), (x, yy), (x + TILE, yy))
    elif facade_s:  # facade sud : enduit blanc
        white = pygame.Surface((TILE, TILE), pygame.SRCALPHA)
        white.fill((242, 237, 226, 184))
        surf.blit(white, (x, y))
        pygame.draw.rect(surf, (150, 140, 122), (x, y + TILE - 3, TILE, 3))
    if tx + 1 < MAP_W and not is_wall_tile(f, tx + 1, ty):
        pygame.draw.rect(surf, (104, 98, 114), (x + TILE - 3, y, 3, TILE))
    if tx - 1 >= 0 and not is_wall_tile(f, tx - 1, ty):
        pygame.draw.rect(surf, (30, 28, 38), (x, y, 3, TILE))


def wall_face_tile(surf, f, tx, ty, rng):
    """VRAI 3/4 : le mur SE DRESSE (52 px au-dessus de sa tuile). Facade nord
    en briques rouges, facade sud en enduit blanc, cloisons interieures FINES
    (16 px) peintes blanc/beige. Dessine sur la couche FACES, PAR-DESSUS les
    personnages, avec transparence : le mur depasse vraiment et on voit
    l'enqueteur derriere."""
    x, y = tx * TILE, ty * TILE
    h = 52
    top = y + TILE - h
    facade_n = ty == 5
    facade_s = ty == 18
    w = TILE if (facade_n or facade_s) else 16
    x0 = x if (facade_n or facade_s) else x + 8
    if facade_n:
        c_top, c_mid, c_bot = (163, 74, 52), (147, 65, 46), (131, 56, 42)
    elif facade_s:
        c_top, c_mid, c_bot = (244, 239, 228), (236, 230, 216), (220, 212, 196)
    else:
        c_top, c_mid, c_bot = (240, 234, 221), (231, 224, 209), (215, 206, 189)
    for i in range(h):  # degrade
        frac = i / h
        if frac < 0.5:
            col = _mix(c_top, c_mid, frac * 2)
        else:
            col = _mix(c_mid, c_bot, (frac - 0.5) * 2)
        pygame.draw.line(surf, col, (x0, top + i), (x0 + w, top + i))
    if facade_n:
        # briques rouges : joints clairs horizontaux + alternance verticale
        for yy in range(top + 8, y + TILE, 8):
            pygame.draw.line(surf, (240, 228, 214), (x0, yy), (x0 + w, yy))
        r = 0
        yy = top
        while yy < y + TILE:
            off = 8 if r % 2 else 16
            xx = x0 + off
            while xx < x0 + w:
                pygame.draw.line(surf, (240, 228, 214),
                                 (xx, yy), (xx, min(yy + 8, y + TILE)))
                xx += 16
            yy += 8
            r += 1
        edge = pygame.Surface((w, h), pygame.SRCALPHA)
        edge.fill((255, 235, 220, 40), (0, 0, 2, h))
        edge.fill((70, 22, 12, 75), (w - 2, 0, 2, h))
        surf.blit(edge, (x0, top))
    else:
        # enduit / peinture : modelé doux + plinthe beige foncee
        edge = pygame.Surface((w, h), pygame.SRCALPHA)
        edge.fill((255, 255, 255, 100), (0, 0, 2, h))
        edge.fill((110, 98, 80, 50), (w - 2, 0, 2, h))
        surf.blit(edge, (x0, top))
        pygame.draw.rect(surf, (198, 187, 164), (x0, y + TILE - 4, w, 4))  # plinthe
        pygame.draw.rect(surf, (255, 255, 255), (x0, y + TILE - 4, w, 1))
    pygame.draw.rect(surf, shade((86, 80, 100), 0.94 + rng.random() * 0.12),
                     (x0, top - 12, w, 12))               # dalle de pierre
    pygame.draw.rect(surf, (128, 120, 140), (x0, top - 12, w, 2))  # arete lumineuse
    pygame.draw.rect(surf, (48, 44, 58), (x0, top - 2, w, 2))      # seam
    sh = pygame.Surface((w, 18), pygame.SRCALPHA)  # ombre sur le sol derriere
    for i in range(18):
        pygame.draw.line(sh, (8, 6, 16, int(115 * (1 - i / 18))), (0, i), (w, i))
    surf.blit(sh, (x0, top - 30))


def draw_piano(surf, x, y):
    """Piano droit noir poli contre le mur x15 (clavier vers l'ouest)."""
    pygame.draw.rect(surf, (0, 0, 0), (x + 5, y + 6, 22, 64))           # ombre
    pygame.draw.rect(surf, (20, 17, 16), (x, y, 22, 64))                # laque noire
    pygame.draw.rect(surf, (34, 29, 26), (x + 2, y + 2, 18, 60))
    pygame.draw.rect(surf, (202, 160, 74), (x + 1, y + 1, 20, 62), 1)   # liseres dores
    pygame.draw.line(surf, (202, 160, 74), (x + 1, y + 22), (x + 21, y + 22), 1)
    pygame.draw.rect(surf, (240, 236, 224), (x + 1, y + 24, 7, 36))     # clavier vertical
    for k in range(8):
        pygame.draw.rect(surf, (26, 26, 26), (x + 1, y + 27 + int(k * 4.5), 7, 2))
    pygame.draw.rect(surf, (202, 160, 74), (x + 2, y + 64, 4, 5))       # pieds
    pygame.draw.rect(surf, (202, 160, 74), (x + 16, y + 64, 4, 5))
    pygame.draw.rect(surf, (232, 226, 210), (x + 9, y - 6, 12, 9))      # partition
    pygame.draw.rect(surf, (138, 106, 42), (x + 9, y - 6, 12, 9), 1)


def draw_chess(surf, x, y):
    """Jeu d'echecs de Jean (il joue seul contre lui-meme)."""
    pygame.draw.rect(surf, (122, 82, 48), (x, y, 26, 18))
    pygame.draw.rect(surf, (93, 58, 32), (x, y, 26, 3))
    for i in range(4):
        for j in range(4):
            col = (232, 220, 192) if (i + j) % 2 else (106, 74, 42)
            pygame.draw.rect(surf, col, (x + 3 + i * 5, y + 4 + j * 3, 5, 3))
    for qx, qy in ((5, 6), (10, 6), (15, 7), (8, 10)):
        pygame.draw.circle(surf, (240, 234, 216), (x + qx, y + qy), 1)
    for qx, qy in ((20, 6), (13, 9), (17, 11)):
        pygame.draw.circle(surf, (42, 42, 48), (x + qx, y + qy), 1)


_NOTE_FONT = [None]


def _note_font():
    if _NOTE_FONT[0] is None:
        _NOTE_FONT[0] = pygame.font.SysFont("monospace", 10, bold=True)
    return _NOTE_FONT[0]


def _draw_note(surf, x, y, r, col):
    pygame.draw.ellipse(surf, col, (int(x - r), int(y - r * 0.7), int(2 * r), int(1.4 * r)))
    pygame.draw.line(surf, col, (int(x + r - 1), int(y - r * 2.6)), (int(x + r - 1), int(y + 0.3 * r)))
    pygame.draw.line(surf, col, (int(x + r - 1), int(y - r * 2.6)), (int(x + r + 3), int(y - r * 1.8)))


def draw_sing_notes(surf, cx, cy, t):
    """Agathe chante : bulle lalalala + notes de musique qui defilent."""
    tsec = t / 1000
    txt = "lalala~" if int(tsec * 2) % 2 else "lalalala"
    lbl = _note_font().render(txt, True, (90, 42, 90))
    bx, by = int(cx) + 8, int(cy) - 36
    pygame.draw.rect(surf, (245, 245, 250), (bx, by, lbl.get_width() + 8, 13), border_radius=5)
    pygame.draw.polygon(surf, (245, 245, 250), [(bx + 4, by + 13), (bx + 1, by + 18), (bx + 9, by + 13)])
    surf.blit(lbl, (bx + 4, by + 1))
    for i in range(3):
        pr = (tsec * 0.6 + i / 3) % 1
        ny = cy - 26 - pr * 22
        nx = cx + 14 + math.sin((pr + i) * 6) * 5
        col = (int(140 + 100 * pr), int(70 + 90 * pr), int(140 + 60 * pr))
        _draw_note(surf, nx, ny, 3, col)


def suspect_pos(s, tsec):
    """Position d'un suspect (Martin fait la ronde : va-et-vient deterministe)."""
    if s.get("patrol"):
        return (s["pos"][0], s["pos"][1] + math.sin(tsec * 0.7) * 0.9)
    return s["pos"]


# --- v39 : extérieur (rue au nord, terrasse et jardin au sud) -------------

def rue_tile(surf, x, y, rng):
    """Asphalte de la rue (côté nord) avec plaques de neige."""
    pygame.draw.rect(surf, shade((60, 60, 68), 0.95 + rng.random() * 0.1), (x, y, TILE, TILE))
    pygame.draw.rect(surf, (16, 16, 20), (x, y, TILE, TILE), 1)
    for _ in range(5):
        r = 1 + rng.random() * 2.4
        pygame.draw.circle(surf, (238, 243, 250),
                           (int(x + rng.random() * TILE), int(y + rng.random() * TILE)), int(r))


def terrasse_tile(surf, x, y, rng):
    """Lames de bois exotique (terrasse sud)."""
    tone = 0.92 + rng.random() * 0.16
    pygame.draw.rect(surf, shade((110, 74, 44), tone), (x, y, TILE, TILE))
    pygame.draw.rect(surf, shade((84, 55, 30), tone), (x, y + 14, TILE, 3))
    pygame.draw.rect(surf, shade((110, 74, 44), min(1.35, tone * 1.14)), (x, y, TILE, 2))
    if rng.random() > 0.72:
        cx, cy = int(x + 6 + rng.random() * 20), int(y + 6 + rng.random() * 20)
        pygame.draw.ellipse(surf, (242, 248, 255),
                            (cx, cy, int(8 + rng.random() * 10), int(4 + rng.random() * 6)))


def jardin_tile(surf, x, y, rng):
    """Herbe sous la neige : brins qui dépassent du manteau blanc."""
    snow_tile(surf, x, y, rng)
    for _ in range(3):
        gx, gy = int(x + 4 + rng.random() * (TILE - 8)), int(y + 8 + rng.random() * (TILE - 14))
        pygame.draw.line(surf, (96, 128, 74), (gx, gy + 4), (gx + 1, gy))
        pygame.draw.line(surf, (96, 128, 74), (gx + 3, gy + 5), (gx + 4, gy + 1))


def draw_shrub(surf, x, y):
    """Joli petit arbuste sous la neige (jardin sud)."""
    pygame.draw.ellipse(surf, (30, 30, 40), (x, y + 10, 18, 6))
    pygame.draw.circle(surf, (46, 90, 52), (x + 9, y + 7), 7)
    pygame.draw.circle(surf, (46, 90, 52), (x + 4, y + 10), 5)
    pygame.draw.circle(surf, (46, 90, 52), (x + 14, y + 10), 5)
    pygame.draw.circle(surf, (242, 248, 255), (x + 9, y + 3), 5)


def draw_ping_pong(surf, cx, cy):
    """Table de ping-pong de la cour (côté rue)."""
    pygame.draw.rect(surf, (30, 30, 40), (cx - 26, cy - 10, 56, 30))
    pygame.draw.rect(surf, (93, 67, 38), (cx - 27, cy + 8, 5, 10))
    pygame.draw.rect(surf, (93, 67, 38), (cx + 22, cy + 8, 5, 10))
    pygame.draw.rect(surf, (46, 106, 58), (cx - 30, cy - 16, 60, 26))
    pygame.draw.rect(surf, (63, 138, 76), (cx - 30, cy - 16, 60, 4))
    pygame.draw.rect(surf, (232, 226, 210), (cx - 2, cy - 24, 4, 14))
    pygame.draw.circle(surf, (194, 42, 42), (int(cx - 38), int(cy + 6)), 4)
    pygame.draw.circle(surf, (110, 160, 250), (int(cx + 38), int(cy + 4)), 4)


def draw_wood_pile(surf, x, y):
    """Tas de bûches (cour, côté rue)."""
    for r in range(3):
        for i in range(4 - r):
            bx, by = int(x + i * 11 + r * 5.5), y + 16 - r * 7
            pygame.draw.circle(surf, (138, 98, 56), (bx + 5, by), 5)
            pygame.draw.circle(surf, (200, 168, 106), (bx + 5, by), 3)
            pygame.draw.circle(surf, (106, 74, 40), (bx + 5, by), 1)
    pygame.draw.rect(surf, (242, 248, 255), (x + 2, y - 4, 34, 3))


def draw_bay_window(surf, tx, ty, lit):
    """Grande baie vitree de 2 tuiles (facade sud) : traversee vers la terrasse."""
    x, y = tx * TILE, ty * TILE
    w = TILE * 2
    pygame.draw.rect(surf, (74, 56, 38), (x + 1, y - 2, w - 2, TILE - 6))
    pygame.draw.rect(surf, (250, 222, 150) if lit else (150, 190, 230),
                     (x + 4, y + 1, w - 8, TILE - 12))
    pygame.draw.line(surf, (30, 24, 16), (x + w // 3, y + 1), (x + w // 3, y + TILE - 11), 2)
    pygame.draw.line(surf, (30, 24, 16), (x + 2 * w // 3, y + 1), (x + 2 * w // 3, y + TILE - 11), 2)
    pygame.draw.line(surf, (30, 24, 16), (x + 4, y + (TILE - 10) // 2),
                     (x + w - 4, y + (TILE - 10) // 2), 2)
    pygame.draw.polygon(surf, (200, 220, 240), [(x + 8, y + TILE - 12), (x + 20, y + 1),
                                                (x + 27, y + 1), (x + 15, y + TILE - 12)])
    pygame.draw.rect(surf, (51, 39, 26), (x - 1, y + TILE - 8, w + 2, 4))
    pygame.draw.rect(surf, (93, 67, 38), (x + 3, y + TILE - 9, w - 6, 3))  # seuil


def floor_tile(surf, f, tx, ty, rng):
    x, y = tx * TILE, ty * TILE
    # portes AVANT le test mur : les tuiles-portes sont contenues dans les
    # rects de murs. Portes interieures = ouvertures beantes ; la porte
    # d'entree (nord) garde sa couronne, la porte du garage sa feuille,
    # l'embrasure de la cuisine est une ouverture sans porte.
    if is_door_tile(f, tx, ty):
        if f == 0 and (tx, ty) == (13, 5):
            door_tile(surf, x, y, wreath=True)
        elif f == 0 and (tx, ty) == (15, 7):
            door_tile(surf, x, y, wreath=False)
        else:
            open_door_tile(surf, x, y)
    elif is_wall_tile(f, tx, ty):
        wall_tile_for(surf, f, tx, ty, rng)
    elif (tx, ty) == STAIR_UP:
        stair_tile(surf, x, y, True)
    elif (tx, ty) == STAIR_DOWN:
        stair_tile(surf, x, y, False)
    else:
        name = zone_name_at(f, tx, ty)
        if name == "Rue":
            rue_tile(surf, x, y, rng)
        elif name == "Cour":
            court_tile(surf, x, y, rng)
        elif name == "Terrasse":
            terrasse_tile(surf, x, y, rng)
        elif name == "Jardin":
            jardin_tile(surf, x, y, rng)
        elif name == "Toit":
            roof_tile(surf, x, y, ty, rng)
        elif name == "Cuisine":
            checker_tile(surf, x, y, tx, ty, (138, 131, 120), (110, 104, 94))
        elif name == "Salle de bain":
            checker_tile(surf, x, y, tx, ty, (207, 216, 221), (174, 188, 196))
        elif name in ("Palier", "Hall", "Escalier", "Garage"):
            stone_tile(surf, x, y, ty, rng)
        elif name in ("Grenier", "Salle de jeux"):
            wood_tile(surf, x, y, rng, (90, 68, 40))
        else:
            wood_tile(surf, x, y, rng, (107, 74, 47))


def build_background(f):
    bg = pygame.Surface((WIDTH, WORLD_H))
    bw = pygame.Surface((WIDTH, WORLD_H), pygame.SRCALPHA)  # couche MURS (compositee translucide)
    bf = pygame.Surface((WIDTH, WORLD_H), pygame.SRCALPHA)  # couche FACES : murs HAUTS (par-dessus les personnages)
    rng = random.Random(20241201 + f * 77)
    rngW = random.Random(20241201 + f * 77 + 999)
    rngF = random.Random(20241201 + f * 77 + 555)
    for ty in range(MAP_H):
        for tx in range(MAP_W):
            if is_wall_tile(f, tx, ty) and not is_door_tile(f, tx, ty):
                if ty + 1 < MAP_H and not is_wall_tile(f, tx, ty + 1):
                    wall_face_tile(bf, f, tx, ty, rngF)
                else:
                    wall_tile_for(bw, f, tx, ty, rngW)
            else:
                floor_tile(bg, f, tx, ty, rng)

    # cloisons fines (16 px) : le sol des pieces voisines continue dans les
    # bandes laterales (copie depuis la couche de base, deja dessinee)
    for ty in range(MAP_H):
        for tx in range(MAP_W):
            if not is_wall_tile(f, tx, ty) or is_door_tile(f, tx, ty):
                continue
            if ty in (5, 18) or not (6 <= ty <= 17 and 9 <= tx <= 18):
                continue
            x, y = tx * TILE, ty * TILE
            for dx, dy, bx, by, bwid, bhei in (
                    (1, 0, x + 24, y, 8, TILE), (-1, 0, x, y, 8, TILE),
                    (0, 1, x, y + 24, TILE, 8), (0, -1, x, y, TILE, 8)):
                nx, ny = tx + dx, ty + dy
                if not (0 <= nx < MAP_W and 0 <= ny < MAP_H):
                    continue
                if is_wall_tile(f, nx, ny) and not is_door_tile(f, nx, ny):
                    continue
                sxp = nx * TILE + (24 if dx == -1 else 0)
                syp = ny * TILE + (24 if dy == -1 else 0)
                bw.blit(bg, (bx, by), (sxp, syp, bwid, bhei))

    # occlusion ambiante : ombre douce au pied des murs (profondeur)
    ao_v = pygame.Surface((TILE, 16), pygame.SRCALPHA)
    for i in range(16):
        pygame.draw.line(ao_v, (8, 6, 16, int(110 * (1 - i / 16))), (0, i), (TILE, i))
    ao_h = pygame.Surface((12, TILE), pygame.SRCALPHA)
    for i in range(12):
        pygame.draw.line(ao_h, (8, 6, 16, int(95 * (1 - i / 12))), (i, 0), (i, TILE))
    for ty in range(MAP_H):
        for tx in range(MAP_W):
            if is_wall_tile(f, tx, ty):
                continue
            if is_wall_tile(f, tx, ty - 1):
                bg.blit(ao_v, (tx * TILE, ty * TILE))
            if is_wall_tile(f, tx - 1, ty):
                bg.blit(ao_h, (tx * TILE, ty * TILE))

    for wf, tx, ty in WINDOW_POS:
        if wf == f:
            draw_window(bf, tx, ty, (str(tx), str(ty)) in LIT_WINDOWS[f])

    for gf, pts in GARLANDS:
        if gf == f:
            draw_garland_static(bg, pts)

    if f == 0:
        # --- extérieur : rue au nord, cour, terrasse et jardin au sud ---
        # allée déneigée : de la cour à la porte d'entrée
        for tx, ty in ((13, 2), (13, 3), (13, 4)):
            path_tile(bg, tx * TILE, ty * TILE, rng)
        # cour (entre la rue et la maison) : ping-pong, bois, lampadaires, sapin
        draw_ping_pong(bg, int(17.2 * TILE), int(2.7 * TILE))
        draw_wood_pile(bg, int(9.2 * TILE), int(1.7 * TILE))
        draw_lantern_post(bg, 8, 3)
        draw_lantern_post(bg, 19, 3)
        draw_sapin(bg, int(10.2 * TILE), int(4.4 * TILE), 66)
        draw_gift(bg, int(11.4 * TILE), 4 * TILE, 16, 12, (58, 90, 138), (230, 90, 90))
        # terrasse + jardin (sud) : étang, arbustes sous la neige, sapins, bonhomme
        draw_pond(bg, 11 * TILE + 16, 25 * TILE + 16)
        draw_sapin(bg, int(18.4 * TILE), int(22.6 * TILE), 70)
        draw_sapin(bg, int(9 * TILE), int(30.5 * TILE), 76)
        draw_snowman(bg, 16 * TILE + 6, 28 * TILE)
        draw_shrub(bg, int(9 * TILE), int(27 * TILE))
        draw_shrub(bg, int(17.5 * TILE), int(24.5 * TILE))
        draw_shrub(bg, int(10.5 * TILE), int(30.5 * TILE))
        draw_shrub(bg, int(15 * TILE), int(31 * TILE))
        draw_shrub(bg, int(12.5 * TILE), int(22.5 * TILE))
        draw_shrub(bg, int(17 * TILE), int(29.5 * TILE))
        draw_lantern_post(bg, 13, 31)
        draw_gift(bg, int(9.4 * TILE), int(31.5 * TILE), 20, 14, (58, 90, 138), (250, 210, 80))

        # --- rez-de-chaussée ---
        # boudoir (nord-ouest, ouvert sur la salle à manger) : canapé, fauteuil
        draw_couch(bg, int(9.15 * TILE), int(6.1 * TILE))
        draw_armchair(bg, int(9.6 * TILE), int(7.3 * TILE))
        draw_painting(bf, 10, 5, 41)
        # garage (nord-est) : cartons, établi, chaudière, vélo, haltères
        draw_boxes(bg, 17, 6, 71)
        draw_counter(bg, int(16.2 * TILE), int(7.6 * TILE), 50, 20)
        pygame.draw.rect(bg, (138, 48, 48), (int(18.2 * TILE), int(6.3 * TILE), 22, 30))
        pygame.draw.rect(bg, (200, 200, 208), (int(18.5 * TILE), int(6.2 * TILE), 4, 8))
        pygame.draw.rect(bg, (200, 200, 208), (int(19.4 * TILE), int(6.2 * TILE), 4, 8))
        pygame.draw.circle(bg, (58, 74, 90), (int(16.6 * TILE), int(8.6 * TILE)), 7, 2)
        pygame.draw.circle(bg, (58, 74, 90), (int(17.4 * TILE), int(8.6 * TILE)), 7, 2)
        pygame.draw.lines(bg, (58, 74, 90), False,
                          [(int(16.6 * TILE), int(8.6 * TILE)), (int(16.9 * TILE), int(8.1 * TILE)),
                           (int(17.4 * TILE), int(8.6 * TILE)), (int(16.6 * TILE), int(8.6 * TILE))], 2)
        pygame.draw.rect(bg, (42, 42, 48), (int(17.9 * TILE), int(8.2 * TILE), 26, 3))
        pygame.draw.rect(bg, (58, 58, 68), (int(17.8 * TILE), int(7.9 * TILE), 5, 9))
        pygame.draw.rect(bg, (58, 58, 68), (int(18.6 * TILE), int(7.9 * TILE), 5, 9))
        # hall : tapis + console + couronne sur la porte d'entrée
        draw_rug(bg, 13, 7, 2, 2, (138, 48, 48), (232, 213, 160))
        pygame.draw.rect(bg, (93, 67, 38), (int(13.2 * TILE), int(8.3 * TILE), 24, 10))
        draw_wreath(bf, 13, 5)
        # salle à manger : table + chaises, sapin, cheminée (fond ouest)
        draw_table_fete(bg, int(12.5 * TILE), int(13.7 * TILE))
        draw_sapin(bg, int(9.6 * TILE), int(9.9 * TILE), 88)
        draw_gift(bg, int(11.2 * TILE), int(10.5 * TILE), 14, 10, (190, 120, 230), (250, 210, 80))
        draw_fireplace(bg)
        draw_chess(bg, int(10.4 * TILE), int(15.7 * TILE))    # Jean joue aux échecs seul
        draw_piano(bg, int(14.3 * TILE), int(10.6 * TILE))  # piano contre le mur x15
        draw_painting(bf, 11, 5, 43)
        # cuisine : cuisinière + marmite, plan de travail, table
        draw_stove(bg, int(16.3 * TILE), int(10.4 * TILE))
        draw_counter(bg, int(16.3 * TILE), int(12.4 * TILE), 52, 20)
        pygame.draw.rect(bg, (122, 82, 48), (int(17.1 * TILE), int(15 * TILE), 44, 22))
        pygame.draw.rect(bg, (200, 168, 106), (int(17.3 * TILE), int(15.2 * TILE), 18, 12))
        # les 3 longues baies vitrées du sud (couche FACES)
        draw_bay_window(bf, 10, 18, True)
        draw_bay_window(bf, 13, 18, False)
        draw_bay_window(bf, 16, 18, True)
    elif f == 1:
        # --- 1er étage : 4 chambres + bibliothèque autour du palier ---
        # Chambre de Louis (nord-ouest, theme Harry Potter)
        draw_bed(bg, int(9.05 * TILE), int(6.15 * TILE), 46, 84, (58, 106, 58))
        draw_desk(bg, int(9.2 * TILE), int(9.05 * TILE), 50, 20)
        draw_rug(bg, 9, 7, 1, 1, (90, 26, 26), (232, 201, 106))
        draw_painting(bf, 10, 6, 71)
        draw_shelf(bg, int(9.15 * TILE), int(7.5 * TILE), 40, 18, 81)
        pygame.draw.rect(bg, (138, 42, 138), (int(9.35 * TILE), int(7.55 * TILE), 5, 9))
        pygame.draw.rect(bg, (42, 138, 138), (int(9.62 * TILE), int(7.55 * TILE), 5, 9))
        pygame.draw.rect(bg, (202, 160, 74), (int(9.89 * TILE), int(7.55 * TILE), 5, 9))
        pygame.draw.circle(bg, (28, 32, 38), (int(10.55 * TILE), int(9.35 * TILE)), 10)
        pygame.draw.circle(bg, (12, 14, 18), (int(10.55 * TILE), int(9.35 * TILE)), 10, 2)
        pygame.draw.ellipse(bg, (74, 154, 58),
                            (int(10.55 * TILE) - 6, int(9.27 * TILE) - 3, 13, 6))
        pygame.draw.polygon(bg, (42, 26, 58), [
            (int(9.5 * TILE), int(8.4 * TILE)), (int(9.8 * TILE), int(7.7 * TILE)),
            (int(10.1 * TILE), int(8.4 * TILE))])
        pygame.draw.rect(bg, (42, 26, 58), (int(9.35 * TILE), int(8.35 * TILE), 26, 5))
        pygame.draw.rect(bg, (232, 201, 106), (int(9.35 * TILE), int(8.42 * TILE), 26, 2))
        # palier (escalier en (12,6)/(12,7)) : tapis, console, tableaux
        draw_rug(bg, 12, 7, 3, 2, (90, 58, 42), (202, 160, 74))
        draw_painting(bf, 13, 10, 51)
        draw_painting(bf, 15, 10, 53)
        pygame.draw.rect(bg, (93, 67, 38), (int(14.35 * TILE), int(8.55 * TILE), 40, 12))
        pygame.draw.rect(bg, (138, 90, 48), (int(15.4 * TILE), int(9.2 * TILE), 14, 14))
        pygame.draw.circle(bg, (46, 106, 52), (int(15.47 * TILE), int(9.05 * TILE)), 10)
        pygame.draw.circle(bg, (20, 48, 26), (int(15.47 * TILE), int(9.05 * TILE)), 10, 2)
        # Chambre d'Edouard (nord-est, theme escrime)
        draw_bed(bg, int(17.15 * TILE), int(6.3 * TILE), 46, 78, (122, 58, 138))
        draw_rug(bg, 17, 9, 1, 1, (42, 42, 74), (232, 232, 240))
        draw_painting(bf, 18, 7, 72)
        pygame.draw.rect(bg, (58, 42, 24), (int(18.35 * TILE), int(6.4 * TILE), 8, 70))
        for i in range(3):
            x0 = int(18.55 * TILE) + i * 7
            pygame.draw.line(bg, (216, 216, 232), (x0, int(6.5 * TILE)),
                             (x0, int(8.6 * TILE)), 2)
            pygame.draw.rect(bg, (202, 160, 74), (x0 - 3, int(8.55 * TILE), 7, 4))
        pygame.draw.circle(bg, (232, 226, 210), (int(17.4 * TILE), int(6.6 * TILE)), 11)
        pygame.draw.circle(bg, (194, 58, 58), (int(17.4 * TILE), int(6.6 * TILE)), 7, 2)
        pygame.draw.circle(bg, (194, 58, 58), (int(17.4 * TILE), int(6.6 * TILE)), 3)
        draw_nightstand(bg, int(17.5 * TILE), int(8.9 * TILE))
        # Chambre de Martin (sud-ouest, theme militaire)
        draw_bed(bg, int(9.3 * TILE), int(11.3 * TILE), 82, 46, (46, 74, 114))
        draw_rug(bg, 9, 16, 2, 1, (58, 74, 42), (138, 154, 90))
        draw_painting(bf, 11, 12, 73)
        pygame.draw.rect(bg, (85, 100, 47), (int(9.3 * TILE), int(16.3 * TILE), 56, 24))
        pygame.draw.rect(bg, (28, 36, 16), (int(9.3 * TILE), int(16.3 * TILE), 56, 24), 2)
        pygame.draw.rect(bg, (44, 51, 24), (int(9.45 * TILE), int(16.3 * TILE), 8, 24))
        pygame.draw.rect(bg, (44, 51, 24), (int(10.45 * TILE), int(16.3 * TILE), 8, 24))
        pygame.draw.rect(bg, (93, 67, 38), (int(11.6 * TILE), int(11.4 * TILE), 4, 60))
        pygame.draw.rect(bg, (42, 58, 138), (int(11.64 * TILE), int(11.45 * TILE), 8, 18))
        pygame.draw.rect(bg, (232, 226, 210), (int(11.64 * TILE) + 8, int(11.45 * TILE), 8, 18))
        pygame.draw.rect(bg, (194, 58, 58), (int(11.64 * TILE) + 16, int(11.45 * TILE), 8, 18))
        pygame.draw.ellipse(bg, (74, 90, 42),
                            (int(10.95 * TILE) - 7, int(12.78 * TILE) - 7, 14, 12))
        draw_nightstand(bg, int(10.85 * TILE), int(12.9 * TILE))
        draw_rug(bg, 10, 14, 2, 1, (42, 58, 90), (202, 160, 74))
        # Buanderie (cote Martin) : machine a laver, bac a laver
        pygame.draw.rect(bg, (232, 232, 236), (int(12.1 * TILE), int(14.35 * TILE), 28, 44))
        pygame.draw.rect(bg, (26, 18, 10), (int(12.1 * TILE), int(14.35 * TILE), 28, 44), 2)
        pygame.draw.circle(bg, (58, 74, 106),
                           (int(12.1 * TILE) + 14, int(14.35 * TILE) + 26), 10)
        pygame.draw.circle(bg, (154, 184, 216),
                           (int(12.1 * TILE) + 14, int(14.35 * TILE) + 26), 6)
        pygame.draw.rect(bg, (122, 82, 48), (int(13.15 * TILE), int(16.35 * TILE), 40, 20))
        pygame.draw.rect(bg, (106, 168, 216), (int(13.25 * TILE), int(16.5 * TILE), 32, 10))
        # Salle de bain (cote Agathe) : baignoire, lavabo, miroir, serviette
        draw_bathtub(bg, int(14.15 * TILE), int(15.0 * TILE))
        pygame.draw.rect(bg, (232, 232, 236), (int(15.4 * TILE), int(16.3 * TILE), 18, 16))
        pygame.draw.ellipse(bg, (188, 216, 232),
                            (int(15.4 * TILE) + 2, int(16.3 * TILE), 14, 8))
        pygame.draw.rect(bg, (188, 216, 232), (int(15.5 * TILE), int(14.35 * TILE), 14, 18))
        pygame.draw.rect(bg, (194, 42, 106), (int(14.4 * TILE), int(16.5 * TILE), 10, 14))
        # Chambre d'Agathe (sud-est, danse et chant)
        draw_bed(bg, int(17.15 * TILE), int(11.3 * TILE), 46, 78, (138, 58, 58))
        draw_rug(bg, 17, 16, 1, 1, (106, 42, 74), (232, 106, 154))
        draw_painting(bf, 18, 12, 74)
        draw_desk(bg, int(17.25 * TILE), int(15.3 * TILE), 42, 20)
        pygame.draw.rect(bg, (202, 160, 74), (int(17.2 * TILE), int(13.35 * TILE), 30, 6))
        pygame.draw.ellipse(bg, (188, 216, 232),
                            (int(17.35 * TILE) - 9, int(12.85 * TILE) - 13, 18, 26))
        pygame.draw.ellipse(bg, (202, 160, 74),
                            (int(17.35 * TILE) - 9, int(12.85 * TILE) - 13, 18, 26), 2)
        pygame.draw.line(bg, (138, 106, 68), (int(17.15 * TILE), int(11.6 * TILE)),
                         (int(18.75 * TILE), int(11.6 * TILE)), 3)
        for col, x0 in (((194, 42, 106), 17.35), ((232, 201, 106), 17.75), ((122, 74, 194), 18.15)):
            pygame.draw.polygon(bg, col, [
                (int(x0 * TILE), int(11.65 * TILE)), (int((x0 + 0.25) * TILE), int(11.65 * TILE)),
                (int((x0 + 0.2) * TILE), int(12.6 * TILE)), (int((x0 + 0.05) * TILE), int(12.6 * TILE))])
    else:
        draw_roof_beams(bg)
        # grenier (ouest) : cartons, fauteuil, GRANDE TABLE (aquarium caché dessous)
        draw_boxes(bg, 9, 6, 71)
        draw_boxes(bg, 11, 6, 72)
        draw_boxes(bg, 12, 11, 73)
        draw_armchair(bg, int(11.3 * TILE), int(9.6 * TILE))
        draw_hidden_table(bg, int(10.4 * TILE), 8 * TILE + 6)
        # salle de jeux (est) : jouets, tapis, aquarium VIDE sur sa table
        draw_toys(bg, 17, 6, 61)
        pygame.draw.rect(bg, (138, 106, 68), (int(14.4 * TILE), int(9.2 * TILE), 52, 20))
        pygame.draw.rect(bg, (93, 67, 38), (int(14.4 * TILE), int(9.2 * TILE), 52, 5))
        draw_aquarium_empty(bg, int(15.5 * TILE) + 16, int(9.2 * TILE) + 16)
        draw_rug(bg, 15, 7, 2, 1, (42, 74, 106), (110, 160, 250))
        # salle de bain : baignoire
        draw_bathtub(bg, int(9.3 * TILE), int(13.3 * TILE))
        # chambre 5 : lit + table de nuit + bureau
        draw_bed(bg, int(13.3 * TILE), int(13.3 * TILE), 80, 42, (160, 106, 42))
        draw_nightstand(bg, int(15.4 * TILE), int(13.5 * TILE))
        draw_desk(bg, int(16.3 * TILE), int(16.5 * TILE), 46, 22)
    # encadrements de portes bien visibles : poteaux sombres, seuil lumineux
    for key in FLOOR_DOORS[f]:
        dtx, dty = key
        x, y = dtx * TILE, dty * TILE
        vert = (is_wall_tile(f, dtx, dty - 1) and is_wall_tile(f, dtx, dty + 1))
        frame = (36, 23, 8)
        glow = pygame.Surface((TILE - 8, TILE - 8), pygame.SRCALPHA)
        glow.fill((255, 208, 130, 76))
        if vert:
            pygame.draw.rect(bg, frame, (x, y, TILE, 4))
            pygame.draw.rect(bg, frame, (x, y + TILE - 4, TILE, 4))
            bg.blit(glow, (x + 4, y + 4))
        else:
            pygame.draw.rect(bg, frame, (x, y, 4, TILE))
            pygame.draw.rect(bg, frame, (x + TILE - 4, y, 4, TILE))
            pygame.draw.rect(bg, frame, (x, y, TILE, 5))
            bg.blit(glow, (x + 4, y + 5))
        pygame.draw.rect(bg, (255, 232, 190), (x + 4, y + 4, TILE - 8, TILE - 8), 2)
    bw.fill((255, 255, 255, 200), special_flags=pygame.BLEND_RGBA_MULT)  # alpha 200/255
    bf.fill((255, 255, 255, 184), special_flags=pygame.BLEND_RGBA_MULT)  # murs hauts translucides
    return bg, bw, bf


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
    """Halo chaud pour blit additif : RGB pré-multiplié (l'alpha est ignoré
    par BLEND_RGB_ADD), surface opaque."""
    glow = pygame.Surface((2 * r, 2 * r))
    steps = 14
    for i in range(steps, 0, -1):
        frac = i / steps
        a = 40 * (1 - frac) / 255
        col = (int(255 * a), int(170 * a), int(70 * a))
        pygame.draw.circle(glow, col, (r, r), max(1, int(r * frac)))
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

def draw_character(surf, cx, cy, look, facing=0, anim=0):
    shadow = pygame.Surface((30, 14), pygame.SRCALPHA)  # ombre portee douce
    pygame.draw.ellipse(shadow, (0, 0, 0, 95), (2, 2, 26, 10))
    surf.blit(shadow, (cx - 15, cy + 4))
    pygame.draw.rect(surf, look["body"], (cx - 9, cy - 8, 18, 16), border_radius=5)
    pygame.draw.rect(surf, shade(look["body"], 1.16), (cx - 9, cy - 8, 18, 4), border_radius=5)
    pygame.draw.rect(surf, shade(look["body"], 0.72), (cx - 9, cy + 3, 18, 5), border_radius=5)
    pygame.draw.rect(surf, (40, 34, 48), (cx - 9, cy - 8, 18, 16), 1, border_radius=5)
    if look.get("scarf"):  # echarpe (Louis)
        pygame.draw.rect(surf, look["scarf"], (cx - 9, cy - 4, 18, 3))
        pygame.draw.rect(surf, shade(look["scarf"], 0.8), (cx + 6, cy - 2, 4, 6))
    if look.get("bald"):  # tres peu de cheveux : deux petits touffs
        pygame.draw.rect(surf, look["hair"], (cx - 7, cy - 17, 2, 3))
        pygame.draw.rect(surf, look["hair"], (cx + 5, cy - 17, 2, 3))
    else:
        pygame.draw.circle(surf, look["hair"], (cx, cy - 16), 7)
        pygame.draw.circle(surf, shade(look["hair"], 1.2), (cx - 2, cy - 18), 3)  # reflet
    pygame.draw.circle(surf, look["skin"], (cx, cy - 14), 7)
    pygame.draw.circle(surf, shade(look["skin"], 1.08), (cx - 2, cy - 16), 3)  # modele
    pygame.draw.circle(surf, (232, 150, 130), (cx - 5, cy - 11), 1)  # joues
    pygame.draw.circle(surf, (232, 150, 130), (cx + 5, cy - 11), 1)
    if look.get("hat"):
        pygame.draw.ellipse(surf, look["hat"], (cx - 10, cy - 21, 20, 7))
        pygame.draw.circle(surf, look["hat"], (cx, cy - 21), 6)
        pygame.draw.circle(surf, (245, 245, 240), (cx, cy - 27), 2)  # pompon
    eo = int(facing * 1.5)
    pygame.draw.circle(surf, (26, 26, 26), (cx - 3 + eo, cy - 14), 1)
    pygame.draw.circle(surf, (26, 26, 26), (cx + 3 + eo, cy - 14), 1)
    pygame.draw.line(surf, (150, 100, 90), (cx - 1 + eo, cy - 11), (cx + 1 + eo, cy - 11))  # bouche
    if look.get("glasses"):  # lunettes rondes (Louis)
        pygame.draw.circle(surf, (21, 21, 21), (cx - 3 + eo, cy - 14), 3, 1)
        pygame.draw.circle(surf, (21, 21, 21), (cx + 3 + eo, cy - 14), 3, 1)
    if look.get("wand"):  # baguette magique (Louis)
        pygame.draw.line(surf, (74, 48, 24), (cx + 6, cy + 4), (cx + 13, cy - 7), 2)
        pygame.draw.circle(surf, (250, 230, 140), (cx + 14, cy - 8), 1)
        pygame.draw.line(surf, (250, 230, 140), (cx + 14, cy - 11), (cx + 14, cy - 5))
        pygame.draw.line(surf, (250, 230, 140), (cx + 11, cy - 8), (cx + 17, cy - 8))
    if look.get("gun"):  # mitraillette (Martin)
        pygame.draw.rect(surf, (60, 60, 68), (cx + 1, cy + 1, 13, 3))
        pygame.draw.rect(surf, (60, 60, 68), (cx - 4, cy + 1, 5, 4))
        pygame.draw.rect(surf, (60, 60, 68), (cx + 4, cy + 4, 3, 6))
        pygame.draw.rect(surf, (86, 86, 96), (cx + 1, cy, 8, 1))
    if look.get("fleuret"):  # fleuret (Edouard) - s'allonge pendant la fente
        ext = 10 + int(anim * 9)
        pygame.draw.line(surf, (200, 200, 212), (cx + 6, cy + 1),
                         (cx + 6 + ext, cy - 5 - int(anim * 2)), 2)
        pygame.draw.circle(surf, (138, 138, 150), (cx + 6, cy + 1), 2)

def draw_clue_object(surf, key, cx, cy):
    if key == "seau":
        pygame.draw.rect(surf, (85, 85, 94), (cx - 7, cy - 4, 14, 10))
        pygame.draw.rect(surf, (110, 160, 250), (cx - 5, cy - 3, 10, 3))
        pygame.draw.arc(surf, (119, 119, 127), (cx - 7, cy - 11, 14, 14), 0, math.pi)
    elif key == "traces":
        for dx, dy in ((-6, -4), (4, -1), (-5, 3), (5, 5)):
            pygame.draw.ellipse(surf, (150, 190, 220), (cx + dx - 3, cy + dy - 2, 6, 4))
    elif key == "livre":
        pygame.draw.rect(surf, (58, 90, 138), (cx - 8, cy - 5, 16, 11))
        pygame.draw.rect(surf, (232, 226, 210), (cx - 6, cy - 3, 12, 7))
        pygame.draw.rect(surf, (250, 210, 80), (cx + 2, cy - 3, 3, 7))
    elif key == "paillettes":
        for dx, dy in ((-5, -3), (3, -5), (6, 2), (-2, 5), (1, 0)):
            pygame.draw.circle(surf, (250, 210, 80), (cx + dx, cy + dy), 2)
    elif key == "aquarium":
        pygame.draw.rect(surf, (200, 168, 106), (cx - 10, cy - 6, 20, 13))
        pygame.draw.rect(surf, (232, 226, 210), (cx - 8, cy - 4, 16, 9))
        pygame.draw.rect(surf, (110, 160, 250), (cx - 8, cy - 4, 16, 3))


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


# ------------------------------------------------------------------ mini-carte & scintillements

MINI_S = 3  # 3 px par tuile -> mini-carte 90x102


def mini_tile_color(f, tx, ty):
    if is_door_tile(f, tx, ty):
        return (138, 109, 59)
    if (tx, ty) in (STAIR_UP, STAIR_DOWN):
        return (250, 210, 80)
    if is_wall_tile(f, tx, ty):
        if f == 0 and ty == 0:
            return (46, 46, 54)  # rue
        border = tx in (0, MAP_W - 1) or ty == MAP_H - 1
        return (43, 90, 52) if border else (56, 51, 63)
    name = zone_name_at(f, tx, ty)
    if name == "Rue":
        return (46, 46, 54)
    if name == "Terrasse":
        return (122, 82, 48)
    if name == "Jardin":
        return (223, 231, 240)
    if name == "Cour":
        return (141, 134, 122)
    if name == "Toit":
        return (38, 34, 48)
    if name == "Salle de bain":
        return (194, 206, 214)
    if name in ("Couloir", "Palier", "Hall", "Escalier"):
        return (95, 92, 106)
    if name in ("Cuisine", "Salle à manger"):
        return (160, 132, 100)
    if name in ("Grenier", "Salle de jeux"):
        return (110, 82, 48)
    return (122, 92, 58)


def build_minimap(f):
    m = pygame.Surface((MAP_W * MINI_S, MAP_H * MINI_S))
    for ty in range(MAP_H):
        for tx in range(MAP_W):
            m.fill(mini_tile_color(f, tx, ty),
                   (tx * MINI_S, ty * MINI_S, MINI_S, MINI_S))
    return m


_GLOW_CACHE = {}


def color_glow(color, r):
    """Petit halo additif réutilisable (ampoules, étoiles) : RGB pré-multiplié."""
    key = (color, r)
    if key in _GLOW_CACHE:
        return _GLOW_CACHE[key]
    s = pygame.Surface((2 * r, 2 * r))
    for i in range(8, 0, -1):
        frac = i / 8
        a = 70 * (1 - frac) / 255
        pygame.draw.circle(s, tuple(int(c * a) for c in color),
                           (r, r), max(1, int(r * frac)))
    _GLOW_CACHE[key] = s
    return s


def draw_twinkles(surf, floor, t):
    """Esprit Noël : étoiles des sapins + guirlandes en chenillard animé."""
    if floor == 0:
        stars = [
            (10.6 * TILE, 12.4 * TILE - 10 - 92 * 0.9, 16),  # sapin de la salle a manger
            (27.5 * TILE, 4 * TILE - 10 - 76 * 0.9, 12),     # sapin de la cour
            (2.5 * TILE, 23 * TILE - 10 - 70 * 0.9, 12),     # jardin sud
            (26.5 * TILE, 24 * TILE - 10 - 60 * 0.9, 12),    # jardin sud
        ]
        for cx, cy, r in stars:
            pulse = 0.7 + 0.3 * math.sin(t / 400 + cx * 0.01)
            surf.blit(color_glow((255, 225, 130), int(r * pulse)),
                      (cx - r, cy - r), special_flags=pygame.BLEND_RGB_ADD)
    for gf, pts in GARLANDS:
        if gf != floor:
            continue
        n = len(pts)
        for i, (tx, ty) in enumerate(pts):
            # chenillard : une ampoule sur 3 est allumée, défilement dans le temps
            phase = (i - int(t * 3.5)) % 3
            if phase == 0:
                col = BULB_COLORS[i % len(BULB_COLORS)]
                surf.blit(color_glow(col, 9),
                          (tx * TILE + 16 - 9, ty * TILE + 10 - 9),
                          special_flags=pygame.BLEND_RGB_ADD)
            elif phase == 1:
                col = BULB_COLORS[(i + 1) % len(BULB_COLORS)]
                surf.blit(color_glow(col, 5),
                          (tx * TILE + 16 - 5, ty * TILE + 10 - 5),
                          special_flags=pygame.BLEND_RGB_ADD)



# ---------------------------------------------------------------------------
# Partie 4 : sprites dynamiques, joueur, boucle de jeu
# ---------------------------------------------------------------------------

SNOW_SPRITE = None  # créé à la demande (lazy)


def get_snow_sprite():
    global SNOW_SPRITE
    if SNOW_SPRITE is None:
        SNOW_SPRITE = pygame.Surface((4, 4), pygame.SRCALPHA)
        pygame.draw.circle(SNOW_SPRITE, (255, 255, 255, 210), (2, 2), 2)
    return SNOW_SPRITE


SNOW_SPRITE_BIG = None


def get_snow_sprite_big():
    global SNOW_SPRITE_BIG
    if SNOW_SPRITE_BIG is None:
        SNOW_SPRITE_BIG = pygame.Surface((6, 6), pygame.SRCALPHA)
        pygame.draw.circle(SNOW_SPRITE_BIG, (255, 255, 255, 180), (3, 3), 3)
    return SNOW_SPRITE_BIG


def draw_candle_anim(surf, cx, cy, t, h=18):
    """Bougie vacillante : flamme animée avec oscillation aléatoire."""
    wob = math.sin(t * 11 + cx * 0.1) * 1.5 + math.sin(t * 23 + cy * 0.13) * 0.8
    fh = h * (0.85 + 0.3 * math.sin(t * 13 + cx))
    fx = cx + wob
    pygame.draw.rect(surf, (245, 240, 220), (cx - 2, cy - h, 5, h))
    pygame.draw.rect(surf, (210, 200, 175), (cx - 2, cy - 2, 5, 2))
    pygame.draw.ellipse(surf, (255, 180, 60),
                        (int(fx) - 4, int(cy - h - fh) - 2, 8, int(fh) + 4))
    pygame.draw.ellipse(surf, (255, 240, 180),
                        (int(fx) - 2, int(cy - h - fh * 0.6), 4, int(fh * 0.6) + 2))
    glow_r = int(14 + 4 * math.sin(t * 9 + cx))
    surf.blit(color_glow((255, 200, 100), glow_r),
              (int(cx) - glow_r, int(cy - h) - glow_r),
              special_flags=pygame.BLEND_RGB_ADD)


def draw_fire_anim(surf, cx, cy, t):
    """Flammes animées dans l'âtre de la cheminée (salon, RDC)."""
    for k in range(5):
        fx = cx + math.sin(t * 7 + k * 2.1) * 8 + (k - 2) * 6
        h = 10 + 7 * math.sin(t * 9 + k * 1.7)
        color = (250, 210, 80) if k % 2 else (230, 120, 40)
        pygame.draw.polygon(surf, color, [
            (fx - 5, cy + 8), (fx + 5, cy + 8), (fx, cy + 8 - h)])
    pygame.draw.circle(surf, (255, 240, 190),
                       (int(cx + math.sin(t * 5) * 4), int(cy)), 3)


def draw_fish(surf, x, y, k):
    """Un des six petits poissons rouges (aquarium du grenier)."""
    d = 1 if math.cos(k * 1.3) > 0 else -1
    pygame.draw.ellipse(surf, (230, 90, 60), (x - 5, y - 3, 10, 6))
    tail = [(x - 5 * d, y), (x - 9 * d, y - 3), (x - 9 * d, y + 3)]
    pygame.draw.polygon(surf, (188, 60, 40), tail)
    pygame.draw.circle(surf, (20, 20, 20), (int(x + 3 * d), int(y - 1)), 1)


def draw_player(surf, player):
    look = {"body": (138, 48, 48), "hair": (46, 90, 52),
            "skin": (232, 185, 138), "hat": (46, 90, 52)}
    facing = {"left": -1, "right": 1}.get(player.facing, 0)
    cx = player.rect.centerx
    cy = player.rect.centery + 4
    draw_character(surf, cx, cy, look, facing)


class Player:
    """Enquêteur : rectangle de collision + déplacement fluide."""

    def __init__(self):
        self.rect = pygame.Rect(START[0] * TILE + 6, START[1] * TILE + 6, 20, 20)
        self.facing = "down"
        self.last_dy = 0
        self._ax = 0.0
        self._ay = 0.0

    def move(self, dx, dy, solids, speed=3.5):
        # last_dy : sens du déplacement en cours (0 = horizontal) —
        # l'escalier ne se déclenche qu'à la verticale.
        self.last_dy = -1 if dy < 0 else (1 if dy > 0 else 0)
        if dx and dy:
            f = 0.7071
            dx, dy = dx * f, dy * f
        # accumulateur sous-pixel : pygame.Rect tronque les positions en
        # entiers, on garde le reste d'un appel a l'autre pour que la vitesse
        # 3.5 ne soit pas arrondie vers le bas a chaque pas.
        for axis in (0, 1):
            step = dx if axis == 0 else dy
            if not step:
                continue
            acc = self._ax if axis == 0 else self._ay
            acc += step * speed
            whole = int(acc)
            acc -= whole
            if axis == 0:
                self._ax = acc
            else:
                self._ay = acc
            if whole:
                nx = self.rect.move(whole, 0) if axis == 0 else self.rect.move(0, whole)
                if nx.collidelist(solids) == -1:
                    self.rect = nx
        if dx or dy:
            if abs(dx) > abs(dy):
                self.facing = "right" if dx > 0 else "left"
            else:
                self.facing = "down" if dy > 0 else "up"


class Game:
    def __init__(self):
        pygame.init()
        self.screen = pygame.display.set_mode((WIDTH, HEIGHT))
        pygame.display.set_caption(TITLE)
        self.font = pygame.font.SysFont("monospace", 16)
        self.font_panel = pygame.font.SysFont("georgia", 38, bold=True)
        self.font_big = pygame.font.SysFont("georgia", 30, bold=True)
        self.font_small = pygame.font.SysFont("monospace", 14)
        self.font_lbl = pygame.font.SysFont("monospace", 18, bold=True)
        self.font_title = pygame.font.SysFont("georgia", 40, bold=True)
        self.font_play = pygame.font.SysFont("georgia", 42, bold=True)
        self.font_med = pygame.font.SysFont("monospace", 22, bold=True)
        self._title_big = None
        self._title_accr = None
        self._font_ver = None
        self._font_ver_big = None
        self._title_t0 = None
        self.font_clue = pygame.font.SysFont("monospace", 26, bold=True)
        # collisions : tuiles des rects FLOOR_WALLS moins les tuiles de portes
        self.solids_f = []
        for f in (0, 1, 2):
            doors = FLOOR_DOORS[f]
            coords = set()
            for (rx, ry, rw, rh) in FLOOR_WALLS[f]:
                for x in range(rx, rx + rw):
                    for y in range(ry, ry + rh):
                        if (x, y) in doors:
                            continue
                        coords.add((x * TILE, y * TILE))
            tiles = [pygame.Rect(x, y, TILE, TILE) for (x, y) in coords]
            self.solids_f.append(sorted(tiles, key=lambda r: (r.y, r.x)))
        self.bgs, self.bgs_walls, self.bgs_faces = zip(*[build_background(f) for f in (0, 1, 2)])
        # obscurité pré-trouée par les lumières + halo chaud additif
        self.darkness = {}
        self.glows = {}
        for f in (0, 1, 2):
            dark = pygame.Surface((WIDTH, WORLD_H), pygame.SRCALPHA)
            dark.fill((6, 6, 18, 205))
            glow = pygame.Surface((WIDTH, WORLD_H))
            for L in LIGHTS_F[f]:
                (lx, ly), r = L["pos"], L["r"]
                dark.blit(make_light_mask(r), (lx - r, ly - r),
                          special_flags=pygame.BLEND_RGBA_SUB)
                glow.blit(make_warm_glow(r), (lx - r, ly - r),
                          special_flags=pygame.BLEND_RGBA_ADD)
            self.darkness[f] = dark
            self.glows[f] = glow
        self.vignette = make_vignette()
        # monde hors écran (rendu complet) + mini-carte + une pièce à la fois
        self.world = pygame.Surface((WIDTH, WORLD_H))
        self.mini = [build_minimap(f) for f in (0, 1, 2)]
        self.room = None
        self.room_name = ""
        self.room_floor = 0
        self.room_switch = -10000
        self.zoom = 0
        self.fade = pygame.Surface((VIEW_W, VIEW_H))
        self.fade.fill((5, 4, 10))
        self.flakes = [[random.random() * WIDTH, random.random() * WORLD_H,
                        random.random() * 40 + 18, random.random() * 2 + 1.0] for _ in range(220)]
        # niveau bonus « Moustache »
        self.plat = None
        self.plat_intro_t = 0.0
        self.plat_win_t = 0.0
        self.ark = None
        self.ark_intro_t = 0.0
        self.ark_win_t = 0.0
        self.ark_flakes = []
        self.ark_sky = None
        self.inv = None
        self.inv_intro_t = 0.0
        self.inv_win_t = 0.0
        self.inv_sky = None
        self.plat_flakes = []
        self.plat_sky = None
        self._flake_sprites = None
        # mini-jeux v56
        self.mem = None
        self.mem_intro_t = 0.0
        self.mem_win_t = 0.0
        self.snow = None
        self.snow_intro_t = 0.0
        self.snow_win_t = 0.0
        self.cuisine = None
        self.cuisine_intro_t = 0.0
        self.cuisine_win_t = 0.0
        self._last_cue = 0
        self.reset()
        # ecran-titre + intro BD avant la partie
        self.state = "title"
        self.intro_t = 0.0
        self.music_name = None

    # -- état ---------------------------------------------------------------

    def reset(self):
        self.player = Player()
        self.floor = 0
        self.stair_lock = False
        self.clues_left = set(CLUES)
        self.explored = [set(), set(), set()]
        self.journal = []
        self.heard = set()
        self.state = "play"          # play/dialog/journal/win
        self.banner = ("Retrouvez les six petits poissons disparus ! "
                       "Fouillez (E), interrogez, puis suivez les indices.")
        self.dialog = None
        self.fish_found = False
        self.room = None
        self.room_name = ""
        self.room_floor = 0
        self.room_switch = -10000
        self.zoom = 0
        self.show_map = False
        reset_critters()
        self.music_name = None
        self.music_idx = 0
        self.music_next = 0
        self.step_t = 0.0
        self.step_alt = False
        self.fx = []
        self.glow = 0.0
        self.gifts_found = set()
        self.searched = set()
        self.plat = None
        self.plat_intro_t = 0.0
        self.plat_win_t = 0.0
        self.ark = None
        self.ark_intro_t = 0.0
        self.ark_win_t = 0.0
        self.ark_flakes = []
        self.ark_sky = None
        self.inv = None
        self.inv_intro_t = 0.0
        self.inv_win_t = 0.0
        self.inv_sky = None
        self.pac = None
        self.pac_intro_t = 0.0
        self.pac_win_t = 0.0
        self.mem = None
        self.mem_intro_t = 0.0
        self.mem_win_t = 0.0
        self.snow = None
        self.snow_intro_t = 0.0
        self.snow_win_t = 0.0
        self.cuisine = None
        self.cuisine_intro_t = 0.0
        self.cuisine_win_t = 0.0
        self.update_room()

    # -- logique ------------------------------------------------------------

    def reveal_around(self):
        """Decouverte progressive (brouillard de guerre) autour de l'enqueteur."""
        tx = self.player.rect.centerx // TILE
        ty = self.player.rect.centery // TILE
        ex = self.explored[self.floor]
        for dx in range(-2, 3):
            for dy in range(-2, 3):
                if dx * dx + dy * dy > 6:
                    continue
                x, y = tx + dx, ty + dy
                if 0 <= x < MAP_W and 0 <= y < MAP_H:
                    ex.add((x, y))

    def update_room(self):
        """Change de pièce quand l'enquêteur franchit une porte."""
        self.reveal_around()
        tx = self.player.rect.centerx // TILE
        ty = self.player.rect.centery // TILE
        r = room_at(self.floor, tx, ty)
        if r and (self.room is None or self.room_floor != self.floor
                  or r[0] != self.room):
            same_floor = self.room_floor == self.floor
            self.room, self.room_name = r
            self.room_floor = self.floor
            self.room_switch = pygame.time.get_ticks()
            if same_floor:
                self.sfx("door")
                self.fx_puff(self.player.rect.centerx, self.player.rect.centery,
                             (220, 225, 240), 4)

    def zone_at(self):
        return zone_name_at(self.floor,
                            self.player.rect.centerx // TILE,
                            self.player.rect.centery // TILE)

    def near(self, pos, floor=None):
        px, py = self.player.rect.center
        tx, ty = pos[0] * TILE + TILE // 2, pos[1] * TILE + TILE // 2
        close = abs(px - tx) < 56 and abs(py - ty) < 56
        return close if floor is None else (close and floor == self.floor)

    # zones importantes qui émettent un indice sonore à proximité
    SOUND_ZONES = [
        {"pos": (11, 25), "floor": 0, "key": "etang"},     # étang gelé
        {"pos": (10, 8), "floor": 2, "key": "grenier"},     # grenier (grande table)
        {"pos": (17, 14), "floor": 0, "key": "seau"},       # seau cuisine
        {"pos": (13, 8), "floor": 1, "key": "traces"},      # traces étage 1
    ]

    def check_sound_cues(self):
        """Joue un carillon discret quand on approche d'une zone clé."""
        if not AUDIO["ok"] or self.state != "play":
            return
        now = pygame.time.get_ticks()
        if now - getattr(self, "_last_cue", 0) < 4000:
            return
        px, py = self.player.rect.center
        for z in self.SOUND_ZONES:
            if z["floor"] != self.floor:
                continue
            tx, ty = z["pos"][0] * TILE + TILE // 2, z["pos"][1] * TILE + TILE // 2
            if abs(px - tx) < 90 and abs(py - ty) < 90:
                self._last_cue = now
                self.sfx("chime")
                return

    # -- mini-jeu Memory de Noël ---------------------------------------------
    def init_mem(self):
        cards = MEM_CARDS * 2
        random.shuffle(cards)
        self.mem = {
            "cards": [{"type": c, "face": False, "done": False} for c in cards],
            "sel": [], "moves": 0, "t": 0.0, "lock": 0.0,
        }
        self.set_music("jingle")

    def mem_card_rect(self, i):
        col = i % MEM_COLS
        row = i // MEM_COLS
        total_w = MEM_COLS * MEM_CARD_W + (MEM_COLS - 1) * 12
        total_h = MEM_ROWS * MEM_CARD_H + (MEM_ROWS - 1) * 12
        x0 = (WIDTH - total_w) // 2
        y0 = max(80, (MG_BOTTOM - total_h) // 2)
        return pygame.Rect(x0 + col * (MEM_CARD_W + 12), y0 + row * (MEM_CARD_H + 12),
                           MEM_CARD_W, MEM_CARD_H)

    def mem_click(self, mx, my):
        if not self.mem or self.mem["lock"] > 0:
            return
        for i, card in enumerate(self.mem["cards"]):
            if card["done"] or card["face"]:
                continue
            if self.mem_card_rect(i).collidepoint(mx, my):
                card["face"] = True
                self.mem["sel"].append(i)
                self.sfx("blip")
                if len(self.mem["sel"]) == 2:
                    a, b = self.mem["sel"]
                    self.mem["moves"] += 1
                    if self.mem["cards"][a]["type"] == self.mem["cards"][b]["type"]:
                        self.mem["cards"][a]["done"] = True
                        self.mem["cards"][b]["done"] = True
                        self.mem["sel"] = []
                        self.sfx("sparkle")
                    else:
                        self.mem["lock"] = 0.8
                return

    def update_mem(self, dt):
        m = self.mem
        m["t"] += dt
        if m["lock"] > 0:
            m["lock"] -= dt
            if m["lock"] <= 0 and len(m["sel"]) == 2:
                for i in m["sel"]:
                    m["cards"][i]["face"] = False
                m["sel"] = []
        if all(c["done"] for c in m["cards"]):
            self.state = "memwin"
            self.mem_win_t = 0.0
            self.sfx("fanfare")

    def mem_draw_icon(self, surf, typ, cx, cy, s=1.0):
        sc = int(28 * s)
        if typ == "sapin":
            pygame.draw.polygon(surf, (34, 120, 50),
                                [(cx, cy - sc), (cx - sc // 2, cy), (cx + sc // 2, cy)])
            pygame.draw.polygon(surf, (34, 120, 50),
                                [(cx, cy - sc // 2), (cx - sc * 0.7, cy + sc // 2),
                                 (cx + sc * 0.7, cy + sc // 2)])
            pygame.draw.rect(surf, (90, 60, 30), (cx - 4, cy + sc // 2, 8, 6))
        elif typ == "cadeau":
            pygame.draw.rect(surf, (210, 60, 60), (cx - sc // 2, cy - sc // 3, sc, sc * 2 // 3))
            pygame.draw.rect(surf, (250, 210, 80), (cx - 3, cy - sc // 3, 6, sc * 2 // 3))
            pygame.draw.rect(surf, (250, 210, 80), (cx - sc // 2, cy - 2, sc, 4))
        elif typ == "bougie":
            pygame.draw.rect(surf, (245, 240, 220), (cx - 5, cy - 2, 10, sc // 2 + 4))
            pygame.draw.ellipse(surf, (255, 200, 80), (cx - 4, cy - sc // 2 - 4, 8, 10))
        elif typ == "poisson":
            pygame.draw.ellipse(surf, (230, 90, 60), (cx - sc // 2, cy - sc // 4, sc, sc // 2))
            pygame.draw.polygon(surf, (188, 60, 40),
                                [(cx - sc // 2, cy), (cx - sc // 2 - 6, cy - 5),
                                 (cx - sc // 2 - 6, cy + 5)])
        elif typ == "etoile":
            pts = []
            for k in range(10):
                r = sc // 2 if k % 2 == 0 else sc // 4
                a = -math.pi / 2 + k * math.pi / 5
                pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
            pygame.draw.polygon(surf, (250, 220, 90), pts)
        elif typ == "bonhomme":
            pygame.draw.circle(surf, (250, 250, 250), (cx, cy - sc // 3), sc // 3)
            pygame.draw.circle(surf, (250, 250, 250), (cx, cy + sc // 4), sc // 4)
            pygame.draw.polygon(surf, (240, 140, 40),
                                [(cx, cy - sc // 3), (cx + 6, cy - sc // 3 - 3), (cx, cy - sc // 3 - 6)])

    def draw_mini_intro(self, title, instruction):
        surf = self.screen
        surf.fill((18, 24, 40))
        title_surf = self.font_play.render(title, True, (250, 210, 80))
        surf.blit(title_surf, ((WIDTH - title_surf.get_width()) // 2, MG_BOTTOM // 2 - 60))
        instruction_surf = self.font_med.render(instruction, True, (240, 232, 216))
        surf.blit(instruction_surf, ((WIDTH - instruction_surf.get_width()) // 2, MG_BOTTOM // 2))
        hint = self.font_small.render("La partie commence dans un instant…", True, (150, 150, 170))
        surf.blit(hint, ((WIDTH - hint.get_width()) // 2, MG_BOTTOM // 2 + 50))

    def draw_mem(self, t):
        surf = self.screen
        surf.fill((18, 24, 40))
        title = self.font_play.render("Memory de Noël — retrouvez les 6 paires !", True, (250, 210, 80))
        surf.blit(title, ((WIDTH - title.get_width()) // 2, 24))
        info = self.font_med.render(f"Coups : {self.mem['moves']}", True, (200, 200, 220))
        surf.blit(info, ((WIDTH - info.get_width()) // 2, 58))
        for i, card in enumerate(self.mem["cards"]):
            r = self.mem_card_rect(i)
            if card["face"] or card["done"]:
                pygame.draw.rect(surf, (240, 235, 220), r, border_radius=8)
                pygame.draw.rect(surf, (180, 60, 60) if card["done"] else (90, 110, 160),
                                 r, 3, border_radius=8)
                self.mem_draw_icon(surf, card["type"], r.centerx, r.centery,
                                   1.0 if card["done"] else 0.85)
            else:
                pygame.draw.rect(surf, (60, 80, 140), r, border_radius=8)
                pygame.draw.rect(surf, (100, 130, 200), r, 3, border_radius=8)
                q = self.font_play.render("?", True, (200, 220, 255))
                surf.blit(q, (r.centerx - q.get_width() // 2, r.centery - q.get_height() // 2))
        hint = self.font_small.render("Cliquez sur les cartes — ESC pour quitter", True, (150, 150, 170))
        surf.blit(hint, ((WIDTH - hint.get_width()) // 2, MG_BOTTOM + 20))

    def draw_mem_win(self, t):
        self.draw_mem(t)
        overlay = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
        overlay.fill((0, 0, 0, 140))
        self.screen.blit(overlay, (0, 0))
        b1 = self.font_play.render("BRAVO ! Toutes les paires trouvées !", True, (141, 224, 141))
        self.screen.blit(b1, ((WIDTH - b1.get_width()) // 2, HEIGHT // 2 - 40))
        b2 = self.font_med.render(f"En {self.mem['moves']} coups — ESC pour continuer", True, (240, 232, 216))
        self.screen.blit(b2, ((WIDTH - b2.get_width()) // 2, HEIGHT // 2 + 10))

    # -- mini-jeu Bataille de boules de neige ---------------------------------
    def init_snow(self):
        targets = []
        for i in range(SNOW_TARGETS):
            tx, ty = SNOW_SPAWN[i % len(SNOW_SPAWN)]
            targets.append({
                "x": tx * TILE + 16, "y": ty * TILE + 16,
                "vx": random.choice([-1, 1]) * (30 + i * 5),
                "vy": random.choice([-1, 1]) * (20 + i * 3),
                "r": 14, "hit": False, "t": random.random() * 10,
            })
        self.snow = {
            "targets": targets, "balls": [], "score": 0,
            "time": SNOW_TIME, "t": 0.0, "px": WIDTH // 2, "py": MG_BOTTOM - 40,
            "cd": 0.0,
        }
        self.set_music("rdc")

    def update_snow(self, dt, keys):
        s = self.snow
        s["t"] += dt
        s["time"] -= dt
        s["cd"] -= dt
        if keys[pygame.K_LEFT] or keys[pygame.K_q]:
            s["px"] -= 220 * dt
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            s["px"] += 220 * dt
        s["px"] = max(20, min(WIDTH - 20, s["px"]))
        for tgt in s["targets"]:
            if tgt["hit"]:
                continue
            tgt["t"] += dt
            tgt["x"] += tgt["vx"] * dt
            tgt["y"] += tgt["vy"] * dt
            if tgt["x"] < 30 or tgt["x"] > WIDTH - 30:
                tgt["vx"] *= -1
                tgt["x"] = max(30, min(WIDTH - 30, tgt["x"]))
            if tgt["y"] < 80 or tgt["y"] > MG_BOTTOM - 60:
                tgt["vy"] *= -1
                tgt["y"] = max(80, min(MG_BOTTOM - 60, tgt["y"]))
        for b in s["balls"][:]:
            b["y"] -= 320 * dt
            b["x"] += b.get("vx", 0) * dt
            for tgt in s["targets"]:
                if not tgt["hit"] and math.hypot(b["x"] - tgt["x"], b["y"] - tgt["y"]) < tgt["r"] + 6:
                    tgt["hit"] = True
                    s["score"] += 1
                    self.sfx("boom")
                    break
            if b["y"] < -10:
                s["balls"].remove(b)
        if s["score"] >= SNOW_TARGETS or s["time"] <= 0:
            self.state = "snowwin"
            self.snow_win_t = 0.0
            if s["score"] >= SNOW_TARGETS:
                self.sfx("fanfare")

    def snow_shoot(self):
        s = self.snow
        if s["cd"] > 0:
            return
        s["cd"] = 0.35
        s["balls"].append({"x": s["px"], "y": s["py"] - 14, "vx": 0})
        self.sfx("snow1")

    def draw_snow_game(self, t):
        surf = self.screen
        surf.fill((200, 220, 245))
        for i in range(60):
            pygame.draw.circle(surf, (255, 255, 255),
                               (int(i * 37 % WIDTH), int(i * 53 % (MG_BOTTOM))), 2)
        title = self.font_play.render("Bataille de boules de neige !", True, (40, 60, 120))
        surf.blit(title, ((WIDTH - title.get_width()) // 2, 16))
        info = self.font_med.render(f"Cibles : {self.snow['score']}/{SNOW_TARGETS}   Temps : {max(0, int(self.snow['time']))}s   ESPACE = lancer",
                                    True, (60, 60, 90))
        surf.blit(info, ((WIDTH - info.get_width()) // 2, 52))
        for tgt in self.snow["targets"]:
            if tgt["hit"]:
                continue
            wob = math.sin(tgt["t"] * 6) * 3
            pygame.draw.circle(surf, (250, 250, 250), (int(tgt["x"]), int(tgt["y"] + wob)), tgt["r"])
            pygame.draw.circle(surf, (200, 210, 230), (int(tgt["x"]), int(tgt["y"] + wob)), tgt["r"], 2)
            pygame.draw.circle(surf, (240, 140, 40), (int(tgt["x"]), int(tgt["y"] + wob - 4)), 3)
            pygame.draw.circle(surf, (30, 30, 30), (int(tgt["x"]) - 4, int(tgt["y"] + wob - 2)), 2)
            pygame.draw.circle(surf, (30, 30, 30), (int(tgt["x"]) + 4, int(tgt["y"] + wob - 2)), 2)
        for b in self.snow["balls"]:
            pygame.draw.circle(surf, (255, 255, 255), (int(b["x"]), int(b["y"])), 6)
            pygame.draw.circle(surf, (220, 230, 245), (int(b["x"]), int(b["y"])), 6, 1)
        px, py = self.snow["px"], self.snow["py"]
        pygame.draw.rect(surf, (138, 48, 48), (px - 8, py - 6, 16, 18), border_radius=4)
        pygame.draw.circle(surf, (232, 185, 138), (int(px), int(py - 12)), 7)
        pygame.draw.ellipse(surf, (46, 90, 52), (int(px) - 9, int(py - 22), 18, 6))

    def draw_snow_win(self, t):
        self.draw_snow_game(t)
        overlay = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
        overlay.fill((0, 0, 0, 140))
        self.screen.blit(overlay, (0, 0))
        if self.snow["score"] >= SNOW_TARGETS:
            msg = "BRAVO ! Toutes les cibles touchées !"
        else:
            msg = f"Temps écoulé — {self.snow['score']}/{SNOW_TARGETS} cibles."
        b1 = self.font_play.render(msg, True, (141, 224, 141) if self.snow["score"] >= SNOW_TARGETS else (250, 210, 80))
        self.screen.blit(b1, ((WIDTH - b1.get_width()) // 2, HEIGHT // 2 - 30))
        b2 = self.font_med.render("ESC pour continuer", True, (240, 232, 216))
        self.screen.blit(b2, ((WIDTH - b2.get_width()) // 2, HEIGHT // 2 + 16))

    # -- mini-jeu Cuisine de Noël (rythme) ------------------------------------
    def init_cuisine(self):
        self.cuisine = {"step": 0, "pos": 0.0, "speed": CUISINE_SPEED, "score": 0, "t": 0.0, "flash": 0.0}
        self.set_music("plat")

    def update_cuisine(self, dt):
        c = self.cuisine
        c["t"] += dt
        c["pos"] += c["speed"] * dt
        if c["flash"] > 0:
            c["flash"] -= dt
        if c["pos"] >= 1.0:
            c["pos"] = 1.0
            c["step"] += 1
            c["pos"] = 0.0
            if c["step"] >= CUISINE_STEPS:
                self.state = "cuisinewin"
                self.cuisine_win_t = 0.0
                self.sfx("fanfare")

    def cuisine_hit(self):
        c = self.cuisine
        if c["step"] >= CUISINE_STEPS:
            return
        d = abs(c["pos"] - 0.5)
        if d < 0.08:
            c["score"] += 3
            c["flash"] = 0.3
            self.sfx("sparkle")
        elif d < 0.18:
            c["score"] += 1
            c["flash"] = 0.2
            self.sfx("blip")
        else:
            self.sfx("hurt")
        c["step"] += 1
        c["pos"] = 0.0
        if c["step"] >= CUISINE_STEPS:
            self.state = "cuisinewin"
            self.cuisine_win_t = 0.0
            self.sfx("fanfare")

    def draw_cuisine(self, t):
        surf = self.screen
        surf.fill((50, 35, 25))
        title = self.font_play.render("Cuisine de Noël — appuyez sur E au bon moment !", True, (250, 210, 80))
        surf.blit(title, ((WIDTH - title.get_width()) // 2, 24))
        bar_x = 100
        bar_w = WIDTH - 200
        bar_y = HEIGHT // 2 - 20
        pygame.draw.rect(surf, (80, 60, 50), (bar_x, bar_y, bar_w, 40), border_radius=8)
        zone_x = bar_x + int(bar_w * 0.42)
        zone_w = int(bar_w * 0.16)
        flash_col = (141, 224, 141) if self.cuisine["flash"] > 0 else (100, 180, 100)
        pygame.draw.rect(surf, flash_col, (zone_x, bar_y, zone_w, 40), border_radius=4)
        ball_x = bar_x + int(bar_w * self.cuisine["pos"])
        pygame.draw.circle(surf, (250, 240, 220), (ball_x, bar_y + 20), 14)
        pygame.draw.circle(surf, (200, 60, 60), (ball_x, bar_y + 20), 6)
        info = self.font_med.render(f"Étape {min(self.cuisine['step'] + 1, CUISINE_STEPS)}/{CUISINE_STEPS}   Score : {self.cuisine['score']}",
                                    True, (240, 232, 216))
        surf.blit(info, ((WIDTH - info.get_width()) // 2, bar_y + 70))
        hint = self.font_small.render("E = frapper la pâte au bon moment — ESC pour quitter", True, (180, 170, 160))
        surf.blit(hint, ((WIDTH - hint.get_width()) // 2, MG_BOTTOM + 20))

    def draw_cuisine_win(self, t):
        self.draw_cuisine(t)
        overlay = pygame.Surface((WIDTH, HEIGHT), pygame.SRCALPHA)
        overlay.fill((0, 0, 0, 140))
        self.screen.blit(overlay, (0, 0))
        b1 = self.font_play.render(f"Bûche terminée ! Score : {self.cuisine['score']}", True, (141, 224, 141))
        self.screen.blit(b1, ((WIDTH - b1.get_width()) // 2, HEIGHT // 2 - 30))
        b2 = self.font_med.render("ESC pour continuer", True, (240, 232, 216))
        self.screen.blit(b2, ((WIDTH - b2.get_width()) // 2, HEIGHT // 2 + 16))

    # -- mini-jeu pacman sous la grande table --------------------------------
    def pac_wall(self, cx, cy):
        if cy < 0 or cy >= PAC_ROWS or cx < 0 or cx >= PAC_COLS:
            return True
        return PAC_MAZE[cy][cx] == "#"

    def pac_cells_of(self, k):
        out = []
        for y in range(PAC_ROWS):
            for x in range(PAC_COLS):
                if PAC_MAZE[y][x] == k:
                    out.append((x, y))
        return out

    def pac_center(self, cx, cy):
        return (PAC_X0 + cx * PAC_CELL + PAC_CELL / 2.0,
                PAC_Y0 + cy * PAC_CELL + PAC_CELL / 2.0)

    def pac_place(self, e, key):
        cx, cy = self.pac_cells_of(key)[0]
        e["x"], e["y"] = self.pac_center(cx, cy)
        e["dx"] = e["dy"] = 0

    def start_pac_intro(self):
        self.state = "pacintro"
        self.pac = {"intro_t": 0.0, "win_t": 0.0}
        self.pac_intro_t = 0.0
        self.pac_win_t = 0.0
        self.banner = ""

    def init_pac(self):
        self.pac = {
            "p": {"x": 0.0, "y": 0.0, "dx": 0, "dy": 0, "wx": 0, "wy": 0},
            "cat": {"x": 0.0, "y": 0.0, "dx": 0, "dy": 0},
            "fish": [{"cx": cx, "cy": cy, "got": False, "pop_t": 0.0}
                     for (cx, cy) in self.pac_cells_of("F")],
            "hearts": 3, "got": 0, "freeze": 0.8,
        }
        self.pac_place(self.pac["p"], "P")
        self.pac_place(self.pac["cat"], "C")
        self.banner = ("Récupérez les 6 poissons sans vous faire attraper "
                       "par Moustache !")
        self.set_music("pac")  # musique dediee du mini-jeu pacman

    def pac_pick_pac(self, cx, cy):
        p = self.pac["p"]
        if (p["wx"] or p["wy"]) and \
                not self.pac_wall(cx + p["wx"], cy + p["wy"]):
            return (p["wx"], p["wy"])
        if (p["dx"] or p["dy"]) and \
                not self.pac_wall(cx + p["dx"], cy + p["dy"]):
            return (p["dx"], p["dy"])
        return None

    def pac_pick_cat(self, cx, cy):
        c = self.pac["cat"]
        dirs = [(dx, dy) for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1))
                if not self.pac_wall(cx + dx, cy + dy)]
        if not dirs:
            return None
        cand = [d for d in dirs if d[0] != -c["dx"] or d[1] != -c["dy"]]
        pool = cand if cand else dirs
        p = self.pac["p"]
        pcx = int((p["x"] - PAC_X0 - PAC_CELL / 2.0) / PAC_CELL + 0.5)
        pcy = int((p["y"] - PAC_Y0 - PAC_CELL / 2.0) / PAC_CELL + 0.5)
        if random.random() < 0.2:
            return pool[int(random.random() * len(pool)) % len(pool)]
        pool.sort(key=lambda d: abs(cx + d[0] - pcx) + abs(cy + d[1] - pcy))
        return pool[0]

    def pac_step(self, e, sp, choose):
        cx = int((e["x"] - PAC_X0 - PAC_CELL / 2.0) / PAC_CELL + 0.5)
        cy = int((e["y"] - PAC_Y0 - PAC_CELL / 2.0) / PAC_CELL + 0.5)
        ctr = self.pac_center(cx, cy)
        near = abs(e["x"] - ctr[0]) < sp and abs(e["y"] - ctr[1]) < sp
        # on decide une seule fois par case, au passage de son centre (ou a
        # l'arret) : sinon une entite posee pile sur un centre est re-snapee
        # a chaque frame (|x - centre| <= sp) et ne peut plus quitter sa case
        # (bug v51 : pacman et chat immobiles) ; et il faut decider AVANT de
        # franchir la frontiere suivante pour ne jamais traverser un mur.
        undecided = cx != e.get("dcx") or cy != e.get("dcy")
        if near and (undecided or (e["dx"] == 0 and e["dy"] == 0)):
            e["x"], e["y"] = ctr
            nd = choose(cx, cy)
            if nd:
                e["dx"], e["dy"] = nd
            if self.pac_wall(cx + e["dx"], cy + e["dy"]):
                e["dx"] = e["dy"] = 0
            e["dcx"], e["dcy"] = cx, cy
        e["x"] = max(PAC_X0 + 2, min(PAC_X0 + PAC_BW - 2, e["x"] + e["dx"] * sp))
        e["y"] = max(PAC_Y0 + 2, min(PAC_Y0 + PAC_BH - 2, e["y"] + e["dy"] * sp))

    def update_pac(self, keys):
        pac = self.pac
        if pac["freeze"] > 0:
            pac["freeze"] -= 1.0 / 60.0
            return
        ax = (1 if _pk(keys, pygame.K_RIGHT, pygame.K_d) else 0) - \
             (1 if _pk(keys, pygame.K_LEFT, pygame.K_q) else 0)
        ay = (1 if _pk(keys, pygame.K_DOWN, pygame.K_s) else 0) - \
             (1 if _pk(keys, pygame.K_UP, pygame.K_z, pygame.K_w) else 0)
        p = pac["p"]
        if ax or ay:
            p["wx"], p["wy"] = ax, ay
        # demi-tour immediat
        if (p["wx"] and p["wx"] == -p["dx"]) or \
                (p["wy"] and p["wy"] == -p["dy"]):
            p["dx"], p["dy"] = p["wx"], p["wy"]
        self.pac_step(p, PAC_SP, self.pac_pick_pac)
        self.pac_step(pac["cat"], PAC_CAT_SP + pac["got"] * PAC_CAT_ACC,
                      self.pac_pick_cat)
        for f in pac["fish"]:
            if f["got"]:
                f["pop_t"] += 1.0 / 60.0
                continue
            c = self.pac_center(f["cx"], f["cy"])
            if math.hypot(p["x"] - c[0], p["y"] - c[1]) < PAC_CELL * 0.45:
                f["got"] = True
                pac["got"] += 1
                self.sfx("waka")
                if pac["got"] >= len(pac["fish"]):
                    self.state = "pacwin"
                    self.pac_win_t = 0.0
                    self.sfx("fanfare")
                    self.set_music("fish")
                    return
        if math.hypot(p["x"] - pac["cat"]["x"],
                      p["y"] - pac["cat"]["y"]) < PAC_CELL * 0.6:
            pac["hearts"] -= 1
            self.sfx("hurt")
            if pac["hearts"] <= 0:
                self.init_pac()
                self.banner = "Moustache rit ! On retente votre chance..."
                return
            self.banner = ("Aïe ! Encore %d coeur%s !" %
                           (pac["hearts"], "s" if pac["hearts"] > 1 else ""))
            self.pac_place(p, "P")
            self.pac_place(pac["cat"], "C")
            p["wx"] = p["wy"] = 0
            pac["freeze"] = 1.0

    def finish_pac(self):
        self.fish_found = True
        self.state = "win"
        self.banner = "Vous avez trouvé les poissons !"
        self.journal.append(
            "[TROUVÉ] Sous la grande table du grenier : le vieil AQUARIUM ! "
            "Les six petits poissons récupérés au nez de Moustache... "
            "Joyeux Noël !")
        self.set_music("jingle")  # belle musique de Noel pour la fin

    def pac_draw_cat(self, surf, x, y, t, k=1.0):
        col = (232, 154, 60)
        pygame.draw.ellipse(surf, col,
                            (x - 12 * k, y - 5 * k, 24 * k, 18 * k))
        pygame.draw.circle(surf, col, (int(x), int(y - 6 * k)), int(8 * k))
        pygame.draw.polygon(surf, col,
                            [(x - 7 * k, y - 10 * k), (x - 4 * k, y - 17 * k),
                             (x - 1 * k, y - 10 * k)])
        pygame.draw.polygon(surf, col,
                            [(x + 7 * k, y - 10 * k), (x + 4 * k, y - 17 * k),
                             (x + 1 * k, y - 10 * k)])
        tail_x = 18 * k
        tail_y = -8 * k + math.sin(t / 150) * 4 * k
        pygame.draw.line(surf, col, (int(x + 11 * k), int(y + 4 * k)),
                         (int(x + tail_x), int(y + tail_y)), max(2, int(3 * k)))
        pygame.draw.rect(surf, (36, 26, 32),
                         (x - 4 * k, y - 8 * k, 2 * k, 2 * k))
        pygame.draw.rect(surf, (36, 26, 32),
                         (x + 2 * k, y - 8 * k, 2 * k, 2 * k))
        pygame.draw.rect(surf, (255, 255, 255),
                         (x - 5 * k, y - 3 * k, 3 * k, 2 * k))
        pygame.draw.rect(surf, (255, 255, 255),
                         (x + 2 * k, y - 3 * k, 3 * k, 2 * k))

    def pac_draw_fish(self, surf, x, y, t, k, pop=0.0):
        if pop:
            r = int(4 + pop * 26)
            if r > 0:
                pygame.draw.circle(surf, (250, 210, 80),
                                   (int(x), int(y)), r, 2)
            return
        bob = math.sin(t / 200 + k * 1.3) * 2
        col = (232, 106, 74) if k % 2 else (240, 176, 60)
        pygame.draw.ellipse(surf, col, (x - 7, y + bob - 4.5, 14, 9))
        pygame.draw.polygon(surf, col,
                            [(x - 6, y + bob), (x - 11, y - 4 + bob),
                             (x - 11, y + 4 + bob)])
        pygame.draw.rect(surf, (24, 20, 32), (x + 3, y - 2 + bob, 2, 2))

    def draw_pac(self, t):
        surf = self.screen
        surf.fill((11, 9, 18))
        pac = self.pac
        if self.state == "pacintro":
            t1 = self.font_play.render("Moustache garde l'aquarium !", True,
                                       (250, 210, 80))
            surf.blit(t1, ((WIDTH - t1.get_width()) // 2, 92))
            self.pac_draw_cat(surf, WIDTH // 2, HEIGHT // 2 - 40, t, 3)
            t2 = self.font_big.render("Récupérez les 6 poissons", True,
                                      (240, 232, 216))
            t3 = self.font_big.render("sans vous faire attraper !", True,
                                      (240, 232, 216))
            surf.blit(t2, ((WIDTH - t2.get_width()) // 2, HEIGHT // 2 + 80))
            surf.blit(t3, ((WIDTH - t3.get_width()) // 2, HEIGHT // 2 + 122))
            t4 = self.font_med.render("Flèches ou ZQSD pour nager", True,
                                      (154, 148, 168))
            surf.blit(t4, ((WIDTH - t4.get_width()) // 2, HEIGHT // 2 + 220))
            return
        t1 = self.font_title.render("Moustache garde l'aquarium !", True,
                                    (250, 210, 80))
        surf.blit(t1, ((WIDTH - t1.get_width()) // 2, 18))
        hud = self.font_big.render(
            "Poissons %d/6   %s" % (pac["got"], "♥" * max(0, pac["hearts"])),
            True, (240, 232, 216))
        surf.blit(hud, ((WIDTH - hud.get_width()) // 2, 58))
        pygame.draw.rect(surf, (14, 12, 28),
                         (PAC_X0 - 6, PAC_Y0 - 6, PAC_BW + 12, PAC_BH + 12))
        for cy in range(PAC_ROWS):
            for cx in range(PAC_COLS):
                if not self.pac_wall(cx, cy):
                    continue
                x = PAC_X0 + cx * PAC_CELL
                y = PAC_Y0 + cy * PAC_CELL
                pygame.draw.rect(surf, (38, 48, 110),
                                 (x + 1, y + 1, PAC_CELL - 2, PAC_CELL - 2))
                pygame.draw.rect(surf, (74, 88, 176),
                                 (x + 1, y + 1, PAC_CELL - 2, 3))
        pygame.draw.rect(surf, (138, 109, 59),
                         (PAC_X0 - 6, PAC_Y0 - 6, PAC_BW + 12, PAC_BH + 12), 2)
        for k, f in enumerate(pac["fish"]):
            c = self.pac_center(f["cx"], f["cy"])
            self.pac_draw_fish(surf, c[0], c[1], t, k,
                               f["pop_t"] if f["got"] else 0)
        if self.state == "pacwin":
            b1 = self.font_play.render("BRAVO ! Les 6 poissons sont récupérés !",
                                       True, (141, 224, 141))
            surf.blit(b1, ((WIDTH - b1.get_width()) // 2, HEIGHT // 2 - 46))
            b2 = self.font_big.render("Ils retrouvent leur aquarium, bien au "
                                      "chaud.", True, (240, 232, 216))
            surf.blit(b2, ((WIDTH - b2.get_width()) // 2, HEIGHT // 2 + 14))
            for k in range(6):
                fx = WIDTH // 2 - 105 + k * 42
                fy = HEIGHT // 2 + 96 + math.sin(t / 220 + k) * 6
                self.pac_draw_fish(surf, fx, fy, t, k, 0)
        else:
            if pac["freeze"] <= 0 or math.sin(t / 60) > 0:
                p = pac["p"]
                pr = max(6, int(PAC_CELL * 0.42))
                ang = 0.0
                if p["dx"] < 0:
                    ang = math.pi
                elif p["dy"] < 0:
                    ang = -math.pi / 2
                elif p["dy"] > 0:
                    ang = math.pi / 2
                m = (0.2 + 0.18 * math.sin(t / 70)) * math.pi
                pts = [(p["x"], p["y"])]
                steps = 24
                for i in range(steps + 1):
                    a = m + (math.pi * 2 - 2 * m) * i / steps + ang
                    pts.append((p["x"] + math.cos(a) * pr,
                                p["y"] + math.sin(a) * pr))
                pygame.draw.polygon(surf, (250, 210, 80), pts)
            if pac["freeze"] <= 0 or math.sin(t / 50) > 0:
                self.pac_draw_cat(surf, pac["cat"]["x"], pac["cat"]["y"], t,
                                  PAC_CELL / 28.0)

    def interact(self):
        if self.state != "play":
            return
        px0, py0 = self.player.rect.center
        self.glow = 0.7
        self.fx_ring(px0, py0, (250, 222, 150))
        self.fx_spark(px0, py0, 10)
        self.sfx("search")
        self.sfx("dig")
        for key, c in CLUES.items():
            if key in self.clues_left and self.near(c["pos"], c["floor"]):
                self.clues_left.discard(key)
                self.journal.append("Indice — " + c["name"] + " : " + c["text"])
                self.dialog = ("Indice — " + c["name"], c["text"])
                self.state = "dialog"
                self.sfx("bubble")
                self.fx_spark(px0, py0, 16)
                self.sfx("chime")
                self.banner = "Indice noté dans le journal (J)."
                return
        for key, s in SUSPECTS.items():
            if key not in self.heard and self.near(suspect_pos(s, pygame.time.get_ticks() / 1000), s["floor"]):
                self.heard.add(key)
                self.journal.append(s["testimony"])
                self.dialog = (s["name"], s["testimony"])
                self.state = "dialog"
                self.sfx("bubble")
                self.banner = "Témoignage noté dans le journal (J)."
                return
        # petits cadeaux caches a denicher en fouillant
        for gi, gft in enumerate(HIDDEN_GIFTS):
            if gi in self.gifts_found:
                continue
            if gft["floor"] == self.floor and self.near(gft["pos"], gft["floor"]):
                self.gifts_found.add(gi)
                self.sfx("sparkle")
                self.fx_spark(px0, py0, 18)
                self.journal.append(
                    "[CADEAU] Un petit cadeau caché déniché : %s ! (%d/%d)"
                    % (gft["key"], len(self.gifts_found), len(HIDDEN_GIFTS)))
                self.banner = ("Petit cadeau caché découvert ! (%d/%d) — "
                               "il attend sous le sapin"
                               % (len(self.gifts_found), len(HIDDEN_GIFTS)))
                return
        # lieux a fouiller (les poissons ne s'y trouvent JAMAIS)
        for spot in SEARCH_SPOTS:
            if not self.near(spot["pos"], spot["floor"]):
                continue
            deja = spot["key"] in self.searched
            self.searched.add(spot["key"])
            self.journal.append(
                "[FOUILLE] %s — %s" % (spot["name"],
                                       "Déjà fouillé, rien de neuf." if deja else spot["text"]))
            self.dialog = (spot["name"],
                           ("Déjà fouillé ici ! " if deja else "") + spot["text"])
            self.state = "dialog"
            self.fx_puff(px0, py0, (188, 168, 138), 8)   # poussière de fouille
            self.fx_spark(px0, py0, 6 if deja else 14)   # petites étincelles
            self.fx_ring(px0, py0, (250, 222, 150))
            if not deja:
                self.sfx("sparkle")
            self.sfx("dig")
            return
        if not self.fish_found and self.floor == 2:
            px, py = self.player.rect.center
            if abs(px - TABLE[0]) < 44 and abs(py - TABLE[1]) < 44:
                # Moustache garde l'aquarium : mini-jeu pacman sous la table !
                self.start_pac_intro()
                return
        # mini-jeu Memory de Noël : salle de jeux (étage 2) — toute la pièce
        if self.floor == 2 and self.zone_at() == "Salle de jeux":
            self.state = "memintro"
            self.mem_intro_t = 0.0
            self.banner = "Une partie de Memory de Noël ?"
            return
        # mini-jeu Bataille de neige : cour ou jardin (RDC extérieur) — toute la zone
        zone = self.zone_at()
        if self.floor == 0 and zone in ("Cour", "Jardin"):
            self.state = "snowintro"
            self.snow_intro_t = 0.0
            self.banner = "Bataille de boules de neige !"
            return
        # mini-jeu Cuisine de Noël : près de la cuisinière (RDC) — toute la cuisine
        if self.floor == 0 and zone == "Cuisine":
            self.state = "cuisineintro"
            self.cuisine_intro_t = 0.0
            self.banner = "Préparez la bûche de Noël !"
            return
        self.fx_puff(px0, py0, (180, 180, 190), 4)
        self.banner = "Rien à fouiller ici."

    # -- effets visuels (bonus de fouille, neige, escalier, porte) ------------
    def fx_spark(self, x, y, n, cols=((250, 210, 80), (255, 246, 216), (255, 184, 77))):
        for i in range(n):
            a = random.random() * math.pi * 2
            sp = 20 + random.random() * 70
            L = 0.55 + random.random() * 0.4
            self.fx.append({"k": "spark", "x": x, "y": y,
                            "vx": math.cos(a) * sp, "vy": math.sin(a) * sp - 20,
                            "life": L, "max": L, "r": 1.5 + random.random() * 2,
                            "col": cols[i % len(cols)]})

    def fx_ring(self, x, y, col=(250, 222, 150)):
        self.fx.append({"k": "ring", "x": x, "y": y, "life": 0.5, "max": 0.5,
                        "r": 6.0, "col": col})

    def fx_puff(self, x, y, col=(235, 240, 250), n=4):
        for i in range(n):
            L = 0.5 + random.random() * 0.35
            self.fx.append({"k": "puff", "x": x + (random.random() - 0.5) * 12,
                            "y": y + (random.random() - 0.5) * 6,
                            "vx": (random.random() - 0.5) * 24,
                            "vy": -8 - random.random() * 16,
                            "life": L, "max": L, "r": 2.5 + random.random() * 2.5,
                            "col": col})

    def fx_sweep(self):
        px, py = self.player.rect.center
        self.fx_ring(px, py, (150, 200, 255))
        f = 1 if self.player.facing == "right" else (-1 if self.player.facing == "left" else 0)
        for i in range(10):
            L = 0.35 + random.random() * 0.3
            self.fx.append({"k": "spark", "x": px + f * 8, "y": py - 4,
                            "vx": f * (60 + random.random() * 70),
                            "vy": -18 + random.random() * 36,
                            "life": L, "max": L, "r": 1.5 + random.random() * 1.5,
                            "col": (207, 230, 255) if i % 2 else (255, 255, 255)})

    def update_fx(self, dt):
        if self.glow > 0:
            self.glow = max(0.0, self.glow - 1.4 * dt)
        for i in range(len(self.fx) - 1, -1, -1):
            f = self.fx[i]
            f["life"] -= dt
            if f["life"] <= 0:
                del self.fx[i]
                continue
            if f["k"] == "spark":
                f["vy"] += 90 * dt
                f["x"] += f["vx"] * dt
                f["y"] += f["vy"] * dt
            elif f["k"] == "puff":
                f["vy"] -= 14 * dt
                f["x"] += f["vx"] * dt
                f["y"] += f["vy"] * dt
            elif f["k"] == "ring":
                f["r"] += 150 * dt

    def draw_fx(self, surf):
        if self.glow > 0:
            px, py = self.player.rect.center
            halo = pygame.Surface((240, 240), pygame.SRCALPHA)
            for rr in range(120, 4, -8):
                a = int(90 * self.glow * (1.0 - rr / 120.0))
                if a > 0:
                    pygame.draw.circle(halo, (255, 224, 150, a), (120, 120), rr)
            surf.blit(halo, (px - 120, py - 120), special_flags=pygame.BLEND_RGB_ADD)
        for f in self.fx:
            a = max(0.0, f["life"] / f["max"])
            c = f["col"]
            if f["k"] == "ring":
                if f["r"] >= 2:
                    pygame.draw.circle(surf, (int(c[0] * (0.35 + 0.65 * a)),
                                              int(c[1] * (0.35 + 0.65 * a)),
                                              int(c[2] * (0.35 + 0.65 * a))),
                                       (int(f["x"]), int(f["y"])), int(f["r"]), 2)
            else:
                col = (int(c[0] * a), int(c[1] * a), int(c[2] * a))
                pygame.draw.circle(surf, col, (int(f["x"]), int(f["y"])), max(1, int(f["r"])))

    def step_fx(self):
        if self.zone_at() in OUTSIDE:
            self.step_alt = not self.step_alt
            self.sfx("snow1" if self.step_alt else "snow2")
            px, py = self.player.rect.center
            self.fx_puff(px, py + 8, (235, 240, 250), 3)
        else:
            self.step_alt = not self.step_alt
            self.sfx("step1" if self.step_alt else "step2")

    def try_chase(self):
        """Coup de balai : chasse l'animal farceur à portée (3 coups = déguerpit)."""
        px, py = self.player.rect.center
        for c in CRITTERS:
            if c["gone"] or c["floor"] != self.floor:
                continue
            if math.hypot(c["x"] - px, c["y"] - py) > 56:
                continue
            c["scares"] += 1
            dx, dy = c["x"] - px, c["y"] - py
            d = math.hypot(dx, dy) or 1
            c["fdx"], c["fdy"] = dx / d, dy / d
            c["flee_t"] = 0.7
            self.sfx("broom")
            if c["key"] == "chat" and c["scares"] == 1:
                self.start_plat_intro()
            if c["key"] == "souris" and c["scares"] == 1:
                self.start_ark_intro()
            if c["key"] == "araignee" and c["scares"] == 1:
                self.start_inv_intro()
            if c["scares"] >= 3:
                c["gone"] = True
                self.banner = "(coup de balai !) " + c["msgs"][2]
            else:
                self.banner = "Coup de balai ! " + c["msgs"][c["scares"] - 1]
            return True
        return False

    # -- audio ----------------------------------------------------------------

    def sfx(self, name):
        if not AUDIO["ok"]:
            return
        s = AUDIO["sfx"].get(name)
        if s is not None:
            try:
                AUDIO["chan_sfx"].play(s)
            except Exception:
                pass

    def set_music(self, name):
        self.music_name = name if name in SONGS else None
        self.music_idx = 0
        self.music_next = pygame.time.get_ticks() + 60
        if AUDIO["ok"]:
            try:
                AUDIO["chan_music"].stop()
            except Exception:
                pass

    def set_music_floor(self, f):
        """Changement d'etage : petit creux de volume puis nouvelle musique."""
        if AUDIO["ok"]:
            try:
                AUDIO["chan_music"].set_volume(0.10)
            except Exception:
                pass
        self.set_music(("rdc", "etage1", "etage2")[f])
        if AUDIO["ok"]:
            try:
                AUDIO["chan_music"].set_volume(0.35)
            except Exception:
                pass

    def music_update(self):
        """Séquenceur musical (en ms), appelé à chaque frame."""
        if not AUDIO["ok"] or not self.music_name:
            return
        song = SONGS[self.music_name]
        beat = 60000.0 / song["bpm"]
        now = pygame.time.get_ticks()
        try:
            while self.music_next <= now:
                midi, beats = song["notes"][self.music_idx]
                dur = beats * beat
                if midi > 0:
                    key = (midi, max(20, int(dur * 0.92)), song["wave"])
                    snd = AUDIO["notes"].get(key)
                    if snd is None:
                        snd = _snd(_synth(_midi(midi), key[1], song["wave"], 0.7))
                        AUDIO["notes"][key] = snd
                    AUDIO["chan_music"].play(snd)
                    # ligne de basse : la meme note deux octaves dessous, ronde
                    bkey = (midi - 24, max(20, int(dur * 0.85)), "sine")
                    bsnd = AUDIO["notes"].get(bkey)
                    if bsnd is None:
                        bsnd = _snd(_synth(_midi(midi - 24), bkey[1], "sine", 0.5))
                        AUDIO["notes"][bkey] = bsnd
                    AUDIO["chan_music"].play(bsnd)
                self.music_next += dur
                self.music_idx += 1
                if self.music_idx >= len(song["notes"]):
                    if song.get("once"):
                        self.music_name = None
                        break
                    self.music_idx = 0
        except Exception:
            self.music_name = None

    # -- niveau bonus « Moustache » (plateforme) ---------------------------

    # -- écran-titre + intro BD ---------------------------------------------

    def start_intro(self):
        self.state = "intro"
        self.intro_t = 0.0
        ensure_audio()
        self.set_music("jingle")

    def end_intro(self):
        self.state = "play"
        self.intro_t = 0.0
        self.set_music_floor(self.floor)
        self.banner = ("Retrouvez les six petits poissons disparus ! "
                       "Fouillez (E), interrogez, puis suivez les indices.")

    def _flake_sprite(self, arm):
        """Petit flocon a 6 branches pre-rendu (surface SRCALPHA)."""
        size = int(arm * 2 * 1.5) + 6
        spr = pygame.Surface((size, size), pygame.SRCALPHA)
        c = size // 2
        col = (240, 246, 255, 235)
        lw = max(1, int(arm * 0.2))
        for a in range(6):
            ang = a * math.pi / 3
            dx, dy = math.cos(ang), math.sin(ang)
            pygame.draw.line(spr, col, (c, c), (c + dx * arm, c + dy * arm), lw)
            bx, by = c + dx * arm * 0.62, c + dy * arm * 0.62
            for sgn in (-1, 1):
                ba = ang + sgn * math.pi / 3.2
                pygame.draw.line(spr, col, (bx, by),
                                 (bx + math.cos(ba) * arm * 0.36, by + math.sin(ba) * arm * 0.36), lw)
        return spr

    def _night_sky(self, t, with_garlands=False):
        scr = self.screen
        if self.plat_sky is None:
            sky = pygame.Surface((VIEW_W, VIEW_H))
            for yy in range(VIEW_H):
                f = yy / (VIEW_H - 1)
                pygame.draw.line(sky, (int(10 + 27 * f), int(14 + 30 * f), int(42 + 46 * f)),
                                 (0, yy), (VIEW_W, yy))
            self.plat_sky = sky
        scr.blit(self.plat_sky, (0, 0))
        for i in range(70):
            sx = (math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH
            sy = (math.sin(i * 23.7) * 0.5 + 0.5) * HEIGHT
            b = 0.25 + 0.5 * abs(math.sin(t / 0.7 + i))
            pygame.draw.rect(scr, (int(255 * b), int(255 * b), int(240 * b)), (sx, sy, 2, 2))
        pygame.draw.circle(scr, (244, 236, 208), (WIDTH - 110, 90), 34)
        pygame.draw.circle(scr, (37, 44, 88), (WIDTH - 124, 80), 30)
        # flocons : vrais flocons a 6 branches, gros, qui tournoient et se
        # balancent en descendant (chute lente + balancement + rotation)
        if self._flake_sprites is None:
            self._flake_sprites = [self._flake_sprite(8 + layer * 5) for layer in range(3)]
        for i in range(64):
            layer = i % 3
            fy = ((i * 197) % (HEIGHT + 60) + t * (22 + layer * 14)) % (HEIGHT + 60) - 30
            sway = math.sin(t / 1.9 + i * 1.7) * (26 + layer * 18)
            fx = ((math.sin(i * 91.7) * 0.5 + 0.5) * WIDTH + sway + WIDTH) % WIDTH
            rot = t / 2.4 * (1 if i % 2 else -1) + i
            img = pygame.transform.rotate(self._flake_sprites[layer], math.degrees(rot) % 360)
            img.set_alpha(int(255 * (0.4 + layer * 0.2)))
            scr.blit(img, img.get_rect(center=(int(fx), int(fy))))
        if with_garlands:
            fest = [(230, 90, 90), (250, 210, 80), (120, 220, 120), (110, 160, 250)]
            for row in range(2):
                y_base = 26 + row * 64
                amp = 26 + row * 4
                pts = [(x, y_base + math.sin((x / WIDTH) * math.pi * 4) * amp + row * 8)
                       for x in range(0, WIDTH + 1, 8)]
                pygame.draw.lines(scr, (70, 58, 34), False, pts, 3)
                for i in range(13):
                    x = i / 12 * WIDTH
                    y = y_base + math.sin((x / WIDTH) * math.pi * 4) * amp + row * 8 + 15
                    pygame.draw.circle(scr, fest[(i + row * 2 + int(t / 0.45)) % 4], (int(x), int(y)), 7)

    def draw_title(self, t):
        scr = self.screen
        self._night_sky(t, with_garlands=True)
        cx = WIDTH // 2
        if self._title_t0 is None:
            self._title_t0 = t
        ft = t - self._title_t0

        def ctxt(s, font, color, y):
            ts = font.render(s, True, color)
            scr.blit(ts, (cx - ts.get_width() // 2, y))

        # Version bien visible en haut de l'ecran-titre
        if self._font_ver_big is None:
            self._font_ver_big = pygame.font.SysFont("monospace", 56, bold=True)
        ctxt("v69", self._font_ver_big, (250, 210, 80), 30)

        # Titre qui tombe du ciel, mot par mot, avec gravite, rebond et impact
        if self._title_big is None:
            self._title_big = pygame.font.SysFont("georgia", 70, bold=True)
        title_lines = [("3,", "rue", "Coli,"), ("le", "mystère"), ("de", "la", "nuit", "de", "Noël")]
        title_y = (HEIGHT // 2 - 300, HEIGHT // 2 - 220, HEIGHT // 2 - 140)
        word_idx = 0
        space_w = self._title_big.size(" ")[0]
        for li, words in enumerate(title_lines):
            widths = [self._title_big.size(w)[0] for w in words]
            total_w = sum(widths) + space_w * (len(words) - 1)
            wx = cx - total_w // 2
            for wi, word in enumerate(words):
                wcx = wx + widths[wi] // 2
                delay = 0.15 + word_idx * 0.16
                dur = 0.5
                p = min(1.0, max(0.0, (ft - delay) / dur))
                if p > 0:
                    final_y = title_y[li]
                    since_land = ft - delay - dur
                    if since_land < 0:
                        y = final_y - int((1 - p * p) * 640)
                    else:
                        y = final_y - int(abs(math.sin(since_land * 15)) * 20 * math.exp(-since_land * 7))
                    ts = self._title_big.render(word, True, (250, 210, 80))
                    halo = pygame.Surface((ts.get_width() + 28, ts.get_height() + 22), pygame.SRCALPHA)
                    pygame.draw.rect(halo, (250, 210, 80, 56), halo.get_rect(), border_radius=18)
                    scr.blit(halo, (wcx - halo.get_width() // 2, y - 10))
                    scr.blit(ts, (wcx - ts.get_width() // 2, y))
                    # Fracas a l'impact : onde de choc + poussiere
                    if 0 <= since_land < 0.4:
                        ip = since_land / 0.4
                        col = (250, 210, 80, int((1 - ip) * 220))
                        ring = pygame.Surface((WIDTH, 120), pygame.SRCALPHA)
                        pygame.draw.ellipse(ring, col,
                                            (wcx - int(24 + ip * widths[wi] * 0.75), 60 - int(7 + ip * 16),
                                             int((24 + ip * widths[wi] * 0.75) * 2), int((7 + ip * 16) * 2)),
                                            max(1, int(5 * (1 - ip))))
                        scr.blit(ring, (0, final_y - 50))
                        for d in range(6):
                            a = (d / 6) * math.pi * 2
                            dx = wcx + math.cos(a) * (20 + ip * 60)
                            dy = final_y + 6 + math.sin(a) * (6 + ip * 20) - ip * 14
                            pygame.draw.circle(scr, (240, 232, 216), (int(dx), int(dy)),
                                               max(1, int(3 * (1 - ip))))
                wx += widths[wi] + space_w
                word_idx += 1
        # Accroche en fondu apres la chute (le « 3, rue Coli » est dans le titre)
        sub_a = min(1.0, max(0.0, (ft - 2.4) / 0.6))
        if sub_a > 0:
            if self._title_accr is None:
                self._title_accr = pygame.font.SysFont("georgia", 34, italic=True)
            ctxt("Fouille, interroge les habitants,", self._title_accr, (122, 200, 240),
                 HEIGHT // 2 + 20)
            ctxt("et méfie-toi des animaux farceurs !", self._title_accr, (122, 200, 240),
                 HEIGHT // 2 + 72)
        # Le bouton JOUER n'apparait qu'apres 4 secondes
        if ft >= 4.0:
            glow = 0.75 + 0.25 * math.sin(t / 0.3)
            pygame.draw.rect(scr, (46, 90, 52), (cx - 150, HEIGHT // 2 + 130, 300, 78))
            pygame.draw.rect(scr, (int(250 * glow), int(210 * glow), int(80 * glow)),
                             (cx - 150, HEIGHT // 2 + 130, 300, 78), 5)
            ctxt("JOUER", self.font_play, (255, 255, 255), HEIGHT // 2 + 150)
        self._title_critters(scr, t)
        if self._font_ver is None:
            self._font_ver = pygame.font.SysFont("monospace", 20, bold=True)
        vs = self._font_ver.render("v69", True, (138, 132, 160))
        scr.blit(vs, (WIDTH - vs.get_width() - 16, HEIGHT - vs.get_height() - 14))

    def _title_critters(self, scr, t):
        """Les trois animaux farceurs se baladent sur l'ecran-titre, en 1.5x."""
        k = 1.5
        # -- l'araignee pend a son fil (legere balancoire) --
        spx = int(WIDTH * 0.24)
        surf = pygame.Surface((150, 150), pygame.SRCALPHA)
        self._draw_spider(surf, 75, 4, t)
        surf = pygame.transform.smoothscale(surf, (int(150 * k), int(150 * k)))
        scr.blit(surf, (spx - int(75 * k), 116 - int(4 * k)))
        # -- Moustache le chat traverse (gauche -> droite) --
        cat_x = int((t * 45) % (WIDTH + 360)) - 180
        cat_y = HEIGHT - 92 + int(math.sin(t / 0.11) * 2)
        surf = pygame.Surface((140, 70), pygame.SRCALPHA)
        self._draw_cat(surf, 70, 40, t)
        surf = pygame.transform.smoothscale(surf, (int(140 * k), int(70 * k)))
        scr.blit(surf, (cat_x - int(70 * k), cat_y - int(40 * k)))
        # -- la souris file en sens inverse (droite -> gauche) --
        m_x = WIDTH - (int((t * 80) % (WIDTH + 280)) - 140)
        m_y = HEIGHT - 64 + int(math.sin(t / 0.08) * 1.5)
        surf = pygame.Surface((80, 40), pygame.SRCALPHA)
        self._draw_mouse(surf, 30, 15, t)
        surf = pygame.transform.smoothscale(surf, (int(80 * k), int(40 * k)))
        scr.blit(surf, (m_x - int(30 * k), m_y - int(15 * k)))

    def _draw_spider(self, s, cx, top, t):
        """Araignee : le fil part de (cx, top)."""
        spy = int(top + 78 + math.sin(t / 0.62) * 26)
        pygame.draw.line(s, (196, 204, 222), (cx, top), (cx, spy - 10), 2)
        for l in range(4):
            wig = math.sin(t / 0.26 + l * 1.4) * 5
            ly = spy - 10 + l * 7
            pygame.draw.line(s, (28, 24, 34), (cx, spy), (cx - 18 - l * 2, int(ly + wig * 0.5)), 3)
            pygame.draw.line(s, (28, 24, 34), (cx, spy), (cx + 18 + l * 2, int(ly + wig * 0.5)), 3)
        pygame.draw.ellipse(s, (28, 24, 34), (cx - 13, spy - 10, 26, 20))
        pygame.draw.circle(s, (28, 24, 34), (cx, spy - 11), 7)
        pygame.draw.circle(s, (232, 228, 240), (cx - 3, spy - 12), 2)
        pygame.draw.circle(s, (232, 228, 240), (cx + 3, spy - 12), 2)

    def _draw_cat(self, s, cx, cy, t):
        """Moustache le chat, centre du corps (cx, cy)."""
        pts = [(cx - 22, cy - 4),
               (cx - 42, cy - 10 + int(math.sin(t / 0.2) * 8)),
               (cx - 48, cy - 26)]
        pygame.draw.lines(s, (58, 51, 64), False, pts, 5)
        for l in range(4):
            lx = cx - 14 + l * 11
            ph = math.sin(t / 0.09 + l * 1.6) * 3
            pygame.draw.rect(s, (58, 51, 64), (lx, int(cy + 6 + ph * 0.4), 4, 12))
        pygame.draw.ellipse(s, (58, 51, 64), (cx - 22, cy - 12, 44, 24))
        pygame.draw.circle(s, (58, 51, 64), (cx + 20, cy - 10), 10)
        pygame.draw.polygon(s, (58, 51, 64), [(cx + 12, cy - 17), (cx + 14, cy - 28), (cx + 20, cy - 19)])
        pygame.draw.polygon(s, (58, 51, 64), [(cx + 22, cy - 20), (cx + 27, cy - 29), (cx + 29, cy - 18)])
        pygame.draw.circle(s, (184, 224, 122), (cx + 17, cy - 11), 2)
        pygame.draw.circle(s, (184, 224, 122), (cx + 24, cy - 11), 2)
        pygame.draw.ellipse(s, (42, 37, 48), (cx - 9, cy - 9, 6, 10))
        pygame.draw.ellipse(s, (42, 37, 48), (cx + 1, cy - 8, 6, 10))

    def _draw_mouse(self, s, cx, cy, t):
        """Souris, centre du corps (cx, cy)."""
        pygame.draw.line(s, (141, 133, 152), (cx + 10, cy + 1),
                         (cx + 34, cy + 4 + int(math.sin(t / 0.15) * 5)), 3)
        pygame.draw.ellipse(s, (141, 133, 152), (cx - 12, cy - 7, 24, 14))
        pygame.draw.circle(s, (141, 133, 152), (cx - 10, cy - 2), 5)
        pygame.draw.circle(s, (141, 133, 152), (cx - 12, cy - 7), 3)
        pygame.draw.circle(s, (232, 160, 168), (cx - 13, cy - 7), 1)
        pygame.draw.circle(s, (32, 28, 38), (cx - 13, cy - 3), 1)

    def draw_intro(self, t):
        scr = self.screen
        scr.fill((16, 20, 38))
        for i in range(40):
            sx = (math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH
            sy = (math.sin(i * 23.7) * 0.5 + 0.5) * HEIGHT
            b = 0.2 + 0.4 * abs(math.sin(t / 0.7 + i))
            pygame.draw.rect(scr, (int(255 * b), int(255 * b), int(240 * b)), (sx, sy, 2, 2))
        page = min(2, int(self.intro_t / 2.4))
        k = min(1.0, (self.intro_t - page * 2.4) / 0.35)
        y_off = int((1 - k) * 40)
        cx = WIDTH // 2
        py0 = HEIGHT // 2 - 10 - 206 + y_off

        def ctxt(s, font, color, y):
            ts = font.render(s, True, color)
            scr.blit(ts, (cx - ts.get_width() // 2, y))

        pygame.draw.rect(scr, (10, 10, 10), (cx - 326, py0 - 10, 652, 432))
        pygame.draw.rect(scr, (245, 241, 230), (cx - 316, py0, 632, 412))
        pygame.draw.rect(scr, (21, 21, 21), (cx - 316, py0, 632, 412), 6)
        for i in range(10):
            for j in range(8):
                pygame.draw.circle(scr, (208, 204, 193),
                                   (cx - 296 + i * 12, py0 + 20 + j * 12), 2)
        if page == 0:
            ctxt("Nuit de Noël…", self.font_big, (68, 68, 68), py0 + 30)
            ctxt("3, rue Coli", self.font_title, (21, 21, 21), py0 + 82)
            pygame.draw.rect(scr, (44, 44, 52), (cx - 110, py0 + 216, 220, 110))
            pygame.draw.polygon(scr, (44, 44, 52), [(cx - 130, py0 + 216), (cx, py0 + 136),
                                                    (cx + 130, py0 + 216)])
            pygame.draw.rect(scr, (250, 210, 80), (cx - 34, py0 + 246, 68, 52))
            pygame.draw.rect(scr, (21, 21, 21), (cx - 34, py0 + 246, 68, 52), 4)
            pygame.draw.line(scr, (21, 21, 21), (cx, py0 + 246), (cx, py0 + 298), 4)
            pygame.draw.line(scr, (21, 21, 21), (cx - 34, py0 + 272), (cx + 34, py0 + 272), 4)
            ctxt("Une veille de Noël bien tranquille…", self.font_med, (68, 68, 68), py0 + 348)
        elif page == 1:
            bx, by = cx, py0 + 96
            pygame.draw.polygon(scr, (230, 90, 90), [
                (bx + math.cos(i * math.pi / 8) * (46 if i % 2 else 92),
                 by + math.sin(i * math.pi / 8) * (46 if i % 2 else 92))
                for i in range(16)])
            ctxt("!!!", self.font_title, (255, 255, 255), by - 26)
            ctxt("Terrible nouvelle !", self.font_title, (21, 21, 21), py0 + 174)
            ctxt("Les six petits poissons ont disparu !", self.font_med, (179, 55, 47), py0 + 236)
            pygame.draw.rect(scr, (90, 134, 184), (cx - 90, py0 + 296, 180, 80), 5)
            pygame.draw.rect(scr, (222, 236, 250), (cx - 85, py0 + 301, 170, 70))
            ctxt("?", self.font_big, (21, 21, 21), py0 + 312)
        else:
            ctxt("Menez l'enquête !", self.font_title, (21, 21, 21), py0 + 40)
            ctxt("Fouillez (E), interrogez les 6 habitants,", self.font_med, (51, 51, 51), py0 + 112)
            ctxt("recoupez les indices… et découvrez", self.font_med, (51, 51, 51), py0 + 148)
            ctxt("où les six petits poissons se cachent !", self.font_med, (51, 51, 51), py0 + 184)
            ctxt("Et méfiez-vous des animaux farceurs !", self.font_med, (179, 55, 47), py0 + 240)
            pygame.draw.circle(scr, (21, 21, 21), (cx + 150, py0 + 324), 34, 8)
            pygame.draw.line(scr, (21, 21, 21), (cx + 174, py0 + 348), (cx + 208, py0 + 382), 8)
        ctxt("Touchez l'écran pour continuer", self.font_small, (138, 132, 160), HEIGHT - 38)
        vs = self.font_small.render("v69", True, (106, 100, 128))
        scr.blit(vs, (WIDTH - vs.get_width() - 16, HEIGHT - vs.get_height() - 12))
        for i in range(3):
            pygame.draw.circle(scr, (250, 210, 80) if i == page else (74, 74, 94),
                               (cx - 20 + i * 20, HEIGHT - 60), 4)

    def start_plat_intro(self):
        self.state = "platintro"
        self.plat_intro_t = 0.0
        self.banner = ""

    def init_plat(self):
        self.plat = {
            "p": {"x": 2 * 32, "y": 13 * 32 - 28, "w": 20, "h": 28, "vx": 0.0, "vy": 0.0,
                  "ground": False, "face": 1},
            "cats": [{"hx": c[0], "range": c[2], "x": c[0] * 32 + 4.0, "y": c[1] * 32 + 14,
                      "dir": -1, "dead": False} for c in PLAT["cats"]],
            "gifts": [{"tx": g[0], "ty": g[1], "got": False} for g in PLAT["gifts"]],
            "cam": 0.0, "cam_y": max(0.0, PLAT["H"] * 32 - MG_BOTTOM / PLAT_S),
            "hearts": 3, "got": 0, "invuln_t": 0.0,
            "safe_x": 2 * 32, "safe_y": 13 * 32 - 28,
        }
        self.plat_flakes = [[random.random() * WIDTH, random.random() * HEIGHT,
                             0.35 + random.random() * 0.9, random.random() * math.pi * 2]
                            for _ in range(70)]
        self.banner = "Ecrasez les petits chats, attrapez les cadeaux, atteignez l'etoile !"
        self.set_music("plat")

    def plat_hurt(self):
        pl = self.plat
        if pl["invuln_t"] > 0:
            return
        pl["invuln_t"] = 1.2
        self.sfx("hurt")
        pl["hearts"] -= 1
        pl["p"]["vy"] = -7
        if pl["hearts"] <= 0:
            pl["hearts"] = 3
            qp = pl["p"]
            qp["x"], qp["y"] = 2 * 32, 13 * 32 - 28
            qp["vx"] = qp["vy"] = 0.0
            self.banner = "Moustache rit ! On recommence..."
        else:
            self.banner = "Aie ! Encore %d coeur%s !" % (
                pl["hearts"], "s" if pl["hearts"] > 1 else "")

    def finish_plat(self):
        self.set_music_floor(self.floor)
        self.state = "play"
        self.banner = "Indice bonus noté au journal (J) !"
        self.journal.append("[BONUS etoile] Moustache file toujours vers le GRENIER, "
                            "droit sur le vieil aquarium !")
        chat = next(c for c in CRITTERS if c["key"] == "chat")
        chat["x"] = chat["home"][0] * TILE + 16
        chat["y"] = chat["home"][1] * TILE + 16
        chat["flee_t"] = 0.8
        chat["fdx"], chat["fdy"] = 1.0, 0.0
        self.player.rect.center = (int(chat["x"]) - 34, int(chat["y"]) + 4)
        self.cam = None
        self.cam_floor = -1

    # -- niveau bonus \u00ab souris \u00bb (casse-briques / arkanoid) ----------------
    # Premier coup de balai sur la souris : boule de No\u00ebl -> niveau Arkanoid.
    # Raquette-tra\u00eeneau, boule de No\u00ebl, briques-colis ; cadeaux qui tombent :
    # rouge = canon (E), or = canon double, vert = raquette double ; les
    # briques \u00e9toil\u00e9es explosent en multiballes ; l'indice est pour l'enqu\u00eate.

    def start_ark_intro(self):
        self.state = "arkintro"
        self.ark_intro_t = 0.0
        self.banner = ""

    def init_ark(self):
        bricks = []
        for r in range(ARK["ROWS"]):
            for c in range(ARK["COLS"]):
                kind, bonus = "n", None
                if (r, c) in ARK_GIFTS:
                    kind, bonus = "g", ARK_GIFTS[(r, c)]
                elif (r, c) in ARK_EXPLO:
                    kind = "x"
                bricks.append({"x": ARK["LEFT"] + c * (ARK["BW"] + ARK["GAP"]),
                               "y": ARK["TOP"] + r * (ARK["BH"] + 4),
                               "w": ARK["BW"], "h": ARK["BH"], "cx": c, "cy": r,
                               "kind": kind, "bonus": bonus})
        self.ark = {"bricks": bricks, "left": len(bricks),
                    "pad": {"x": WIDTH / 2, "w": 120, "gun": 0, "cool": 0},
                    "pad2t": 0, "balls": [], "bullets": [], "drops": [], "hearts": 3}
        self.ark_flakes = [[random.random() * WIDTH, random.random() * HEIGHT,
                            0.4 + random.random(), random.random() * math.pi * 2]
                           for _ in range(50)]
        self.stick_ark_ball()
        self.banner = ("Cassez les briques ! Cadeaux : rouge = canon, "
                       "or = canon double, vert = raquette double.")
        self.set_music("ark")

    def stick_ark_ball(self):
        self.ark["balls"] = [{"x": self.ark["pad"]["x"], "y": MG_BOTTOM - 30 - 10,
                              "vx": 0.0, "vy": 0.0, "stuck": 90}]

    def shoot_ark(self):
        for b in self.ark["balls"]:
            if b["stuck"] > 0:
                b["stuck"] = 0
                b["vx"], b["vy"] = 3.2, -7.2
                self.sfx("laser")
                return
        pad = self.ark["pad"]
        if pad["gun"] > 0 and pad["cool"] <= 0:
            pad["cool"] = 16
            py = MG_BOTTOM - 30 - 16
            if pad["gun"] == 1:
                self.ark["bullets"].append({"x": pad["x"], "y": py})
            else:
                self.ark["bullets"].append({"x": pad["x"] - 14, "y": py})
                self.ark["bullets"].append({"x": pad["x"] + 14, "y": py})

    def hit_brick(self, br, src):
        if br not in self.ark["bricks"]:
            return
        self.ark["bricks"].remove(br)
        self.ark["left"] -= 1
        self.sfx("blip")
        if br["kind"] == "g":
            self.ark["drops"].append({"x": br["x"] + br["w"] / 2,
                                      "y": br["y"] + br["h"] / 2,
                                      "bonus": br["bonus"]})
        if br["kind"] == "x":
            self.explode(br["cx"], br["cy"], src == "ball")

    def explode(self, cx, cy, multiball):
        self.sfx("boom")
        if multiball:
            bx = ARK["LEFT"] + cx * (ARK["BW"] + ARK["GAP"]) + ARK["BW"] / 2
            by = ARK["TOP"] + cy * (ARK["BH"] + 4) + ARK["BH"] / 2
            for s in (-1, 1):
                if len(self.ark["balls"]) >= 6:
                    break
                self.ark["balls"].append({"x": bx, "y": by,
                                          "vx": s * 3, "vy": -4.2, "stuck": 0})
        q = [(cx, cy)]
        seen = {(cx, cy)}
        while q:
            qx, qy = q.pop(0)
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    c2, r2 = qx + dc, qy + dr
                    if not (0 <= c2 < ARK["COLS"] and 0 <= r2 < ARK["ROWS"]):
                        continue
                    if (c2, r2) in seen:
                        continue
                    seen.add((c2, r2))
                    br = next((b for b in self.ark["bricks"]
                               if b["cx"] == c2 and b["cy"] == r2), None)
                    if br is None:
                        continue
                    self.ark["bricks"].remove(br)
                    self.ark["left"] -= 1
                    if br["kind"] == "g":
                        self.ark["drops"].append({"x": br["x"] + br["w"] / 2,
                                                  "y": br["y"] + br["h"] / 2,
                                                  "bonus": br["bonus"]})
                    if br["kind"] == "x":
                        q.append((c2, r2))

    # -- niveau bonus \u00ab araign\u00e9e \u00bb (invasion / space invaders) -------------
    # Premier coup de balai sur l'araign\u00e9e : elle tisse sa toile -> invaders.
    # Bonhomme de neige lanceur, araign\u00e9es qui descendent ; cadeaux : rouge =
    # tir double, or = tir triple, bleu = bouclier ; l'indice est pour l'enqu\u00eate.

    def start_inv_intro(self):
        self.state = "invintro"
        self.inv_intro_t = 0.0
        self.banner = ""

    def init_inv(self):
        aliens = []
        for r in range(INV["ROWS"]):
            for c in range(INV["COLS"]):
                kind = "reine" if r == 0 else ("araignee" if r < 3 else "bebe")
                aliens.append({"cx": c, "cy": r, "kind": kind, "alive": True,
                               "bonus": INV_BONUS.get((r, c))})
        self.inv = {"aliens": aliens, "left": len(aliens),
                    "p": {"x": WIDTH / 2, "w": 46},
                    "fx": 0.0, "fy": 0.0, "dir": 1,
                    "shots": [], "bombs": [], "drops": [],
                    "bunkers": [{"x": 180, "hp": 6}, {"x": WIDTH / 2, "hp": 6},
                                {"x": WIDTH - 180, "hp": 6}],
                    "hearts": 3, "gun": 0, "gun_t": 0,
                    "shield": False, "shield_t": 0,
                    "cool": 0, "hurt_t": 0.0}
        self.banner = ("Eclatez les toiles ! Rouge = tir double, "
                       "or = tir triple, bleu = bouclier.")
        self.set_music("inv")

    def alien_xy(self, a):
        return (INV["LEFT"] + self.inv["fx"] + a["cx"] * (INV["CW"] + INV["GX"]),
                INV["TOP"] + self.inv["fy"] + a["cy"] * (INV["CH"] + INV["GY"]))

    def shoot_inv(self):
        if self.inv["cool"] > 0:
            return
        self.inv["cool"] = 18
        self.sfx("laser")
        py = MG_BOTTOM - 78
        px = self.inv["p"]["x"]
        if self.inv["gun"] == 0:
            self.inv["shots"].append({"x": px, "y": py, "vx": 0.0})
        elif self.inv["gun"] == 1:
            self.inv["shots"].append({"x": px - 12, "y": py, "vx": 0.0})
            self.inv["shots"].append({"x": px + 12, "y": py, "vx": 0.0})
        else:
            self.inv["shots"].append({"x": px, "y": py, "vx": 0.0})
            self.inv["shots"].append({"x": px - 14, "y": py + 6, "vx": -1.6})
            self.inv["shots"].append({"x": px + 14, "y": py + 6, "vx": 1.6})

    def hit_alien(self, a):
        if not a["alive"]:
            return False
        a["alive"] = False
        self.sfx("alien")
        self.inv["left"] -= 1
        if a["bonus"]:
            ax, ay = self.alien_xy(a)
            self.inv["drops"].append({"x": ax + INV["CW"] / 2,
                                      "y": ay + INV["CH"] / 2, "kind": a["bonus"]})
        return True

    def hit_player(self):
        if self.inv["hurt_t"] > 0:
            return
        self.inv["hurt_t"] = 1.2
        self.sfx("hurt")
        self.inv["hearts"] -= 1
        if self.inv["hearts"] <= 0:
            self.init_inv()
            self.banner = "L'araign\u00e9e rit ! On recommence..."
        else:
            self.banner = ("Aie ! Encore " + str(self.inv["hearts"]) + " coeur"
                           + ("s" if self.inv["hearts"] > 1 else "") + " !")

    def update_inv(self, keys):
        if self.state != "inv":
            return
        invd = self.inv
        total = INV["ROWS"] * INV["COLS"]
        # bonhomme de neige lanceur
        dx = 0
        if keys[pygame.K_LEFT] or keys[pygame.K_q] or keys[pygame.K_a]:
            dx -= 1
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            dx += 1
        invd["p"]["x"] = max(26 + invd["p"]["w"] / 2,
                             min(invd["p"]["x"] + dx * 5, WIDTH - 26 - invd["p"]["w"] / 2))
        if invd["cool"] > 0:
            invd["cool"] -= 1
        if invd["gun_t"] > 0:
            invd["gun_t"] -= 1
            if invd["gun_t"] == 0:
                invd["gun"] = 0
        if invd["shield_t"] > 0:
            invd["shield_t"] -= 1
            if invd["shield_t"] == 0:
                invd["shield"] = False
        if invd["hurt_t"] > 0:
            invd["hurt_t"] -= 1 / 60
        # la toile avance et descend
        speed = 0.45 + (1 - invd["left"] / total) * 2.6
        invd["fx"] += invd["dir"] * speed
        min_x = INV["LEFT"] + invd["fx"]
        max_x = min_x + (INV["COLS"] - 1) * (INV["CW"] + INV["GX"]) + INV["CW"]
        if min_x < 24 or max_x > WIDTH - 24:
            invd["dir"] *= -1
            invd["fy"] += 16
        # invasion : la toile touche le sol -> repoussee et un coeur en moins
        for a in invd["aliens"]:
            if not a["alive"]:
                continue
            _, ay = self.alien_xy(a)
            if ay + INV["CH"] > INV["LINE"]:
                invd["fy"] = 0
                self.hit_player()
                break
        # les araignees lachent des gouttes de soie
        if random.random() < 0.012 + (1 - invd["left"] / total) * 0.02:
            alive = [a for a in invd["aliens"] if a["alive"]]
            if alive:
                a = random.choice(alive)
                ax, ay = self.alien_xy(a)
                invd["bombs"].append({"x": ax + INV["CW"] / 2, "y": ay + INV["CH"]})
        # boules de neige
        for s in list(invd["shots"]):
            s["x"] += s["vx"]
            s["y"] -= 8
            if s["y"] < 60 or s["x"] < 0 or s["x"] > WIDTH:
                invd["shots"].remove(s)
                continue
            for a in invd["aliens"]:
                if not a["alive"]:
                    continue
                ax, ay = self.alien_xy(a)
                if (ax - 3 <= s["x"] <= ax + INV["CW"] + 3
                        and ay - 3 <= s["y"] <= ay + INV["CH"] + 3):
                    self.hit_alien(a)
                    if s in invd["shots"]:
                        invd["shots"].remove(s)
                    break
        # gouttes de soie -> bunkers de neige / bonhomme de neige
        by = MG_BOTTOM - 140
        for b in list(invd["bombs"]):
            b["y"] += 3.2 + (1 - invd["left"] / total)
            if b["y"] > HEIGHT + 10:
                invd["bombs"].remove(b)
                continue
            blocked = False
            for bk in invd["bunkers"]:
                if bk["hp"] <= 0:
                    continue
                w = 20 + bk["hp"] * 5
                h = 8 + bk["hp"] * 2.2
                if abs(b["x"] - bk["x"]) < w and by - h < b["y"] < by + h:
                    bk["hp"] -= 1
                    blocked = True
                    break
            if blocked:
                invd["bombs"].remove(b)
                continue
            if (invd["hurt_t"] <= 0 and abs(b["x"] - invd["p"]["x"]) < invd["p"]["w"] / 2 + 6
                    and MG_BOTTOM - 92 < b["y"] < MG_BOTTOM - 40):
                if invd["shield"]:
                    invd["shield"] = False
                    invd["shield_t"] = 0
                else:
                    self.hit_player()
                invd["bombs"].remove(b)
        # cadeaux qui tombent -> attrapes par le bonhomme de neige
        for d in list(invd["drops"]):
            d["y"] += 2.2
            if d["y"] > MG_BOTTOM + 20:
                invd["drops"].remove(d)
                continue
            if (abs(d["x"] - invd["p"]["x"]) < invd["p"]["w"] / 2 + 14
                    and abs(d["y"] - (MG_BOTTOM - 58)) < 22):
                if d["kind"] == "double":
                    invd["gun"], invd["gun_t"] = 1, 720
                elif d["kind"] == "triple":
                    invd["gun"], invd["gun_t"] = 2, 720
                elif d["kind"] == "shield":
                    invd["shield"], invd["shield_t"] = True, 720
                invd["drops"].remove(d)
                self.sfx("sparkle")
                self.banner = ("Tir double !" if d["kind"] == "double"
                               else "Tir triple !" if d["kind"] == "triple"
                               else "Bouclier !")
        # victoire : toile entierement deecharree
        if invd["left"] <= 0:
            self.sfx("fanfare")
            self.state = "invwin"
            self.inv_win_t = 0.0

    def finish_inv(self):
        self.set_music_floor(self.floor)
        self.state = "play"
        self.banner = "Indice bonus not\u00e9 au journal (J) !"
        self.journal.append("[BONUS toiles] L'araign\u00e9e, dehors, tisse sa toile au "
                            "GRENIER : des bulles d'AQUARIUM s'y accrochent !")
        ar = next(c for c in CRITTERS if c["key"] == "araignee")
        ar["x"] = ar["home"][0] * TILE + 16
        ar["y"] = ar["home"][1] * TILE + 16
        ar["flee_t"] = 0.8
        ar["fdx"], ar["fdy"] = 1.0, 0.0
        self.player.rect.center = (int(ar["x"]) - 34, int(ar["y"]) + 4)
        self.cam = None
        self.cam_floor = -1

    def draw_inv(self, t):
        scr = self.screen

        def ctxt(s, font, color, y):
            ts = font.render(s, True, color)
            scr.blit(ts, (WIDTH // 2 - ts.get_width() // 2, y))

        if self.state == "invintro":
            # transition surprise : la toile se tisse sur l'ecran
            scr.fill((11, 9, 18))
            k = min(1.0, self.inv_intro_t / 2.4)
            cx, cy = WIDTH // 2, HEIGHT // 2
            for i in range(16):
                a = i * math.pi / 8
                pygame.draw.line(scr, (215, 215, 230),
                                 (cx, cy),
                                 (cx + math.cos(a) * 700 * k, cy + math.sin(a) * 700 * k), 1)
            for s2 in range(1, 8):
                rr = 90 * s2 * k
                if rr < 8:
                    continue
                pts = []
                for i in range(17):
                    a = i * math.pi / 8
                    r2 = rr * (0.86 + 0.14 * (i % 2))
                    pts.append((cx + math.cos(a) * r2, cy + math.sin(a) * r2 * 0.9))
                pygame.draw.lines(scr, (215, 215, 230), True, pts, 1)
            # petite araignee qui descend au centre
            sy = cy - 120 + 130 * k
            pygame.draw.line(scr, (201, 194, 214), (cx, cy - 150), (cx, sy - 9), 1)
            pygame.draw.ellipse(scr, (44, 36, 48), (cx - 12, sy - 9, 24, 18))
            pygame.draw.circle(scr, (44, 36, 48), (cx, int(sy - 10)), 6)
            for s3 in (-2, -1, 1, 2):
                pygame.draw.lines(scr, (74, 66, 82), False, [
                    (cx, sy), (cx + s3 * 10, sy - 7 + abs(s3)), (cx + s3 * 16, sy + 8)], 2)
            ctxt("L'araign\u00e9e n'a pas aim\u00e9 le balai !", self.font_title, (232, 226, 240), cy - 200)
            ctxt("Elle tisse sa toile sur tout le grenier...", self.font_med, (207, 200, 220), cy + 184)
            ctxt("Eclatez les toiles ! Cadeaux : rouge = tir double (E),",
                 self.font_med, (168, 159, 188), cy + 222)
            ctxt("or = tir triple, bleu = bouclier. Ne les laissez pas descendre !",
                 self.font_med, (168, 159, 188), cy + 252)
            return

        # grenier : bois sombre, poutres, guirlande, coin de toile
        if self.inv_sky is None:
            sky = pygame.Surface((VIEW_W, VIEW_H))
            for yy in range(VIEW_H):
                f = yy / (VIEW_H - 1)
                pygame.draw.line(sky, (int(23 + 16 * f), int(16 + 11 * f), int(25 - 11 * f)),
                                 (0, yy), (VIEW_W, yy))
            self.inv_sky = sky
        scr.blit(self.inv_sky, (0, 0))
        pygame.draw.rect(scr, (44, 32, 24), (0, 0, WIDTH, 24))
        pygame.draw.rect(scr, (44, 32, 24), (0, 86, WIDTH, 10))
        for x in range(40, WIDTH, 160):
            pygame.draw.rect(scr, (32, 23, 17), (x, 24, 10, 62))
        fest = ((230, 90, 90), (58, 160, 80), (250, 210, 80))
        for i, x in enumerate(range(10, WIDTH, 46)):
            pygame.draw.circle(scr, fest[i % 3],
                               (x, int(40 + math.sin(x / 90) * 6)), 4)
        for i in range(1, 5):
            pygame.draw.arc(scr, (200, 200, 215), (0, 0, i * 92, i * 92), 0, math.pi / 2, 1)
        for i in range(26):
            px = (math.sin(i * 71.3) * 0.5 + 0.5) * WIDTH
            py = (math.sin(i * 37.7) * 0.5 + 0.5) * HEIGHT
            b = 0.08 + 0.14 * abs(math.sin(t / 0.9 + i))
            pygame.draw.rect(scr, (int(255 * b) + 40, int(240 * b) + 30, 30),
                             (px, py, 2, 2))
        # araignees de la toile
        for a in self.inv["aliens"]:
            if not a["alive"]:
                continue
            ax, ay = self.alien_xy(a)
            s = 0.72 if a["kind"] == "bebe" else (1.1 if a["kind"] == "reine" else 1.0)
            cx2 = ax + INV["CW"] / 2
            cy2 = ay + INV["CH"] / 2 + math.sin(t / 0.3 + a["cx"]) * 2
            pygame.draw.line(scr, (215, 215, 230), (cx2, ay - 12), (cx2, cy2 - 12 * s), 1)
            leg_col = (201, 154, 46) if a["kind"] == "reine" else (74, 66, 82)
            for leg in (-2, -1, 1, 2):
                pygame.draw.lines(scr, leg_col, False, [
                    (cx2, cy2),
                    (cx2 + leg * 10 * s, cy2 - 7 * s + math.sin(t / 0.2 + leg + a["cx"]) * 2),
                    (cx2 + leg * 15 * s, cy2 + 8 * s)], 2)
            body = ((217, 169, 46) if a["kind"] == "reine"
                    else (106, 98, 114) if a["kind"] == "bebe" else (60, 52, 68))
            pygame.draw.ellipse(scr, body, (cx2 - 13 * s, cy2 + 3 * s - 10 * s,
                                            26 * s, 20 * s))
            pygame.draw.circle(scr, body, (int(cx2), int(cy2 - 9 * s)), int(6 * s))
            pygame.draw.circle(scr, (255, 90, 90),
                               (int(cx2 - 2.5 * s), int(cy2 - 10 * s)), 2)
            pygame.draw.circle(scr, (255, 90, 90),
                               (int(cx2 + 2.5 * s), int(cy2 - 10 * s)), 2)
            if a["bonus"]:
                halo = ((230, 90, 90) if a["bonus"] == "double"
                        else (250, 210, 80) if a["bonus"] == "triple" else (90, 176, 230))
                pygame.draw.circle(scr, halo, (int(cx2), int(cy2)), int(21 * s), 2)
        # gouttes de soie
        for b in self.inv["bombs"]:
            pygame.draw.line(scr, (215, 215, 230),
                             (b["x"], b["y"] - 18), (b["x"], b["y"] - 5), 1)
            pygame.draw.circle(scr, (201, 194, 214), (int(b["x"]), int(b["y"])), 4)
        # bunkers de neige
        by = MG_BOTTOM - 140
        for bk in self.inv["bunkers"]:
            if bk["hp"] <= 0:
                continue
            w = 20 + bk["hp"] * 5
            h = 8 + bk["hp"] * 2.2
            pygame.draw.polygon(scr, (238, 243, 250), [
                (bk["x"] - w, by + h), (bk["x"], by - h), (bk["x"] + w, by + h)])
            if bk["hp"] < 6:
                pygame.draw.line(scr, (130, 150, 180),
                                 (bk["x"] - 6, by - h * 0.4), (bk["x"] + 2, by + h * 0.4), 1)
        # boules de neige
        for s4 in self.inv["shots"]:
            pygame.draw.circle(scr, (246, 249, 255), (int(s4["x"]), int(s4["y"])), 4)
        # cadeaux qui tombent
        drop_cols = {"double": (230, 90, 90), "triple": (217, 178, 58), "shield": (90, 176, 230)}
        for d in self.inv["drops"]:
            ddx, ddy = int(d["x"]), int(d["y"])
            pygame.draw.rect(scr, drop_cols.get(d["kind"], (217, 178, 58)),
                             (ddx - 10, ddy - 8, 20, 16))
            pygame.draw.rect(scr, (255, 255, 255), (ddx - 2, ddy - 8, 4, 16))
            pygame.draw.rect(scr, (255, 255, 255), (ddx - 10, ddy - 2, 20, 4))
        # bonhomme de neige lanceur
        px2 = self.inv["p"]["x"]
        py2 = MG_BOTTOM - 58
        blink = self.inv["hurt_t"] > 0 and int(t * 10) % 2 == 0
        if not blink:
            pygame.draw.rect(scr, (138, 133, 120), (px2 - 4, py2 - 48, 8, 16))
            pygame.draw.circle(scr, (242, 245, 250), (int(px2), int(py2)), 16)
            pygame.draw.circle(scr, (242, 245, 250), (int(px2), int(py2 - 22)), 11)
            pygame.draw.rect(scr, (192, 57, 43), (px2 - 9, py2 - 28, 18, 4))
            pygame.draw.circle(scr, (192, 57, 43), (int(px2), int(py2 - 27)), 9)
            pygame.draw.circle(scr, (32, 36, 44), (int(px2 - 4), int(py2 - 24)), 2)
            pygame.draw.circle(scr, (32, 36, 44), (int(px2 + 4), int(py2 - 24)), 2)
            pygame.draw.polygon(scr, (224, 138, 58), [
                (px2, py2 - 21), (px2 + 9, py2 - 19), (px2, py2 - 17)])
        if self.inv["shield"]:
            pygame.draw.circle(scr, (90, 176, 230),
                               (int(px2), int(py2 - 16)),
                               int(36 + math.sin(t * 6.6) * 2), 3)
        # HUD : coeurs, toiles restantes, bonus actifs
        for i in range(3):
            self.plat_heart(26 + i * 26, 62, 18, i < self.inv["hearts"])
        ts = self.font_small.render("Toiles : " + str(self.inv["left"]) + "/"
                                    + str(INV["ROWS"] * INV["COLS"]), True, (240, 232, 216))
        scr.blit(ts, (100, 56))
        bonus_txt = ""
        if self.inv["gun"] == 1:
            bonus_txt = "Tir double (E)"
        elif self.inv["gun"] == 2:
            bonus_txt = "Tir triple (E)"
        if self.inv["shield"]:
            bonus_txt += ("  \u00b7  " if bonus_txt else "") + "Bouclier !"
        if bonus_txt:
            ts = self.font_small.render(bonus_txt, True, (250, 210, 80))
            scr.blit(ts, (WIDTH - ts.get_width() - 14, 56))
        if self.state == "invwin":
            k = min(1.0, self.inv_win_t / 0.5)
            ov = pygame.Surface((VIEW_W, VIEW_H), pygame.SRCALPHA)
            ov.fill((8, 7, 12, int(140 * k)))
            scr.blit(ov, (0, 0))
            ctxt("Bravo ! La toile est d\u00e9chir\u00e9e...", self.font_play,
                 (250, 210, 80), HEIGHT // 2 - 96)
            ctxt("L'araign\u00e9e, dehors, a l\u00e2ch\u00e9 un INDICE pour l'enqu\u00eate !",
                 self.font_med, (240, 232, 216), HEIGHT // 2 - 16)
            ctxt("INDICE : sa toile accroche des bulles... au GRENIER,", self.font_clue,
                 (250, 210, 80), HEIGHT // 2 + 46)
            ctxt("c\u00f4t\u00e9 l'AQUARIUM !", self.font_clue,
                 (250, 210, 80), HEIGHT // 2 + 78)
            ctxt("(J pour le journal \u00b7 E : continuer)", self.font_small,
                 (154, 148, 168), HEIGHT // 2 + 118)

    def update_ark(self, keys):
        if self.state != "ark":
            return
        ark = self.ark
        pad = ark["pad"]
        R = 9
        if ark["pad2t"] > 0:
            ark["pad2t"] -= 1
            pad["w"] = 200
        else:
            pad["w"] = 120
        if pad["cool"] > 0:
            pad["cool"] -= 1
        dx = 0
        if keys[pygame.K_LEFT] or keys[pygame.K_q] or keys[pygame.K_a]:
            dx -= 1
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            dx += 1
        pad["x"] = max(pad["w"] / 2 + 8, min(pad["x"] + dx * 6.5, WIDTH - pad["w"] / 2 - 8))
        # balles
        for b in list(ark["balls"]):
            if b["stuck"] > 0:
                b["x"], b["y"] = pad["x"], MG_BOTTOM - 30 - 10
                b["stuck"] -= 1
                if b["stuck"] == 0:
                    b["vx"], b["vy"] = 3.2, -7.2
                continue
            b["x"] += b["vx"]
            b["y"] += b["vy"]
            if b["x"] < 8 + R:
                b["x"] = 8 + R
                b["vx"] = abs(b["vx"])
            if b["x"] > WIDTH - 8 - R:
                b["x"] = WIDTH - 8 - R
                b["vx"] = -abs(b["vx"])
            if b["y"] < 70 + R:
                b["y"] = 70 + R
                b["vy"] = abs(b["vy"])
            # rebond raquette : l'angle depend du point d'impact
            if (b["vy"] > 0 and MG_BOTTOM - 30 <= b["y"] + R <= MG_BOTTOM - 30 + 16
                    and abs(b["x"] - pad["x"]) <= pad["w"] / 2 + R):
                a = max(-1.0, min(1.0, (b["x"] - pad["x"]) / (pad["w"] / 2))) * math.pi / 3
                b["vx"] = 7.5 * math.sin(a)
                b["vy"] = -7.5 * math.cos(a)
                b["y"] = MG_BOTTOM - 30 - R
            # briques : penetration minimale (AABB)
            for br in list(ark["bricks"]):
                if (b["x"] + R <= br["x"] or b["x"] - R >= br["x"] + br["w"]
                        or b["y"] + R <= br["y"] or b["y"] - R >= br["y"] + br["h"]):
                    continue
                ox = min(b["x"] + R - br["x"], br["x"] + br["w"] - (b["x"] - R))
                oy = min(b["y"] + R - br["y"], br["y"] + br["h"] - (b["y"] - R))
                if ox < oy:
                    b["vx"] = -b["vx"]
                    b["x"] += ox if b["vx"] > 0 else -ox
                else:
                    b["vy"] = -b["vy"]
                    b["y"] += oy if b["vy"] > 0 else -oy
                self.hit_brick(br, "ball")
                break
        ark["balls"] = [b for b in ark["balls"] if b["y"] <= MG_BOTTOM + 20]
        # tirs du canon
        for bl in list(ark["bullets"]):
            bl["y"] -= 9
            if bl["y"] < 60:
                ark["bullets"].remove(bl)
                continue
            for br in list(ark["bricks"]):
                if (br["x"] <= bl["x"] <= br["x"] + br["w"]
                        and br["y"] <= bl["y"] <= br["y"] + br["h"]):
                    self.hit_brick(br, "shot")
                    if bl in ark["bullets"]:
                        ark["bullets"].remove(bl)
                    break
        # cadeaux qui tombent -> attrapes par la raquette
        for d in list(ark["drops"]):
            d["y"] += 2.4
            if d["y"] > MG_BOTTOM + 20:
                ark["drops"].remove(d)
                continue
            if (abs(d["x"] - pad["x"]) < pad["w"] / 2 + 10
                    and abs(d["y"] - (MG_BOTTOM - 30)) < 18):
                if d["bonus"] == "canon":
                    pad["gun"] = max(pad["gun"], 1)
                elif d["bonus"] == "canon2":
                    pad["gun"] = 2
                elif d["bonus"] == "pad2":
                    ark["pad2t"] = 1500
                ark["drops"].remove(d)
                self.sfx("sparkle")
                self.banner = ("Raquette double !" if d["bonus"] == "pad2"
                               else "Canon double (E) !" if d["bonus"] == "canon2"
                               else "Canon (E) !")
        # balle perdue
        if not ark["balls"]:
            self.sfx("hurt")
            ark["hearts"] -= 1
            if ark["hearts"] <= 0:
                self.init_ark()
                self.banner = "La souris rit ! On recommence..."
            else:
                self.stick_ark_ball()
                self.banner = ("Aie ! Encore " + str(ark["hearts"]) + " coeur"
                               + ("s" if ark["hearts"] > 1 else "") + " !")
        # victoire : toutes les briques cassees
        if ark["left"] <= 0:
            self.sfx("fanfare")
            self.state = "arkwin"
            self.ark_win_t = 0.0

    def finish_ark(self):
        self.set_music_floor(self.floor)
        self.state = "play"
        self.banner = "Indice bonus not\u00e9 au journal (J) !"
        self.journal.append("[BONUS boules] La souris, dehors, glisse : on entend des "
                            "bulles au GRENIER, c\u00f4t\u00e9 l'aquarium !")
        so = next(c for c in CRITTERS if c["key"] == "souris")
        so["x"] = so["home"][0] * TILE + 16
        so["y"] = so["home"][1] * TILE + 16
        so["flee_t"] = 0.8
        so["fdx"], so["fdy"] = 1.0, 0.0
        self.player.rect.center = (int(so["x"]) - 34, int(so["y"]) + 4)
        self.cam = None
        self.cam_floor = -1

    def draw_ark(self, t):
        scr = self.screen

        def ctxt(s, font, color, y):
            ts = font.render(s, True, color)
            scr.blit(ts, (WIDTH // 2 - ts.get_width() // 2, y))

        if self.state == "arkintro":
            # transition surprise : boule de Noel rouge/or qui avale l'ecran
            scr.fill((11, 9, 18))
            k = min(1.0, self.ark_intro_t / 2.4)
            cx, cy = WIDTH // 2, HEIGHT // 2
            r = 60 + 620 * k
            ball = pygame.Surface((VIEW_W, VIEW_H), pygame.SRCALPHA)
            steps = 28
            for i in range(steps, 0, -1):
                f = i / steps
                rr = 60 + (r - 60) * f
                a = max(0, min(255, int(280 * (1 - f) ** 1.4)))
                col = (int(255 - 105 * (1 - f)), int(236 - 148 * (1 - f)),
                       int(210 - 166 * (1 - f)))
                pygame.draw.circle(ball, (*col, a), (cx, cy), int(rr))
            scr.blit(ball, (0, 0))
            pygame.draw.circle(scr, (250, 210, 80), (cx, cy), int(r * 0.985), 5)
            for i in range(48):
                a = t / 0.24 + i * 0.53
                rr = 26 + i * 8
                col = (250, 210, 80) if i % 2 else (230, 90, 90)
                pygame.draw.circle(scr, col,
                                   (int(cx + math.cos(a) * rr),
                                    int(cy + math.sin(a) * rr * 0.62)), 3)
            ctxt("Paf ! Trop fort, ce balai !", self.font_title, (58, 15, 12), cy - 94)
            ctxt("La souris file dans sa boule de No\u00ebl magique...",
                 self.font_med, (92, 24, 16), cy - 44)
            ctxt("Cassez les briques ! Cadeaux : rouge = canon (E), or = canon double,",
                 self.font_med, (74, 20, 16), cy + 30)
            ctxt("vert = raquette double. Les briques \u00e9toil\u00e9es explosent en multiballes !",
                 self.font_med, (74, 20, 16), cy + 58)
            return

        # ciel de nuit + etoiles + neige + guirlande festonnee
        if self.ark_sky is None:
            sky = pygame.Surface((VIEW_W, VIEW_H))
            for yy in range(VIEW_H):
                f = yy / (VIEW_H - 1)
                pygame.draw.line(sky, (int(10 + 16 * f), int(14 + 28 * f), int(42 + 20 * f)),
                                 (0, yy), (VIEW_W, yy))
            self.ark_sky = sky
        scr.blit(self.ark_sky, (0, 0))
        for i in range(60):
            sx = (math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH
            sy = (math.sin(i * 23.7) * 0.5 + 0.5) * 60
            b = 0.3 + 0.5 * abs(math.sin(t / 0.7 + i))
            pygame.draw.rect(scr, (int(255 * b), int(255 * b), int(240 * b)), (sx, sy, 2, 2))
        for f in self.ark_flakes:
            f[1] = (f[1] + f[2]) % HEIGHT
            f[3] += 0.03
            pygame.draw.circle(scr, (240, 246, 255),
                               (int(f[0] + math.sin(f[3]) * 8), int(f[1])),
                               max(1, int(1.6 + f[2] * 0.6)))
        fest = ((230, 90, 90), (58, 160, 80), (250, 210, 80))
        pygame.draw.lines(scr, (120, 200, 140), False,
                          [(x, 58 + math.sin(x / 90) * 10) for x in range(0, WIDTH + 1, 8)], 2)
        for i, x in enumerate(range(12, WIDTH, 46)):
            pygame.draw.circle(scr, fest[i % 3],
                               (x, int(58 + math.sin(x / 90) * 10 + 9)), 4)
        # briques-colis (normales, cadeaux, explosives etoilees)
        rows = ((223, 233, 242), (192, 57, 43), (46, 110, 60),
                (201, 162, 39), (192, 57, 43), (46, 110, 60))
        for br in self.ark["bricks"]:
            x, y, w, h = int(br["x"]), int(br["y"]), br["w"], br["h"]
            col = (217, 178, 58) if br["kind"] == "g" else rows[br["cy"] % len(rows)]
            pygame.draw.rect(scr, col, (x, y, w, h))
            pygame.draw.rect(scr, (46, 34, 22), (x, y, w, h), 1)
            pygame.draw.rect(scr, (255, 255, 255), (x, y, w, 3))
            pygame.draw.rect(scr, (30, 20, 14), (x, y + h - 4, w, 4))
            if br["kind"] == "g":
                pygame.draw.rect(scr, (255, 255, 255), (x + w // 2 - 3, y, 6, h))
                pygame.draw.rect(scr, (255, 255, 255), (x, y + h // 2 - 3, w, 6))
            elif br["kind"] == "x":
                pygame.draw.rect(scr, (250, 210, 80), (x + 1, y + 1, w - 2, h - 2), 2)
                pygame.draw.polygon(scr, (250, 210, 80), [
                    (x + w / 2, y + 5), (x + w / 2 + 4.5, y + h / 2),
                    (x + w / 2, y + h - 5), (x + w / 2 - 4.5, y + h / 2)])
        # raquette-traeneau + canon(s)
        pad = self.ark["pad"]
        py = MG_BOTTOM - 30
        px, pw = int(pad["x"]), int(pad["w"])
        pygame.draw.rect(scr, (176, 48, 40), (px - pw // 2, py, pw, 14))
        pygame.draw.rect(scr, (250, 210, 80), (px - pw // 2, py, pw, 3))
        pygame.draw.line(scr, (232, 226, 207),
                         (px - pw // 2 + 4, py + 18), (px + pw // 2 - 4, py + 18), 3)
        if pad["gun"] > 0:
            if pad["gun"] == 1:
                pygame.draw.rect(scr, (90, 74, 58), (px - 4, py - 12, 8, 12))
            else:
                pygame.draw.rect(scr, (90, 74, 58), (px - 16, py - 12, 8, 12))
                pygame.draw.rect(scr, (90, 74, 58), (px + 8, py - 12, 8, 12))
        # boules de Noel (la bille)
        for b in self.ark["balls"]:
            bx, by = int(b["x"]), int(b["y"])
            pygame.draw.circle(scr, (185, 196, 214), (bx, by), 9)
            pygame.draw.circle(scr, (255, 255, 255), (bx - 2, by - 2), 4)
            pygame.draw.line(scr, (192, 57, 43), (bx - 6, by + 1), (bx + 6, by + 1), 2)
        # tirs + cadeaux qui tombent
        for bl in self.ark["bullets"]:
            pygame.draw.circle(scr, (250, 210, 80), (int(bl["x"]), int(bl["y"])), 3)
        drop_cols = {"canon": (192, 57, 43), "canon2": (217, 178, 58), "pad2": (46, 139, 60)}
        for d in self.ark["drops"]:
            ddx, ddy = int(d["x"]), int(d["y"])
            pygame.draw.rect(scr, drop_cols.get(d["bonus"], (217, 178, 58)),
                             (ddx - 10, ddy - 8, 20, 16))
            pygame.draw.rect(scr, (255, 255, 255), (ddx - 2, ddy - 8, 4, 16))
            pygame.draw.rect(scr, (255, 255, 255), (ddx - 10, ddy - 2, 20, 4))
        # HUD : coeurs, briques restantes, bonus actifs
        for i in range(3):
            self.plat_heart(26 + i * 26, 30, 18, i < self.ark["hearts"])
        ts = self.font_small.render("Briques : " + str(self.ark["left"]) + "/"
                                    + str(ARK["COLS"] * ARK["ROWS"]), True, (240, 232, 216))
        scr.blit(ts, (100, 22))
        bonus_txt = ""
        if pad["gun"] == 1:
            bonus_txt = "Canon (E)"
        elif pad["gun"] == 2:
            bonus_txt = "Canon double (E)"
        if self.ark["pad2t"] > 0:
            bonus_txt += (("  \u00b7  " if bonus_txt else "")
                          + "Raquette double : "
                          + str(int(math.ceil(self.ark["pad2t"] / 60.0))) + " s")
        if bonus_txt:
            ts = self.font_small.render(bonus_txt, True, (250, 210, 80))
            scr.blit(ts, (WIDTH - ts.get_width() - 14, 22))
        if self.state == "arkwin":
            k = min(1.0, self.ark_win_t / 0.5)
            ov = pygame.Surface((VIEW_W, VIEW_H), pygame.SRCALPHA)
            ov.fill((8, 7, 12, int(140 * k)))
            scr.blit(ov, (0, 0))
            ctxt("Bravo ! La boule de No\u00ebl \u00e9clate...", self.font_play,
                 (250, 210, 80), HEIGHT // 2 - 96)
            ctxt("La souris, dehors, a l\u00e2ch\u00e9 un INDICE pour l'enqu\u00eate !",
                 self.font_med, (240, 232, 216), HEIGHT // 2 - 16)
            ctxt("INDICE : on entend des bulles au GRENIER,", self.font_clue,
                 (250, 210, 80), HEIGHT // 2 + 46)
            ctxt("c\u00f4t\u00e9 l'aquarium !", self.font_clue,
                 (250, 210, 80), HEIGHT // 2 + 78)
            ctxt("(J pour le journal \u00b7 E : continuer)", self.font_small,
                 (154, 148, 168), HEIGHT // 2 + 118)

    def update_plat(self, keys):
        pl = self.plat
        qp = pl["p"]
        if pl["invuln_t"] > 0:
            pl["invuln_t"] -= 1 / 60
        dx = 0
        if keys[pygame.K_LEFT] or keys[pygame.K_q] or keys[pygame.K_a]:
            dx -= 1
        if keys[pygame.K_RIGHT] or keys[pygame.K_d]:
            dx += 1
        qp["vx"] = dx * 3.2
        if dx:
            qp["face"] = dx
        jump = any(keys[k] for k in (pygame.K_UP, pygame.K_z, pygame.K_w,
                                     pygame.K_SPACE, pygame.K_e))
        if jump and qp["ground"]:
            qp["vy"] = -12.2
            qp["ground"] = False
            self.sfx("jump")
        qp["vy"] = min(qp["vy"] + 0.55, 12)
        # horizontal
        qp["x"] += qp["vx"]
        hy = qp["y"] + 6 if qp["vy"] < 0 else qp["y"]  # en montee : pas d'accrochage du coin de la tete
        for cx, cy in ((qp["x"], hy), (qp["x"] + qp["w"] - 1, hy),
                       (qp["x"], qp["y"] + qp["h"] - 1), (qp["x"] + qp["w"] - 1, qp["y"] + qp["h"] - 1)):
            tx, ty = int(cx // 32), int(cy // 32)
            if plat_solid(tx, ty):
                if qp["vx"] > 0:
                    qp["x"] = tx * 32 - qp["w"]
                elif qp["vx"] < 0:
                    qp["x"] = (tx + 1) * 32
                break
        # vertical
        qp["y"] += qp["vy"]
        qp["ground"] = False
        for cx, cy in ((qp["x"] + 2, qp["y"]), (qp["x"] + qp["w"] - 3, qp["y"]),
                       (qp["x"] + 2, qp["y"] + qp["h"]), (qp["x"] + qp["w"] - 3, qp["y"] + qp["h"])):
            tx, ty = int(cx // 32), int(cy // 32)
            if plat_solid(tx, ty):
                if qp["vy"] > 0:
                    qp["y"] = ty * 32 - qp["h"]
                    qp["ground"] = True
                    if ty == PLAT["H"] - 1:
                        pl["safe_x"], pl["safe_y"] = qp["x"], qp["y"]
                else:
                    qp["y"] = (ty + 1) * 32
                qp["vy"] = 0
                break
        # rattrapage du bord : un saut diagonal qui frôle le rebord n'échoue plus dans le trou
        if not qp["ground"] and qp["vy"] > 0:
            fy = qp["y"] + qp["h"]
            fty = int(fy // 32)
            if fy - fty * 32 <= 12:
                s_l = plat_solid(int((qp["x"] - 4) // 32), fty)
                s_r = plat_solid(int((qp["x"] + qp["w"] + 4) // 32), fty)
                if s_r and not s_l and qp["vx"] > 0:
                    qp["x"] += 8
                    self._plat_land(qp, fty, pl)
                elif s_l and not s_r and qp["vx"] < 0:
                    qp["x"] -= 8
                    self._plat_land(qp, fty, pl)
        # tombé dans un trou
        if qp["y"] > (PLAT["H"] + 2) * 32:
            qp["x"], qp["y"] = pl["safe_x"], pl["safe_y"] - 40
            qp["vx"] = qp["vy"] = 0.0
            self.plat_hurt()
        # petits chats
        for c in pl["cats"]:
            if c["dead"]:
                continue
            c["x"] += c["dir"] * 0.9
            min_x = (c["hx"] - c["range"]) * 32 + 4
            max_x = (c["hx"] + c["range"]) * 32 + 4
            if c["x"] < min_x:
                c["x"], c["dir"] = min_x, 1
            if c["x"] > max_x:
                c["x"], c["dir"] = max_x, -1
            if (abs((qp["x"] + qp["w"] / 2) - (c["x"] + 12)) < 24
                    and abs((qp["y"] + qp["h"]) - (c["y"] + 14)) < 22):
                if qp["vy"] > 0 and qp["y"] + qp["h"] < c["y"] + 18:
                    c["dead"] = True
                    self.sfx("stomp")
                    qp["vy"] = -8
                else:
                    self.plat_hurt()
        # cadeaux
        for gf in pl["gifts"]:
            if gf["got"]:
                continue
            if (abs((qp["x"] + 10) - (gf["tx"] * 32 + 16)) < 26
                    and abs((qp["y"] + 14) - (gf["ty"] * 32 + 16)) < 30):
                gf["got"] = True
                self.sfx("sparkle")
                pl["got"] += 1
        # étoile -> victoire
        sx, sy = PLAT["star"]
        if (abs((qp["x"] + 10) - (sx * 32 + 16)) < 34
                and abs((qp["y"] + 14) - (sy * 32 + 16)) < 52):
            self.sfx("fanfare")
            self.state = "platwin"
            self.plat_win_t = 0.0
        vw2, vh2 = VIEW_W / PLAT_S, MG_BOTTOM / PLAT_S
        pl["cam"] = max(0.0, min(qp["x"] + 10 - vw2 * 0.42, PLAT["W"] * 32 - vw2))
        ty_cam = max(0.0, min(qp["y"] + 14 - vh2 * 0.65, PLAT["H"] * 32 - vh2))
        pl["cam_y"] = pl.get("cam_y", ty_cam) + (ty_cam - pl.get("cam_y", ty_cam)) * 0.12

    def _plat_land(self, qp, fty, pl):
        qp["y"] = fty * 32 - qp["h"]
        qp["vy"] = 0.0
        qp["ground"] = True
        if fty == PLAT["H"] - 1:
            pl["safe_x"], pl["safe_y"] = qp["x"], qp["y"]

    def plat_heart(self, x, y, s, full):
        col = (230, 90, 90) if full else (74, 48, 64)
        pygame.draw.circle(self.screen, col, (int(x - s * 0.35), int(y - s * 0.25)), int(s * 0.38))
        pygame.draw.circle(self.screen, col, (int(x + s * 0.35), int(y - s * 0.25)), int(s * 0.38))
        pygame.draw.polygon(self.screen, col, [
            (x - s * 0.72, y - s * 0.1), (x, y + s * 0.65), (x + s * 0.72, y - s * 0.1)])

    def draw_plat(self, t):
        scr = self.screen
        lvl_y = MG_BOTTOM - PLAT["H"] * 32

        def ctxt(s, font, color, y):
            ts = font.render(s, True, color)
            scr.blit(ts, (WIDTH // 2 - ts.get_width() // 2, y))

        if self.state == "platintro":
            # transition surprise : boule de neige qui avale l'écran
            scr.fill((11, 9, 18))
            k = min(1.0, self.plat_intro_t / 2.4)
            cx, cy = WIDTH // 2, HEIGHT // 2
            r = 60 + 620 * k
            ball = pygame.Surface((VIEW_W, VIEW_H), pygame.SRCALPHA)
            steps = 28
            for i in range(steps, 0, -1):
                f = i / steps
                rr = 60 + (r - 60) * f
                a = max(0, min(255, int(280 * (1 - f) ** 1.4)))
                col = (int(200 + 45 * (1 - f)), int(220 + 30 * (1 - f)), 255)
                pygame.draw.circle(ball, (*col, a), (cx, cy), int(rr))
            scr.blit(ball, (0, 0))
            for i in range(44):
                a = t / 0.28 + i * 0.61
                rr = 24 + i * 8.5
                col = (230, 90, 90) if i % 3 == 0 else (150, 190, 245)
                pygame.draw.circle(scr, col,
                                   (int(cx + math.cos(a) * rr),
                                    int(cy + math.sin(a) * rr * 0.62)), 3)
            ctxt("Le balai a frappé trop fort !", self.font_title, (38, 53, 107), cy - 84)
            ctxt("Moustache vous aspire dans sa boule de neige magique...",
                 self.font_med, (28, 42, 94), cy - 34)
            ctxt("Flèches = courir   Haut / E = sauter   Écrasez les petits chats !",
                 self.font_med, (65, 80, 154), cy + 34)
            return

        # ciel de nuit + étoiles + lune
        if self.plat_sky is None:
            sky = pygame.Surface((VIEW_W, VIEW_H))
            for yy in range(VIEW_H):
                f = yy / (VIEW_H - 1)
                pygame.draw.line(sky, (int(10 + 27 * f), int(14 + 30 * f), int(42 + 46 * f)),
                                 (0, yy), (VIEW_W, yy))
            self.plat_sky = sky
        scr.blit(self.plat_sky, (0, 0))
        for i in range(60):
            sx = (math.sin(i * 57.3) * 0.5 + 0.5) * WIDTH
            sy = (math.sin(i * 23.7) * 0.5 + 0.5) * lvl_y
            b = 0.3 + 0.5 * abs(math.sin(t / 0.7 + i))
            pygame.draw.rect(scr, (int(255 * b), int(255 * b), int(240 * b)), (sx, sy, 2, 2))
        pygame.draw.circle(scr, (244, 236, 208), (WIDTH - 110, 80), 34)
        pygame.draw.circle(scr, (37, 44, 88), (WIDTH - 124, 70), 30)

        vw, vh = int(VIEW_W / PLAT_S), int(MG_BOTTOM / PLAT_S)
        cam = max(0.0, min(self.plat["cam"], PLAT["W"] * 32 - vw))
        cam_y = max(0.0, min(self.plat.get("cam_y", 0.0), PLAT["H"] * 32 - vh))
        ws = pygame.Surface((vw, vh), pygame.SRCALPHA)  # transparent : le ciel reste visible
        ox, oy = -int(cam), -int(cam_y)

        # sapins lointains (décor)
        for tx in range(3, PLAT["W"], 11):
            bx = tx * 32 + ox
            for l in range(3):
                pygame.draw.polygon(ws, (28, 44, 72), [
                    (bx, 12 * 32 - l * 22 - 34 + oy),
                    (bx - 22 + l * 4, 12 * 32 - l * 22 + oy),
                    (bx + 22 - l * 4, 12 * 32 - l * 22 + oy)])

        # sol de neige + plateformes cadeaux
        t0 = int(cam // 32) - 1
        t1 = t0 + vw // 32 + 3
        for ty in range(PLAT["H"]):
            for tx in range(max(0, t0), min(PLAT["W"], t1)):
                if not plat_solid(tx, ty):
                    continue
                px, py = tx * 32 + ox, ty * 32 + oy
                if ty == PLAT["H"] - 1:
                    ws.fill((223, 233, 251), (px, py, 32, 32))
                    ws.fill((255, 255, 255), (px, py, 32, 7))
                    ws.fill((184, 200, 232), (px, py + 28, 32, 4))
                    ws.fill((200, 214, 240), (px + (tx * 7) % 5, py + 14, 3, 3))
                else:
                    ws.fill((168, 64, 47), (px, py, 32, 32))
                    ws.fill((200, 82, 60), (px + 2, py + 2, 28, 28))
                    ws.fill((46, 122, 60), (px, py + 13, 32, 6))
                    ws.fill((250, 210, 80), (px + 13, py, 6, 32))
                    ws.fill((255, 255, 255), (px, py, 32, 5))

        # cadeaux flottants
        for gf in self.plat["gifts"]:
            if gf["got"]:
                continue
            bx = gf["tx"] * 32 + 8 + ox
            by = gf["ty"] * 32 + 12 + math.sin(t / 0.25 + gf["tx"]) * 3 + oy
            ws.fill((200, 82, 60), (bx, by, 18, 15))
            ws.fill((250, 210, 80), (bx + 7, by, 4, 15))
            ws.fill((250, 210, 80), (bx, by + 6, 18, 3))

        # étoile du but sur son sapin
        sx, sy = PLAT["star"]
        bx, by = sx * 32 + 16 + ox, sy * 32 + 20 + oy
        ws.fill((46, 90, 52), (bx - 3, by, 6, 52))
        for l in range(3):
            pygame.draw.polygon(ws, (46, 90, 52), [
                (bx, by - 34 + l * 22),
                (bx - 24 + l * 5, by + 6 + l * 22),
                (bx + 24 - l * 5, by + 6 + l * 22)])
        pulse = 0.75 + 0.25 * math.sin(t / 0.18)
        ang = t / 0.9
        pts = []
        for i in range(10):
            rr = 9 if i % 2 else 20
            a = i * math.pi / 5 - math.pi / 2 + ang
            pts.append((bx + math.cos(a) * rr, by - 44 + math.sin(a) * rr))
        pygame.draw.polygon(ws, (int(250 * pulse + 5), int(210 * pulse + 5), int(80 * pulse + 5)), pts)

        # petits chats méchants
        for c in self.plat["cats"]:
            if c["dead"]:
                continue
            bob = math.sin(t / 0.09 + c["x"]) * 1.5
            cx, cy = int(c["x"]) + ox, int(c["y"] + bob) + oy
            pygame.draw.lines(ws, (176, 106, 40), False,
                              [(cx - 10, cy + 8), (cx - 20, cy), (cx - 18, cy - 8)], 2)
            pygame.draw.ellipse(ws, (224, 146, 58), (cx - 11, cy, 26, 16))
            pygame.draw.circle(ws, (224, 146, 58), (cx + 12, cy + 2), 7)
            pygame.draw.polygon(ws, (224, 146, 58), [
                (cx + 7, cy - 3), (cx + 8, cy - 11), (cx + 12, cy - 4)])
            pygame.draw.polygon(ws, (224, 146, 58), [
                (cx + 13, cy - 4), (cx + 17, cy - 11), (cx + 17, cy - 2)])
            ws.fill((230, 90, 90), (cx + 15, cy, 2, 2))
            step = math.sin(t / 0.08 + c["x"]) * 2
            ws.fill((42, 42, 48), (cx - 8 + step, cy + 14, 3, 4))
            ws.fill((42, 42, 48), (cx + 8 - step, cy + 14, 3, 4))

        # enquêteur
        qp = self.plat["p"]
        fake = SimpleNamespace(rect=pygame.Rect(int(qp["x"]) + ox, int(qp["y"]) + oy, 20, 28),
                               facing="right" if qp["face"] > 0 else "left")
        draw_player(ws, fake)

        scaled = pygame.transform.scale(ws, (VIEW_W, HEIGHT))
        scr.blit(scaled, (0, 0))

        # flocons de neige (espace écran)
        for fl in self.plat_flakes:
            fl[1] += fl[2]
            fl[0] += math.sin(t / 0.9 + fl[3]) * 0.4
            if fl[1] > HEIGHT:
                fl[1] = -4
                fl[0] = random.random() * WIDTH
            pygame.draw.rect(scr, (240, 246, 255), (int(fl[0]), int(fl[1]), 3, 3))

        # HUD du bonus : coeurs + cadeaux
        for i in range(3):
            self.plat_heart(26 + i * 26, 62, 18, i < self.plat["hearts"])
        scr.blit(self.font.render(
            "Cadeaux : %d/%d" % (self.plat["got"], len(PLAT["gifts"])),
            True, (250, 210, 80)), (14, 78))

        if self.state == "platwin":
            k = min(1.0, self.plat_win_t / 0.5)
            ov = pygame.Surface((VIEW_W, VIEW_H), pygame.SRCALPHA)
            ov.fill((8, 7, 12, int(140 * k)))
            scr.blit(ov, (0, 0))
            ctxt("Bravo ! L'étoile du bonus brille...", self.font_title,
                 (250, 210, 80), HEIGHT // 2 - 96 - int((1 - k) * 30))
            ctxt("Moustache, dehors, a lâché un INDICE pour l'enquête !",
                 self.font_med, (240, 232, 216), HEIGHT // 2 - 16)
            ctxt("INDICE : Moustache file toujours vers le GRENIER,",
                 self.font_clue, (250, 210, 80), HEIGHT // 2 + 52)
            ctxt("droit sur le vieil aquarium !",
                 self.font_clue, (250, 210, 80), HEIGHT // 2 + 88)
            ctxt("(J pour le journal \u00b7 E : continuer)", self.font_small,
                 (154, 148, 168), HEIGHT // 2 + 122)

    def check_stairs(self):
        """Escalier directionnel : marcher vers le nord = monter, vers le sud = descendre."""
        tx = self.player.rect.centerx // TILE
        ty = self.player.rect.centery // TILE
        on_stair = (tx, ty) in (STAIR_UP, STAIR_DOWN)
        if on_stair and not self.stair_lock:
            if self.player.last_dy < 0 and self.floor < 2:
                self.floor += 1
                self.stair_lock = True
                # on atterrit au centre de la colonne d'escalier : evite de
                # rester cale contre une cloison du nouvel etage
                self.player.rect.x = STAIR_UP[0] * TILE + (TILE - self.player.rect.w) // 2
                self.sfx("stairs")
                self.fx_puff(self.player.rect.centerx, self.player.rect.centery + 4, (200, 200, 215), 5)
                self.fx_ring(self.player.rect.centerx, self.player.rect.centery, (190, 210, 255))
                self.banner = "Vous montez… " + FLOOR_NAMES[self.floor]
            elif self.player.last_dy > 0 and self.floor > 0:
                self.floor -= 1
                self.stair_lock = True
                self.player.rect.x = STAIR_UP[0] * TILE + (TILE - self.player.rect.w) // 2
                self.sfx("stairs")
                self.fx_puff(self.player.rect.centerx, self.player.rect.centery + 4, (200, 200, 215), 5)
                self.fx_ring(self.player.rect.centerx, self.player.rect.centery, (190, 210, 255))
                self.banner = "Vous descendez… " + FLOOR_NAMES[self.floor]
        elif not on_stair:
            self.stair_lock = False

    # -- rendu --------------------------------------------------------------

    def draw_sidebar(self, t):
        """Mini-carte en surimpression (haut, droite) + état de l'enquête."""
        surf = self.screen
        w = 128
        x0 = WIDTH - w - 8
        mw, mh = MAP_W * MINI_S, MAP_H * MINI_S
        my = 40
        ph = my + mh + 78
        panel = pygame.Surface((w + 12, ph), pygame.SRCALPHA)
        panel.fill((8, 7, 12, 205))
        pygame.draw.rect(panel, (138, 109, 59), (0, 0, w + 12, ph), 1, border_radius=8)
        surf.blit(panel, (x0 - 6, 10))

        t2 = self.font_small.render(FLOOR_NAMES[self.floor], True, (240, 232, 216))
        surf.blit(t2, (x0 + (w - t2.get_width()) // 2, 22))

        # mini-carte (120x80), pièce actuelle surlignée
        mx = x0 + (w - mw) // 2
        pygame.draw.rect(surf, (8, 7, 12), (mx - 4, my - 4, mw + 8, mh + 8))
        surf.blit(self.mini[self.floor], (mx, my))
        # mini-carte : seules les zones explorees sont dessinees
        ex = self.explored[self.floor]
        fog_m = pygame.Surface((MINI_S, MINI_S), pygame.SRCALPHA)
        fog_m.fill((5, 6, 14, 210))
        for my2 in range(MAP_H):
            for mx2 in range(MAP_W):
                if (mx2, my2) not in ex:
                    surf.blit(fog_m, (mx + mx2 * MINI_S, my + my2 * MINI_S))
        if self.room:
            rx, ry, rw, rh = self.room
            hl = pygame.Surface((rw * MINI_S, rh * MINI_S), pygame.SRCALPHA)
            hl.fill((250, 210, 80, 60))
            surf.blit(hl, (mx + rx * MINI_S, my + ry * MINI_S))
            pygame.draw.rect(surf, (250, 210, 80),
                             (mx + rx * MINI_S, my + ry * MINI_S,
                              rw * MINI_S, rh * MINI_S), 1)
        # indices restants (carrés or)
        for key, c in CLUES.items():
            if key in self.clues_left and not c.get("decor"):
                pygame.draw.rect(surf, (250, 210, 80),
                                 (mx + c["pos"][0] * MINI_S - 1,
                                  my + c["pos"][1] * MINI_S - 1, 6, 6))
        # suspects (couleur de leurs habits)
        for s_ in SUSPECTS.values():
            if s_["floor"] == self.floor:
                pygame.draw.circle(surf, s_["look"]["body"],
                                   (mx + s_["pos"][0] * MINI_S + 2,
                                    my + s_["pos"][1] * MINI_S + 2), 3)
        # animaux farceurs (points violets)
        for c in CRITTERS:
            if not c["gone"] and c["floor"] == self.floor:
                pygame.draw.rect(surf, (190, 120, 230),
                                 (mx + c["x"] / TILE * MINI_S - 1,
                                  my + c["y"] / TILE * MINI_S - 1, 4, 4))

        # enquêteur : point blanc pulsant + anneau rouge
        px = mx + self.player.rect.centerx / TILE * MINI_S
        py = my + self.player.rect.centery / TILE * MINI_S
        pr = max(2, int(2.6 + math.sin(t * 6)))
        pygame.draw.circle(surf, (255, 255, 255), (int(px), int(py)), pr)
        pygame.draw.circle(surf, (230, 90, 90), (int(px), int(py)), pr + 3, 1)

        # pièce actuelle + état de l'enquête
        t3 = self.font_small.render(self.room_name or "", True, (120, 220, 120))
        surf.blit(t3, (x0 + (w - t3.get_width()) // 2, my + mh + 14))
        t4 = self.font_small.render(
            f"Indices {len(CLUES) - len(self.clues_left)}/{len(CLUES)}",
            True, (216, 201, 160))
        surf.blit(t4, (x0 + (w - t4.get_width()) // 2, my + mh + 36))
        t5 = self.font_small.render(
            f"Témoins {len(self.heard)}/{len(SUSPECTS)}",
            True, (216, 201, 160))
        surf.blit(t5, (x0 + (w - t5.get_width()) // 2, my + mh + 52))

    def draw_panel(self, title, lines, color):
        # tres gros texte lisible (fouilles / interrogatoires) : corps 38 px
        box = pygame.Rect(40, 100, VIEW_W - 80,
                          min(HEIGHT - 120, 80 + len(lines) * 48))
        pygame.draw.rect(self.screen, (28, 24, 38), box, border_radius=10)
        pygame.draw.rect(self.screen, color, box, 3, border_radius=10)
        self.screen.blit(self.font_title.render(title, True, (255, 230, 170)),
                         (box.x + 20, box.y + 14))
        y = box.y + 70
        for ln in lines:
            if y + 48 > box.bottom:
                break  # ne jamais deborder du cadre
            self.screen.blit(self.font_panel.render(ln, True, (232, 226, 214)),
                             (box.x + 20, y))
            y += 48

    def draw_critters(self, surf, t):
        for c in CRITTERS:
            if c["gone"] or c["floor"] != self.floor:
                continue
            x, y = int(c["x"]), int(c["y"])
            if c["key"] == "araignee":
                pygame.draw.line(surf, (200, 200, 230), (x, y - 52), (x, y - 5), 1)
                for sx in (-1, 1):
                    for l in range(4):
                        pygame.draw.line(surf, (20, 18, 26),
                                         (x + sx * 2, y), (x + sx * (5 + l), y - 4 + l * 3), 1)
                pygame.draw.circle(surf, (28, 26, 34), (x, y), 5)
                pygame.draw.rect(surf, (230, 90, 90), (x - 3, y - 2, 2, 2))
                pygame.draw.rect(surf, (230, 90, 90), (x + 1, y - 2, 2, 2))
            elif c["key"] == "souris":
                pygame.draw.line(surf, (200, 154, 160), (x - 6, y), (x - 12, y - 8), 2)
                pygame.draw.ellipse(surf, (154, 154, 166), (x - 7, y - 4, 14, 9))
                pygame.draw.circle(surf, (182, 182, 194), (x - 2, y - 5), 3)
                pygame.draw.circle(surf, (182, 182, 194), (x + 2, y - 5), 3)
                pygame.draw.rect(surf, (232, 154, 176), (x + 6, y - 1, 2, 2))
            else:
                pygame.draw.line(surf, (192, 122, 42), (x - 8, y + 3), (x - 16, y - 10), 3)
                pygame.draw.ellipse(surf, (224, 154, 58), (x - 10, y - 4, 20, 12))
                pygame.draw.circle(surf, (224, 154, 58), (x + 8, y - 4), 6)
                pygame.draw.polygon(surf, (224, 154, 58),
                                    [(x + 4, y - 8), (x + 5, y - 14), (x + 9, y - 9)])
                pygame.draw.polygon(surf, (224, 154, 58),
                                    [(x + 9, y - 9), (x + 12, y - 14), (x + 13, y - 8)])
                pygame.draw.line(surf, (181, 112, 30), (x - 4, y - 1), (x - 4, y + 5), 1)
                pygame.draw.line(surf, (181, 112, 30), (x + 1, y - 2), (x + 1, y + 4), 1)
                pygame.draw.rect(surf, (122, 222, 122), (x + 7, y - 6, 2, 2))
                pygame.draw.rect(surf, (122, 222, 122), (x + 10, y - 6, 2, 2))
            if self.state == "play" and math.hypot(c["x"] - self.player.rect.centerx,
                                                   c["y"] - self.player.rect.centery) < 90:
                lbl = self.font_small.render("(B) balai", True, (250, 210, 80))
                surf.blit(lbl, (x - lbl.get_width() // 2, y - 34))

    def draw_win(self, t):
        surf = self.screen
        surf.fill((11, 9, 18))
        # ciel de nuit etoile (positions deterministes)
        rnd = random.Random(7)
        for i in range(110):
            sx = int(rnd.random() * WIDTH)
            sy = int(rnd.random() * HEIGHT * 0.85)
            tw = 0.35 + 0.65 * abs(math.sin(t / 480.0 + i * 1.7))
            c = int(255 * tw)
            surf.fill((c, c, max(0, c - 20)), (sx, sy, 2, 2))
        # feux d'artifice multicolores
        cols = [(255, 90, 90), (255, 210, 74), (106, 176, 255),
                (124, 232, 124), (255, 157, 226), (255, 179, 71)]
        for i in range(9):
            phase = (t / 1500.0 + i * 0.37) % 1.0
            bx = WIDTH * (0.1 + 0.8 * rnd.random())
            by = HEIGHT * (0.08 + 0.3 * rnd.random())
            r = phase * (100 + (i % 3) * 45)
            al = max(0.0, 1.0 - phase)
            col = tuple(int(c * al) for c in cols[i % len(cols)])
            for a in range(12):
                ang = a * math.pi / 6 + i * 0.7
                pygame.draw.line(surf, col,
                                 (bx + math.cos(ang) * r * 0.55,
                                  by + math.sin(ang) * r * 0.55),
                                 (bx + math.cos(ang) * r,
                                  by + math.sin(ang) * r), 3)
        # anneau dore scintillant + les 6 poissons retrouves en orbite
        cyc = min(360, MG_BOTTOM - 620)
        pygame.draw.circle(surf, (250, 210, 80), (WIDTH // 2, cyc),
                           int(64 + 6 * math.sin(t / 300.0)), 5)
        pygame.draw.circle(surf, (255, 240, 180), (WIDTH // 2, cyc),
                           int(84 + 8 * math.sin(t / 300.0 + 1.0)), 2)
        for k in range(6):
            ang = t / 900.0 + k * math.pi / 3
            fx = WIDTH // 2 + math.cos(ang) * 120
            fy = cyc + math.sin(ang) * 46
            tmp = pygame.Surface((48, 32), pygame.SRCALPHA)
            draw_fish(tmp, 24, 16, k)
            tmp = pygame.transform.smoothscale(tmp, (72, 48))
            surf.blit(tmp, (int(fx) - 36, int(fy) - 24))
        # bulles qui remontent dans l'aquarium de victoire
        for b in range(8):
            bp = (t / 1200.0 + b * 0.37) % 1.0
            bx = WIDTH // 2 + math.sin(b * 2.3) * 90
            by = cyc + 50 - bp * 100
            br = 2 + int(bp * 4)
            pygame.draw.circle(surf, (180, 220, 250, int(180 * (1 - bp))),
                               (int(bx), int(by)), br, 1)
        # neige qui tombe sur l'écran de victoire
        for b in range(40):
            bp = (t / 3000.0 + b * 0.173) % 1.0
            bx = (b * 137 + int(t * 15)) % WIDTH
            by = bp * HEIGHT
            pygame.draw.circle(surf, (255, 255, 255, int(200 * (1 - bp * 0.5))),
                               (int(bx), int(by)), 2)
        # textes festifs
        t1 = self.font_play.render("BRAVO, les poissons sont retrouvés !",
                                   True, (250, 210, 80))
        surf.blit(t1, ((WIDTH - t1.get_width()) // 2, cyc + 220))
        t2 = self.font_panel.render("Joyeux Noël !", True, (141, 224, 141))
        surf.blit(t2, ((WIDTH - t2.get_width()) // 2, cyc + 276))
        y = cyc + 330
        for l in wrap(SOLUTION, 40):
            tl = self.font_big.render(l, True, (240, 232, 216))
            surf.blit(tl, ((WIDTH - tl.get_width()) // 2, y))
            y += 40
        hint = ("Indices trouvés : %d/%d   ·   (R pour rejouer)" %
                (len(CLUES) - len(self.clues_left), len(CLUES)))
        th = self.font_med.render(hint, True, (154, 148, 168))
        surf.blit(th, ((WIDTH - th.get_width()) // 2,
                       min(y + 18, MG_BOTTOM - 30)))

    def draw(self, t=0.0):
        if self.state == "title":
            self.draw_title(t)
            return
        if self.state == "intro":
            self.draw_intro(t)
            return
        if self.state in ("platintro", "plat", "platwin"):
            self.draw_plat(t)
            return
        if self.state in ("arkintro", "ark", "arkwin"):
            self.draw_ark(t)
            return
        if self.state in ("invintro", "inv", "invwin"):
            self.draw_inv(t)
            return
        if self.state in ("pacintro", "pac", "pacwin"):
            self.draw_pac(t)
            return
        if self.state in ("memintro", "mem", "memwin"):
            if self.state == "memintro":
                self.draw_mini_intro("Memory de Noël", "Retrouve les 6 paires de cartes")
            elif self.state == "memwin":
                self.draw_mem_win(t)
            else:
                self.draw_mem(t)
            return
        if self.state in ("snowintro", "snow", "snowwin"):
            if self.state == "snowintro":
                self.draw_mini_intro("Bataille de boules de neige", "Touche les 8 cibles avant la fin du temps")
            elif self.state == "snowwin":
                self.draw_snow_win(t)
            else:
                self.draw_snow_game(t)
            return
        if self.state in ("cuisineintro", "cuisine", "cuisinewin"):
            if self.state == "cuisineintro":
                self.draw_mini_intro("Cuisine de Noël", "Appuie sur E au bon moment")
            elif self.state == "cuisinewin":
                self.draw_cuisine_win(t)
            else:
                self.draw_cuisine(t)
            return
        # le monde est rendu hors écran, puis SEULE LA PIÈCE COURANTE est
        # affichée, agrandie pour remplir la zone de vue (une pièce = un écran)
        self.update_room()
        surf = self.world
        surf.blit(self.bgs[self.floor], (0, 0))
        surf.blit(self.bgs_walls[self.floor], (0, 0))   # murs translucides

        # feu animé (cheminée du salon, RDC)
        if self.floor == 0:
            draw_fire_anim(surf, 9 * TILE + 14, 11 * TILE + 8, t)
            # bougies vacillantes sur la table de fête et près de la cheminée
            draw_candle_anim(surf, 11 * TILE + 8, 14 * TILE + 6, t, 14)
            draw_candle_anim(surf, 13 * TILE + 24, 14 * TILE + 6, t + 1.3, 14)
            draw_candle_anim(surf, 8 * TILE + 20, 11 * TILE + 2, t + 2.1, 10)
            draw_candle_anim(surf, 16 * TILE + 4, 10 * TILE + 24, t + 0.7, 16)
            draw_candle_anim(surf, 17 * TILE + 28, 10 * TILE + 24, t + 3.5, 16)
        elif self.floor == 1:
            draw_candle_anim(surf, 13 * TILE + 16, 7 * TILE + 28, t + 0.5, 12)
            draw_candle_anim(surf, 12 * TILE + 4, 12 * TILE + 20, t + 2.2, 10)
        elif self.floor == 2:
            draw_candle_anim(surf, 10 * TILE + 20, 8 * TILE + 30, t + 1.1, 12)
            draw_candle_anim(surf, 15 * TILE + 8, 7 * TILE + 24, t + 2.8, 14)
            # neige uniquement sur les zones extérieures (Jardin/Cour) — flocons
            # de tailles variées avec dérive au vent
            spr = get_snow_sprite()
            spr_big = get_snow_sprite_big()
            for fl in self.flakes:
                fl[1] = (fl[1] + fl[2] * 0.016) % WORLD_H
                fl[0] += math.sin(t * 1.5 + fl[2]) * 0.5 + math.sin(t * 0.3) * 0.4
                if fl[0] < 0:
                    fl[0] += WIDTH
                elif fl[0] >= WIDTH:
                    fl[0] -= WIDTH
                tx, ty = int(fl[0]) // TILE, int(fl[1]) // TILE
                if zone_name_at(0, tx, ty) in OUTSIDE:
                    if fl[3] > 2.0:
                        surf.blit(spr_big, (fl[0], fl[1]))
                    else:
                        surf.blit(spr, (fl[0], fl[1]))

        # marqueurs des lieux a fouiller (cercle dore pulsant + "?")
        for spot in SEARCH_SPOTS:
            if spot["floor"] != self.floor or spot["key"] in self.searched:
                continue
            bob = math.sin(t / 280 + spot["pos"][0] * 1.7) * 3
            mcx = spot["pos"][0] * TILE + TILE // 2
            mcy = int(spot["pos"][1] * TILE - 10 + bob)
            pulse = 0.72 + 0.28 * math.sin(t / 240)
            mr = pygame.Surface((20, 20), pygame.SRCALPHA)
            pygame.draw.circle(mr, (int(250 * pulse), int(210 * pulse), 80, 220),
                               (10, 10), 8)
            surf.blit(mr, (int(mcx) - 10, mcy - 10))
            q = self.font_small.render("?", True, (24, 20, 32))
            surf.blit(q, (int(mcx) - q.get_width() // 2, mcy - q.get_height() // 2))
        if self.floor == 2 and self.fish_found:
            cx, cy = TABLE[0], TABLE[1] + 16
            pygame.draw.rect(surf, (150, 200, 220), (cx - 26, cy - 8, 52, 22))
            pygame.draw.rect(surf, (160, 138, 90), (cx - 26, cy + 8, 52, 6))
            pygame.draw.rect(surf, (188, 216, 232), (cx - 26, cy - 8, 52, 22), 2)
            for k in range(6):
                fx = cx + math.cos(t * 1.3 + k * 1.1) * 20
                fy = cy + 2 + math.sin(t * 1.7 + k * 2.0) * 5
                draw_fish(surf, fx, fy, k)

        # indices non trouvés (l'étang fait partie du décor)
        for key, c in CLUES.items():
            if key in self.clues_left and not c.get("decor") \
                    and c["floor"] == self.floor:
                draw_clue_object(surf, key,
                                 c["pos"][0] * TILE + TILE // 2,
                                 c["pos"][1] * TILE + TILE // 2)

        # suspects + enqueteur tries par y (superpositions coherentes)

        # cadeaux cachés trouvés, empilés sous le grand sapin du séjour
        if self.floor == 0 and self.gifts_found:
            for gi in sorted(self.gifts_found):
                col, rib = GIFT_COLORS[gi % len(GIFT_COLORS)]
                draw_gift(surf, int(12.05 * TILE + (gi % 3) * 26),
                          int(4.35 * TILE + (gi // 3) * 17), 15, 11, col, rib)

        # animaux farceurs (dessinés dans le monde, comme les suspects)
        self.draw_critters(surf, t)

        # suspects + enquêteur, du plus au moins profond (tri en y)
        cast = []
        tsec = t / 1000
        for s in SUSPECTS.values():
            if s["floor"] != self.floor:
                continue
            px_, py_ = suspect_pos(s, tsec)
            cx, cy = px_ * TILE + TILE // 2, py_ * TILE + TILE // 2
            cast.append((cy, s, cx))
        cast.append((self.player.rect.centery, None, 0))
        cast.sort(key=lambda it: it[0])
        for cy_, s, cx in cast:
            if s is not None:
                ph = tsec % 2.6   # fente d'escrime d'Edouard (periodique)
                lunge = math.sin(ph / 0.6 * math.pi) if (s.get("lunge") and ph < 0.6) else 0.0
                dance = -abs(math.sin(tsec * 6.0)) * 5 if s.get("dance") else 0
                sway = math.sin(tsec * 6.0) * 5 if s.get("dance") else 0
                draw_character(surf, cx + int(lunge * 8 + sway), int(cy_ + dance), s["look"],
                               1 if self.player.rect.centerx > cx else -1, lunge)
                if s.get("sing"):
                    draw_sing_notes(surf, cx, int(cy_ + dance), t)
            else:
                draw_player(surf, self.player)
        self.draw_fx(surf)
        # murs HAUTS translucides PAR-DESSUS les personnages : le mur departe
        # vraiment au-dessus de sa tuile et on voit l'enqueteur marcher derriere
        surf.blit(self.bgs_faces[self.floor], (0, 0))

        # esprit Noël : étoiles + guirlandes scintillantes
        draw_twinkles(surf, self.floor, t)

        # éclairage nocturne (+ torche autour de l'enquêteur)
        surf.blit(self.glows[self.floor], (0, 0), special_flags=pygame.BLEND_RGB_ADD)
        px, py = self.player.rect.center
        dark = self.darkness[self.floor].copy()
        torch = 140
        dark.blit(make_light_mask(torch), (px - torch, py - torch),
                  special_flags=pygame.BLEND_RGBA_SUB)
        surf.blit(dark, (0, 0))

        # brouillard de guerre : les zones jamais visitees restent obscures
        ex = self.explored[self.floor]
        fog_edge = pygame.Surface((TILE, TILE), pygame.SRCALPHA)
        fog_edge.fill((5, 6, 14, 128))
        fog_full = pygame.Surface((TILE, TILE), pygame.SRCALPHA)
        fog_full.fill((5, 6, 14, 237))
        for fy in range(MAP_H):
            for fx in range(MAP_W):
                    if (fx, fy) in ex:
                        continue
                    edge = any((fx + dx, fy + dy) in ex
                               for dx in (-1, 0, 1) for dy in (-1, 0, 1))
                    surf.blit(fog_edge if edge else fog_full, (fx * TILE, fy * TILE))

        # ---- vue d'ensemble : TOUT l'étage est visible, la caméra suit l'enquêteur
        if self.room is None:
            self.room = (0, 0, MAP_W, MAP_H)
            self.room_name = FLOOR_NAMES[self.floor]
            self.room_floor = self.floor
        # zoom : 0 = tout l'étage (maison + cour + jardin) tient à l'écran ;
        # sinon la caméra suit l'enquêteur en douceur (bornée à la carte)
        map_w, map_h = MAP_W * TILE, MAP_H * TILE
        z = ZOOMS[self.zoom]
        if z == 0:
            s = min(VIEW_W / map_w, VIEW_H / map_h)
            cx0, cy0 = 0, 0
            ox = (VIEW_W - map_w * s) / 2
            oy = (VIEW_H - map_h * s) / 2
            region = surf.subsurface((0, 0, map_w, map_h))
            scaled = pygame.transform.smoothscale(
                region, (max(1, int(round(map_w * s))), max(1, int(round(map_h * s)))))
        else:
            s = z
            cam = getattr(self, "cam", None)
            if cam is None or getattr(self, "cam_floor", None) != self.floor:
                cam = self.cam = [float(px), float(py)]
                self.cam_floor = self.floor
            cam[0] += (px - cam[0]) * 0.14
            cam[1] += (py - cam[1]) * 0.14
            vw = min(VIEW_W / s, map_w)
            vh = min(VIEW_H / s, map_h)
            cx0 = min(max(cam[0] - vw / 2, 0), map_w - vw)
            cy0 = min(max(cam[1] - vh / 2, 0), map_h - vh)
            ox = (VIEW_W - vw * s) / 2
            oy = (VIEW_H - vh * s) / 2
            region = surf.subsurface((int(cx0), int(cy0),
                                      max(1, int(round(vw))), max(1, int(round(vh)))))
            scaled = pygame.transform.smoothscale(region, (VIEW_W if vw * s >= VIEW_W else max(1, int(round(vw * s))),
                                                           VIEW_H if vh * s >= VIEW_H else max(1, int(round(vh * s)))))
        self.screen.fill((11, 9, 18))
        self.screen.blit(scaled, (int(ox), int(oy)))
        self.screen.blit(self.vignette, (0, int(oy)))

        # étiquettes des suspects présents dans la pièce (espace écran)
        tsec = t / 1000
        for s_ in SUSPECTS.values():
            if s_["floor"] != self.floor:
                continue
            sp = suspect_pos(s_, tsec)
            if not self.near(sp):
                continue
            sx = ox + (sp[0] * TILE + TILE // 2 - cx0) * s
            sy = oy + (sp[1] * TILE - cy0) * s - 26
            lbl = self.font_lbl.render(s_["name"] + " (E)", True, (255, 240, 200))
            rect = lbl.get_rect(center=(int(sx), int(sy)))
            bg = rect.inflate(10, 6)
            pygame.draw.rect(self.screen, (20, 18, 26), bg, border_radius=5)
            self.screen.blit(lbl, rect)

        if self.show_map:
            self.draw_sidebar(t)

        # HUD en surimpression : bandeau haut translucide
        surf = self.screen
        bar = pygame.Surface((VIEW_W, 44), pygame.SRCALPHA)
        bar.fill((8, 7, 12, 180))
        surf.blit(bar, (0, 0))
        # liseré guirlande tricolore (esprit Noël)
        fest = [(230, 90, 90), (58, 160, 80), (250, 210, 80)]
        x = 0
        i = int(t * 2)
        while x < VIEW_W:
            pygame.draw.rect(surf, fest[i % 3], (x, 42, 24, 2))
            x += 24
            i += 1
        surf.blit(self.font.render(
            f"{FLOOR_NAMES[self.floor]} · {self.zone_at()}", True,
            (240, 225, 190)), (12, 8))
        hint = "E fouiller  B balai  J journal  M carte"
        zone = self.zone_at()
        if self.floor == 2 and zone == "Salle de jeux":
            hint += "  🎴 E = Memory"
        elif self.floor == 0 and zone in ("Cour", "Jardin"):
            hint += "  ☃️ E = Bataille de neige"
        elif self.floor == 0 and zone == "Cuisine":
            hint += "  🎂 E = Cuisine de Noël"
        surf.blit(self.font_small.render(hint, True, (170, 160, 150)), (12, 28))
        ct = self.font_small.render(
            f"Indices {len(CLUES) - len(self.clues_left)}/{len(CLUES)} · "
            f"Témoins {len(self.heard)}/{len(SUSPECTS)} · "
            f"Cadeaux {len(self.gifts_found)}/{len(HIDDEN_GIFTS)}",
            True, (216, 201, 160))
        surf.blit(ct, (VIEW_W - ct.get_width() - 12, 16))
        if self.banner:
            b = self.font.render(self.banner, True, (255, 240, 200))
            rect = b.get_rect(center=(VIEW_W // 2, 22))
            bg = rect.inflate(20, 10)
            pygame.draw.rect(surf, (20, 18, 26), bg, border_radius=6)
            surf.blit(b, rect)

        # panneaux
        if self.dialog:
            self.draw_panel(self.dialog[0],
                            wrap(self.dialog[1], 38) + ["", "(E pour continuer)"],
                            (120, 160, 220))
        elif self.state == "journal":
            # gros texte : entrees les plus recentes qui tiennent dans le cadre
            max_lines = max(6, (HEIGHT - 120 - 80) // 48)
            counts = [len(wrap(l, 38)) + 1 for l in self.journal]
            total, start = 2, len(self.journal)  # "" + "(J pour fermer)"
            for i in range(len(self.journal) - 1, -1, -1):
                if total + counts[i] > max_lines:
                    break
                total += counts[i]
                start = i
            lines = []
            if start >= len(self.journal):
                lines.append("Journal vide.")
            for l in self.journal[start:]:
                lines.extend(wrap(l, 38))
                lines.append("")
            lines.append("(J pour fermer)")
            self.draw_panel("Journal d'enquête", lines, (150, 150, 170))
        elif self.state == "win":
            self.draw_win(t)

        pygame.display.flip()

    # -- entrées ------------------------------------------------------------

    def handle_key(self, event):
        if event.type != pygame.KEYDOWN:
            return
        k = event.key
        if self.state == "title":
            if k in (pygame.K_SPACE, pygame.K_RETURN, pygame.K_e):
                self.start_intro()
            return
        if self.state == "intro":
            if k in (pygame.K_SPACE, pygame.K_RETURN, pygame.K_e):
                self.end_intro()
            return
        if k == pygame.K_m:
            self.show_map = not self.show_map
            self.banner = ("Mini-carte affichée (M pour la masquer)"
                           if self.show_map else "Mini-carte masquée (M pour l'afficher)")
            return
        if self.state in ("platintro", "plat", "arkintro", "ark",
                          "invintro", "inv", "pacintro", "pac",
                          "memintro", "mem", "snowintro", "snow",
                          "cuisineintro", "cuisine"):
            if k == pygame.K_ESCAPE:
                self.state = "play"
                self.set_music_floor(self.floor)
                self.banner = "Mini-jeu quitté."
                return
            if k == pygame.K_r:
                self.reset()
            if self.state == "pacintro" and k in (pygame.K_SPACE, pygame.K_e,
                                                  pygame.K_RETURN):
                self.init_pac()
                self.state = "pac"
                return  # passer l'intro du mini-jeu
            if self.state == "ark" and k in (pygame.K_SPACE, pygame.K_e, pygame.K_b, pygame.K_RETURN):
                self.shoot_ark()
            if self.state == "inv" and k in (pygame.K_SPACE, pygame.K_e, pygame.K_b, pygame.K_RETURN):
                self.shoot_inv()
            if self.state == "snow" and k in (pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.snow_shoot()
            if self.state == "cuisine" and k in (pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.cuisine_hit()
            if self.state == "mem" and k == pygame.K_ESCAPE:
                self.state = "play"
                self.set_music_floor(self.floor)
            if self.state == "snow" and k == pygame.K_ESCAPE:
                self.state = "play"
                self.set_music_floor(self.floor)
            if self.state == "cuisine" and k == pygame.K_ESCAPE:
                self.state = "play"
                self.set_music_floor(self.floor)
            return
        if self.state == "platwin":
            if k == pygame.K_r:
                self.reset()
            elif k == pygame.K_ESCAPE:
                self.finish_plat()
            elif k in (pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.finish_plat()
            return
        if self.state == "arkwin":
            if k == pygame.K_r:
                self.reset()
            elif k == pygame.K_ESCAPE:
                self.finish_ark()
            elif k in (pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.finish_ark()
            return
        if self.state == "invwin":
            if k == pygame.K_r:
                self.reset()
            elif k == pygame.K_ESCAPE:
                self.finish_inv()
            elif k in (pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.finish_inv()
            return
        if self.state == "pacwin":
            if k == pygame.K_r:
                self.reset()
            elif k == pygame.K_ESCAPE:
                self.finish_pac()
            elif k in (pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.finish_pac()
            return
        if self.state == "memwin":
            if k in (pygame.K_ESCAPE, pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.state = "play"
                self.set_music_floor(self.floor)
            return
        if self.state == "snowwin":
            if k in (pygame.K_ESCAPE, pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.state = "play"
                self.set_music_floor(self.floor)
            return
        if self.state == "cuisinewin":
            if k in (pygame.K_ESCAPE, pygame.K_SPACE, pygame.K_e, pygame.K_RETURN):
                self.state = "play"
                self.set_music_floor(self.floor)
            return
        if self.state == "ark":
            if k == pygame.K_r:
                self.reset()
            elif k in (pygame.K_SPACE, pygame.K_e, pygame.K_b, pygame.K_RETURN):
                self.shoot_ark()
            return
        if self.state == "play":
            if k in (pygame.K_e, pygame.K_RETURN):
                self.interact()
            elif k == pygame.K_b:
                self.fx_sweep()
                if not self.try_chase():
                    self.banner = "Aucun animal à portée du balai."
            elif k in (pygame.K_PLUS, pygame.K_KP_PLUS, pygame.K_EQUALS):
                self.zoom = min(self.zoom + 1, len(ZOOMS) - 1)
                self.cam = None  # recadrage immediat sur l'enqueteur
                self.banner = zoom_label(self.zoom)
            elif k in (pygame.K_MINUS, pygame.K_KP_MINUS):
                self.zoom = max(self.zoom - 1, 0)
                self.cam = None  # recadrage immediat sur l'enqueteur
                self.banner = zoom_label(self.zoom)
            elif k == pygame.K_j:
                self.state = "journal"
        elif self.state == "dialog":
            if k in (pygame.K_e, pygame.K_RETURN, pygame.K_SPACE):
                self.dialog = None
                self.state = "play"
        elif self.state == "journal":
            if k in (pygame.K_j, pygame.K_e, pygame.K_ESCAPE):
                self.state = "play"
        elif self.state == "win":
            if k == pygame.K_r:
                self.reset()
                self.set_music_floor(self.floor)

    def run(self):
        clock = pygame.time.Clock()
        t = 0.0
        running = True
        while running:
            dt = clock.tick(FPS) / 1000.0
            t += dt
            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    running = False
                elif event.type == pygame.KEYDOWN and event.key == pygame.K_ESCAPE and self.state not in (
                        "platintro", "plat", "platwin", "arkintro", "ark", "arkwin",
                        "invintro", "inv", "invwin", "pacintro", "pac", "pacwin",
                        "memintro", "mem", "memwin", "snowintro", "snow", "snowwin",
                        "cuisineintro", "cuisine", "cuisinewin"):
                    running = False
                elif event.type == pygame.MOUSEBUTTONDOWN and self.state == "mem":
                    self.mem_click(event.pos[0], event.pos[1])
                else:
                    self.handle_key(event)
            if self.state == "intro":
                self.intro_t += dt
                if self.intro_t > 7.2:
                    self.end_intro()
            elif self.state == "platintro":
                self.plat_intro_t += dt
                if self.plat_intro_t > 3.2:
                    self.init_plat()
                    self.state = "plat"
            elif self.state == "plat":
                self.update_plat(pygame.key.get_pressed())
            elif self.state == "platwin":
                self.plat_win_t += dt
                if self.plat_win_t > 9.0:
                    self.finish_plat()
            elif self.state == "arkintro":
                self.ark_intro_t += dt
                if self.ark_intro_t > 3.2:
                    self.init_ark()
                    self.state = "ark"
            elif self.state == "ark":
                self.update_ark(pygame.key.get_pressed())
            elif self.state == "arkwin":
                self.ark_win_t += dt
                if self.ark_win_t > 9.0:
                    self.finish_ark()
            elif self.state == "invintro":
                self.inv_intro_t += dt
                if self.inv_intro_t > 3.2:
                    self.init_inv()
                    self.state = "inv"
            elif self.state == "inv":
                self.update_inv(pygame.key.get_pressed())
            elif self.state == "invwin":
                self.inv_win_t += dt
                if self.inv_win_t > 9.0:
                    self.finish_inv()
            elif self.state == "pacintro":
                self.pac_intro_t += dt
                if self.pac_intro_t > 3.4:
                    self.init_pac()
                    self.state = "pac"
            elif self.state == "pac":
                self.update_pac(pygame.key.get_pressed())
            elif self.state == "pacwin":
                self.pac_win_t += dt
                if self.pac_win_t > 9.0:
                    self.finish_pac()
            elif self.state == "memintro":
                self.mem_intro_t += dt
                if self.mem_intro_t > 2.5:
                    self.init_mem()
                    self.state = "mem"
            elif self.state == "mem":
                self.update_mem(dt)
            elif self.state == "memwin":
                self.mem_win_t += dt
            elif self.state == "snowintro":
                self.snow_intro_t += dt
                if self.snow_intro_t > 2.5:
                    self.init_snow()
                    self.state = "snow"
            elif self.state == "snow":
                self.update_snow(dt, pygame.key.get_pressed())
            elif self.state == "snowwin":
                self.snow_win_t += dt
            elif self.state == "cuisineintro":
                self.cuisine_intro_t += dt
                if self.cuisine_intro_t > 2.5:
                    self.init_cuisine()
                    self.state = "cuisine"
            elif self.state == "cuisine":
                self.update_cuisine(dt)
            elif self.state == "cuisinewin":
                self.cuisine_win_t += dt
            dx = dy = 0
            if self.state == "play":
                keys = pygame.key.get_pressed()
                if keys[pygame.K_z] or keys[pygame.K_UP] or keys[pygame.K_w]:
                    dy -= 1
                if keys[pygame.K_s] or keys[pygame.K_DOWN]:
                    dy += 1
                if keys[pygame.K_q] or keys[pygame.K_LEFT]:
                    dx -= 1
                if keys[pygame.K_d] or keys[pygame.K_RIGHT]:
                    dx += 1
            self.music_update()
            if self.state == "play":
                update_critters(dt)
                self.update_fx(dt)
                self.check_sound_cues()
            if dx or dy:
                self.player.move(dx, dy, self.solids_f[self.floor])
                self.check_stairs()
                self.update_room()
                self.step_t -= dt
                if self.step_t <= 0:
                    self.step_fx()
                    self.step_t = 0.27
                tx = self.player.rect.centerx // TILE
                ty = self.player.rect.centery // TILE
                if (tx, ty) in (STAIR_UP, STAIR_DOWN) and not self.stair_lock:
                    self.banner = "Marchez vers le nord pour monter, vers le sud pour descendre."
            self.draw(t)
        pygame.quit()


if __name__ == "__main__":
    Game().run()
