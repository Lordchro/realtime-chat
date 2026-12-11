# Chat Temps Réel

Application de chat en temps réel construite avec **Node.js**, **Express** et **Socket.io**.

## Stack utilisée

| Technologie | Rôle |
| ----------- | ---- |
| Node.js     | Runtime serveur |
| Express     | Serveur HTTP, fichiers statiques (`public/`) |
| Socket.io   | Communication temps réel bidirectionnelle (WebSocket + fallback) |
| HTML / CSS / JS vanilla | Front-end sans framework (thème sombre, responsive) |

## Fonctionnalités

- Écran de connexion : choix du pseudo et du salon (`Général`, `Tech`, `Gaming`)
- Messagerie temps réel avec bulles distinctes (mes messages vs ceux des autres)
- **Indicateur "en train d'écrire..."** (débounce 1,5s, géré pour plusieurs utilisateurs)
- Messages système (bienvenue, arrivée/départ d'utilisateurs)
- Liste des utilisateurs connectés par salon
- **Bouton "Quitter le salon"** : retour à l'écran de connexion sans recharger la page
- Auto-scroll vers le bas à chaque nouveau message
- Design sombre moderne et responsive (mobile-friendly)

## Lancement

### Prérequis

- Node.js ≥ 18
- npm

### Installation

```bash
npm install
```

### Démarrage

```bash
npm start
```

Le serveur démarre sur `http://localhost:3000` (ou le port défini dans `process.env.PORT`).

Ouvrez l'URL dans votre navigateur. Pour tester le temps réel, ouvrez 2 onglets (ou une fenêtre de navigation privée) avec des pseudos différents.

## Structure du projet

```
realtime-chat/
├── server.js            # Serveur Express + Socket.io
├── package.json
├── .gitignore
├── public/
│   ├── index.html       # Écran de connexion + interface de chat
│   ├── css/
│   │   └── style.css    # Thème sombre, responsive, bulles de messages
│   └── js/
│       └── client.js    # Logique Socket.io côté client
├── README.md
└── HANDOFF.md
```

## Événements Socket.io

| Événement       | Sens              | Payload                                  |
| --------------- | ----------------- | ---------------------------------------- |
| `joinRoom`      | client → server   | `{ pseudo, room }`                       |
| `chatMessage`   | client → server   | `{ text }`                               |
| `chatMessage`   | server → room     | `{ id, pseudo, text, time }`             |
| `typing`        | client → server   | —                                        |
| `stopTyping`    | client → server   | —                                        |
| `typing`        | server → room*    | `{ pseudo }`                             |
| `stopTyping`    | server → room*    | `{ pseudo }`                             |
| `systemMessage` | server → client   | `string`                                 |
| `userList`      | server → room     | `[{ id, pseudo }]`                       |

\* diffusés uniquement aux *autres* membres du salon (`socket.to(room)`)