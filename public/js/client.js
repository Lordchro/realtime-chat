// Connexion Socket.io côté client
const socket = io();

// Éléments du DOM
const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const loginForm = document.getElementById('login-form');
const pseudoInput = document.getElementById('pseudo-input');
const roomSelect = document.getElementById('room-select');
const messagesEl = document.getElementById('messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const userListEl = document.getElementById('user-list');
const currentRoomName = document.getElementById('current-room-name');
const chatRoomName = document.getElementById('chat-room-name');
const connectionStatus = document.getElementById('connection-status');
const typingIndicator = document.getElementById('typing-indicator');
const leaveBtn = document.getElementById('leave-btn');

let currentRoom = null;
let myPseudo = null;
let pendingJoin = null;

// --- Indicateur de frappe ---
const typingUsers = new Set();
let typingTimeout = null;
let isTyping = false;

function joinRoom() {
  if (!pendingJoin) return;
  const { pseudo, room } = pendingJoin;
  pendingJoin = null;
  socket.emit('joinRoom', { pseudo, room });
}

function updateTypingIndicator() {
  if (typingUsers.size === 0) {
    typingIndicator.classList.add('hidden');
    typingIndicator.textContent = '';
    return;
  }
  const names = Array.from(typingUsers).join(', ');
  typingIndicator.textContent =
    typingUsers.size === 1
      ? `${names} est en train d'écrire...`
      : `${names} sont en train d'écrire...`;
  typingIndicator.classList.remove('hidden');
}

function stopTypingNow() {
  if (typingTimeout) {
    clearTimeout(typingTimeout);
    typingTimeout = null;
  }
  if (isTyping) {
    isTyping = false;
    socket.emit('stopTyping');
  }
}

function resetChat() {
  stopTypingNow();
  typingUsers.clear();
  updateTypingIndicator();
  messagesEl.innerHTML = '';
  userListEl.innerHTML = '';
  messageInput.value = '';
  currentRoom = null;
  myPseudo = null;
}

// --- Écran de connexion ---
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const pseudo = pseudoInput.value.trim();
  const room = roomSelect.value;
  if (!pseudo || !room) return;

  myPseudo = pseudo;
  currentRoom = room;
  pendingJoin = { pseudo, room };
  messagesEl.innerHTML = '';

  // Si déconnecté (ex : après avoir quitté un salon), reconnecter puis rejoindre
  if (socket.connected) {
    joinRoom();
  } else {
    socket.connect();
  }

  loginScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');
  currentRoomName.textContent = room;
  chatRoomName.textContent = room;
  messageInput.focus();
});

// --- Envoi d'un message ---
function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || !socket.connected) return;
  stopTypingNow();
  socket.emit('chatMessage', { text });
  messageInput.value = '';
  messageInput.focus();
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});

// Indicateur de frappe : emit `typing`, puis `stopTyping` après 1,5s d'inactivité
messageInput.addEventListener('input', () => {
  if (!socket.connected) return;
  if (!isTyping) {
    isTyping = true;
    socket.emit('typing');
  }
  if (typingTimeout) clearTimeout(typingTimeout);
  typingTimeout = setTimeout(stopTypingNow, 1500);
});

// Quitter le salon : déconnexion propre, retour à l'écran de connexion sans rechargement
leaveBtn.addEventListener('click', () => {
  stopTypingNow();
  socket.disconnect();
  resetChat();
  chatScreen.classList.add('hidden');
  loginScreen.classList.remove('hidden');
  pseudoInput.focus();
});

// --- Ajout d'une bulle de message dans le fil ---
function appendMessage({ pseudo, text, time, self }) {
  const msg = document.createElement('div');
  msg.className = 'message' + (self ? ' self' : '');

  const meta = document.createElement('div');
  meta.className = 'meta';

  const author = document.createElement('span');
  author.className = 'author';
  author.textContent = pseudo;

  const timeEl = document.createElement('span');
  timeEl.className = 'time';
  timeEl.textContent = time;

  meta.appendChild(author);
  meta.appendChild(timeEl);

  const body = document.createElement('div');
  body.className = 'text';
  body.textContent = text;

  msg.appendChild(meta);
  msg.appendChild(body);
  messagesEl.appendChild(msg);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function appendSystemMessage(text) {
  const el = document.createElement('div');
  el.className = 'system-message';
  el.textContent = text;
  messagesEl.appendChild(el);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// --- Événements Socket.io ---
socket.on('chatMessage', ({ id, pseudo, text, time }) => {
  // Un nouveau message de cet utilisateur implique qu'il a arrêté d'écrire
  typingUsers.delete(pseudo);
  updateTypingIndicator();
  appendMessage({ pseudo, text, time, self: id === socket.id });
});

socket.on('typing', ({ pseudo }) => {
  typingUsers.add(pseudo);
  updateTypingIndicator();
});

socket.on('stopTyping', ({ pseudo }) => {
  typingUsers.delete(pseudo);
  updateTypingIndicator();
});

socket.on('systemMessage', (text) => {
  appendSystemMessage(text);
});

socket.on('userList', (users) => {
  userListEl.innerHTML = '';
  users.forEach((user) => {
    const li = document.createElement('li');
    li.textContent = user.pseudo;
    userListEl.appendChild(li);
  });
});

socket.on('connect', () => {
  connectionStatus.textContent = '● Connecté';
  connectionStatus.className = 'status connected';
  joinRoom();
});

socket.on('disconnect', () => {
  connectionStatus.textContent = '● Déconnecté';
  connectionStatus.className = 'status disconnected';
});