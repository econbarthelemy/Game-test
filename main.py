"""L'Affaire du Manoir Noir — prototype de jeu d'enquête 2D.

Déplacement : ZQSD / WASD / flèches
Interagir : E    Journal : J    Accuser : A    Quitter : ÉCHAP
"""
import sys

import pygame

TILE = 32
MAP_W, MAP_H = 30, 20
WIDTH, HEIGHT = MAP_W * TILE, MAP_H * TILE + 64
FPS = 60

FLOOR = (52, 52, 60)
WALL = (110, 90, 70)
CARPET = (90, 40, 45)
GRASS = (44, 84, 48)
PATH = (120, 110, 95)

WHITE = (240, 240, 240)
YELLOW = (250, 210, 80)
GREEN = (120, 220, 120)
RED = (230, 90, 90)
BLUE = (110, 160, 250)
PURPLE = (190, 120, 230)
ORANGE = (240, 160, 70)
DARK = (24, 24, 30)
HUD_BG = (16, 16, 22)

# Carte : chaque zone est (rect en tuiles, couleur, nom)
ZONES = [
    ((0, 0, 30, 2), GRASS, "Jardin"),
    ((0, 2, 8, 18), GRASS, "Jardin"),
    ((8, 2, 14, 4), PATH, "Allée"),
    ((0, 18, 30, 2), GRASS, "Jardin"),
    ((22, 2, 8, 18), GRASS, "Jardin"),
    ((8, 2, 14, 18), FLOOR, "Manoir"),
    ((8, 6, 6, 6), CARPET, "Grand salon"),
    ((8, 12, 6, 8), FLOOR, "Cuisine"),
    ((14, 6, 8, 5), FLOOR, "Bibliothèque"),
    ((14, 11, 8, 9), FLOOR, "Couloir / chambres"),
    ((19, 14, 3, 3), CARPET, "Chambre d'Iris"),
]

# Murs : (rect en tuiles)
WALLS = [
    (8, 5, 14, 1),   # sépare allée / manoir (avec portes percées plus bas)
    (13, 6, 1, 6),
    (13, 12, 1, 8),
    (14, 11, 8, 1),
    (18, 6, 1, 5),
    (18, 12, 1, 8),
    (14, 14, 3, 1),
    (17, 16, 1, 2),
    (22, 6, 1, 5),
    (22, 12, 1, 8),
]

# Portes : tuiles de sol traversables dans les murs
DOORS = [(11, 5), (20, 5), (10, 11), (14, 14), (16, 14), (18, 11), (21, 11), (17, 16), (21, 16)]

