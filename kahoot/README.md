# Quiz Party — espace multijoueur de Game-test

Sous-projet autonome inspiré de l'expérience Kahoot : un animateur crée un salon, les joueurs le rejoignent avec un code et répondent sur leur téléphone ou leur ordinateur. Le jeu principal dans `docs/` n'est pas modifié.

## Fonctionnalités

- Salon avec code à cinq caractères et lien d'invitation.
- Jusqu'à 50 joueurs connectés simultanément.
- Synchronisation temps réel par Server-Sent Events.
- Six questions de culture générale, quatre réponses par question.
- Chronomètre de 20 secondes et révélation de 5 secondes.
- Score de 500 à 1 000 points selon la rapidité pour une bonne réponse.
- Classement pendant la partie et podium final.
- Reconnexion automatique après rechargement grâce à un jeton conservé dans `sessionStorage`.
- Interface responsive, utilisable au clavier et adaptée aux préférences de réduction des animations.

## Lancer le sous-espace

Node.js 18 ou supérieur suffit. Aucune dépendance ni étape `npm install` n'est nécessaire.

```bash
npm start
```

Le serveur affiche l'adresse locale à ouvrir, par défaut `http://127.0.0.1:3000/kahoot/`. L'écoute est limitée à `127.0.0.1` par défaut.

Pour jouer sur plusieurs appareils, déployer ce sous-projet sur un serveur Node accessible aux joueurs, puis partager l'URL de ce serveur ou le code du salon. Une publication statique sur GitHub Pages ne fournit pas l'API et les connexions temps réel : le serveur `server.js` doit être exécuté.

Les variables d'environnement `HOST` et `PORT` permettent de configurer l'écoute lors d'un déploiement.

## Déroulé d'une partie

1. L'animateur saisit son pseudo et crée le salon.
2. Les joueurs ouvrent le lien d'invitation ou saisissent le code et leur pseudo.
3. L'animateur lance le quiz depuis le salon d'attente.
4. Les joueurs répondent une seule fois par question ; le serveur fait autorité sur le temps et le score.
5. L'animateur peut révéler la réponse immédiatement ou laisser le minuteur agir.
6. Le podium final permet de revenir au salon pour une nouvelle partie.

## Architecture

- `game.js` : salons, joueurs, questions, scores, minuteurs et états publics ou personnalisés.
- `server.js` : serveur HTTP Node, API JSON, événements temps réel et fichiers statiques.
- `public/index.html` : structure accessible de l'interface.
- `public/style.css` : thème responsive et réponses colorées.
- `public/app.js` : formulaires, rendu des écrans, actions et reconnexion.
- `test/` : tests du modèle, du rendu et d'une partie complète avec trois clients simultanés.

Les salons sont conservés en mémoire et expirent après deux heures sans connexion. Un redémarrage du serveur réinitialise donc les parties.

## Vérifications

```bash
npm run check
npm test
```

Les tests utilisent uniquement les modules natifs de Node.js et une adresse d'écoute loopback éphémère.
