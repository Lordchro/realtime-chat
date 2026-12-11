const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Servir le dossier public/ (page de connexion + interface de chat)
app.use(express.static(path.join(__dirname, 'public')));

// Salons disponibles (référence côté serveur)
const ROOMS = ['Général', 'Tech', 'Gaming'];

// Map roomId -> Set de { id, pseudo } pour la liste des utilisateurs connectés
const roomUsers = new Map(ROOMS.map((room) => [room, new Map()]));

function getUsers(room) {
  return Array.from((roomUsers.get(room) || new Map()).values());
}

io.on('connection', (socket) => {
  console.log(`[connect] ${socket.id}`);

  // L'utilisateur rejoint un salon
  socket.on('joinRoom', ({ pseudo, room }) => {
    if (!room || !roomUsers.has(room)) return;
    if (typeof pseudo !== 'string' || !pseudo.trim()) return;

    const cleanPseudo = pseudo.trim().slice(0, 30);
    const users = roomUsers.get(room);

    // Retirer l'utilisateur d'un éventuel précédent salon
    for (const [, otherUsers] of roomUsers) {
      if (otherUsers.delete(socket.id)) {
        io.to(room).emit('userList', getUsers(room));
      }
    }

    socket.join(room);
    users.set(socket.id, { id: socket.id, pseudo: cleanPseudo });
    socket.data.room = room;
    socket.data.pseudo = cleanPseudo;

    // Message système de bienvenue (visible par l'utilisateur seulement)
    socket.emit('systemMessage', `Bienvenue ${cleanPseudo} dans le salon #${room} !`);

    // Annoncer l'arrivée aux autres + diffuser la liste mise à jour
    socket.to(room).emit('systemMessage', `${cleanPseudo} a rejoint le salon.`);
    io.to(room).emit('userList', getUsers(room));
  });

  // Message de chat
  socket.on('chatMessage', ({ text }) => {
    const room = socket.data.room;
    if (!room || typeof text !== 'string' || !text.trim()) return;

    io.to(room).emit('chatMessage', {
      id: socket.id,
      pseudo: socket.data.pseudo,
      text: text.trim().slice(0, 2000),
      time: new Date().toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
  });

  // Indicateur de frappe : relayé aux autres utilisateurs du même salon
  socket.on('typing', () => {
    const room = socket.data.room;
    if (!room || !socket.data.pseudo) return;
    socket.to(room).emit('typing', { pseudo: socket.data.pseudo });
  });

  socket.on('stopTyping', () => {
    const room = socket.data.room;
    if (!room || !socket.data.pseudo) return;
    socket.to(room).emit('stopTyping', { pseudo: socket.data.pseudo });
  });

  // Déconnexion : retirer l'utilisateur de la liste et prévenir le salon
  socket.on('disconnect', () => {
    console.log(`[disconnect] ${socket.id}`);
    const room = socket.data.room;
    if (!room) return;

    const users = roomUsers.get(room);
    if (users && users.delete(socket.id)) {
      io.to(room).emit('systemMessage', `${socket.data.pseudo} a quitté le salon.`);
      io.to(room).emit('userList', getUsers(room));
    }
  });
});

server.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});