SUSPECTS = {
    "iris": {
        "name": "Madame Iris",
        "color": PURPLE,
        "pos": (20, 15),
        "testimony": (
            "Madame Iris : « J'ai passé toute la soirée dans ma chambre, "
            "à lire près de la bougie. Je n'ai rien entendu. »"
        ),
    },
    "marcel": {
        "name": "Marcel le cuisinier",
        "color": ORANGE,
        "pos": (10, 15),
        "testimony": (
            "Marcel : « J'étais en cuisine. Vers minuit, j'ai vu une silhouette "
            "violette traverser le couloir... et une odeur de cire chaude. »"
        ),
    },
    "gardien": {
        "name": "Le gardien",
        "color": BLUE,
        "pos": (11, 3),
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


class Player:
    def __init__(self):
        self.rect = pygame.Rect(11 * TILE, 3 * TILE, 20, 20)
        self.speed = 3

    def move(self, dx, dy, solids):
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
        self.big = pygame.font.SysFont("consolas,dejavusansmono,monospace", 26, bold=True)
        self.small = pygame.font.SysFont("consolas,dejavusansmono,monospace", 14)

        self.solids = []
        for (x, y, w, h) in WALLS:
            for tx in range(x, x + w):
                for ty in range(y, y + h):
                    if (tx, ty) not in DOORS:
                        self.solids.append(pygame.Rect(tx * TILE, ty * TILE, TILE, TILE))
        # Bordures de la carte
        for tx in range(MAP_W):
            for ty in (0, MAP_H - 1):
                self.solids.append(pygame.Rect(tx * TILE, ty * TILE, TILE, TILE))
        for ty in range(MAP_H):
            for tx in (0, MAP_W - 1):
                self.solids.append(pygame.Rect(tx * TILE, ty * TILE, TILE, TILE))

        self.reset()

    def reset(self):
        self.player = Player()
        self.clues_left = set(CLUES)
        self.journal = []
        self.heard = set()
        self.state = "play"  # play / dialog / journal / accuse / win / lose
        self.banner = "Fouillez le manoir (E), interrogez les suspects, puis accusez (A)."
        self.dialog = None
        self.accuse_index = 0

    # ---------- helpers ----------

    def zone_at(self, rect):
        cx, cy = rect.centerx // TILE, rect.centery // TILE
        for (x, y, w, h), color, name in ZONES:
            if x <= cx < x + w and y <= cy < y + h:
                return name
        return "Manoir"

    def near(self, rect):
        sense = pygame.Rect(0, 0, 56, 56)
        sense.center = self.player.rect.center
        return sense.colliderect(rect)

    def interact(self):
        for key in list(self.clues_left):
            data = CLUES[key]
            if self.near(pygame.Rect(data["pos"][0] * TILE, data["pos"][1] * TILE, TILE, TILE)):
                self.clues_left.discard(key)
                self.journal.append(f"[INDICE] {data['name']} — {data['text']}")
                self.dialog = data["text"]
                self.state = "dialog"
                return
        for key, data in SUSPECTS.items():
            if self.near(pygame.Rect(data["pos"][0] * TILE, data["pos"][1] * TILE, TILE, TILE)):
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

    # ---------- rendering ----------

    def draw_world(self):
        for (x, y, w, h), color, _ in ZONES:
            pygame.draw.rect(self.screen, color, (x * TILE, y * TILE, w * TILE, h * TILE))
        for solid in self.solids:
            pygame.draw.rect(self.screen, WALL, solid)
        pygame.draw.rect(self.screen, DARK, (8 * TILE, 2 * TILE, 14 * TILE, 18 * TILE), 3)

        for key in self.clues_left:
            x, y = CLUES[key]["pos"]
            r = pygame.Rect(x * TILE + 8, y * TILE + 8, 16, 16)
            pulse = 4 if (pygame.time.get_ticks() // 400) % 2 == 0 else 2
            pygame.draw.circle(self.screen, YELLOW, r.center, 8)
            pygame.draw.circle(self.screen, WHITE, r.center, 8, pulse)

        for data in SUSPECTS.values():
            r = pygame.Rect(data["pos"][0] * TILE + 4, data["pos"][1] * TILE + 4, 24, 24)
            pygame.draw.rect(self.screen, data["color"], r, border_radius=6)
            label = self.small.render(data["name"].split()[0], True, DARK)
            self.screen.blit(label, (r.centerx - label.get_width() // 2, r.bottom + 2))

        p = self.player.rect
        pygame.draw.rect(self.screen, GREEN, p, border_radius=6)
        pygame.draw.circle(self.screen, DARK, (p.centerx - 4, p.centery - 4), 2)
        pygame.draw.circle(self.screen, DARK, (p.centerx + 4, p.centery - 4), 2)

    def draw_hud(self):
        pygame.draw.rect(self.screen, HUD_BG, (0, MAP_H * TILE, WIDTH, 64))
        zone = self.small.render(f"Lieu : {self.zone_at(self.player.rect)}", True, BLUE)
        goal = self.small.render(
            f"Indices : {len(self.journal)}/{len(CLUES)}   Temoignages : {len(self.heard)}/{len(SUSPECTS)}",
            True, YELLOW,
        )
        help_txt = self.small.render("E fouiller/parler   J journal   A accuser   ECHAP quitter", True, WHITE)
        self.screen.blit(zone, (10, MAP_H * TILE + 8))
        self.screen.blit(goal, (WIDTH - goal.get_width() - 10, MAP_H * TILE + 8))
        self.screen.blit(help_txt, (10, MAP_H * TILE + 36))
        if self.banner and self.state in ("play", "accuse"):
            tip = self.small.render(self.banner, True, GREEN)
            self.screen.blit(tip, (WIDTH // 2 - tip.get_width() // 2, MAP_H * TILE + 22))

    def draw_panel(self, lines, color=WHITE):
        overlay = pygame.Surface((WIDTH, HEIGHT - 64), pygame.SRCALPHA)
        overlay.fill((10, 10, 16, 220))
        self.screen.blit(overlay, (0, 0))
        y = 40
        for i, line in enumerate(lines):
            font = self.big if i == 0 else self.font
            surf = font.render(line, True, color if i == 0 else WHITE)
            self.screen.blit(surf, (40, y))
            y += 34 if i == 0 else 24

    def draw(self):
        self.screen.fill(DARK)
        self.draw_world()
        self.draw_hud()

        if self.state == "dialog":
            self.draw_panel(["Témoignage / Découverte", "", *wrap(self.dialog, 70), "", "(E pour continuer)"], YELLOW)
        elif self.state == "journal":
            lines = ["Journal d'enquête"]
            if not self.journal:
                lines += ["", "Aucun indice pour l'instant."]
            lines += ["", *self.journal, "", "(J pour fermer)"]
            self.draw_panel(lines)
        elif self.state == "accuse":
            keys = list(SUSPECTS)
            lines = ["Accusation"]
            lines += ["", "Choisissez un suspect :"]
            for i, key in enumerate(keys):
                mark = ">" if i == self.accuse_index else " "
                lines.append(f"  {mark} {SUSPECTS[key]['name']}")
            lines += ["", "(E pour accuser, A pour revenir)"]
            self.draw_panel(lines, RED)
        elif self.state in ("win", "lose"):
            title = "BRAVO, l'affaire est résolue !" if self.state == "win" else "Raté..."
            lines = [title, "", SOLUTION if self.state == "win" else "Le coupable était Madame Iris.",
                     "", f"Indices trouvés : {len(self.journal)}/{len(CLUES)}", "", "(R pour rejouer, ECHAP pour quitter)"]
            self.draw_panel(lines, GREEN if self.state == "win" else RED)
        pygame.display.flip()

    # ---------- loop ----------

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


if __name__ == "__main__":
    Game().run()
