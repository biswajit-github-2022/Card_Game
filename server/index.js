const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

// Serve the built React frontend in production
app.use(express.static(path.join(__dirname, '..', 'dist')));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const rooms = new Map();

function labelFor(value) {
  return value === 1 ? 'A' : String(value);
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck() {
  const values = Array.from({ length: 10 }, (_, i) => i + 1);
  return shuffle(values).map((v, i) => ({
    id: i,
    value: v,
    label: labelFor(v),
    isFlipped: false,
    isTemporary: false,
  }));
}

function newGameState() {
  return {
    cards: buildDeck(),
    currentPlayerIndex: 0,
    nextExpected: 1,
    scores: [0, 0],
    winner: null,
    lastFlippedId: null,
    turnMessage: 'Waiting for Player 2...',
    isProcessing: false
  };
}

/**
 * Purge disconnected sockets from a room's player list.
 * Returns the cleaned array length.
 */
function cleanRoom(room) {
  room.players = room.players.filter(pid => {
    const s = io.sockets.sockets.get(pid);
    return s && s.connected;
  });
  return room.players.length;
}

io.on('connection', (socket) => {
  console.log('+ Connected:', socket.id);

  // ─── CREATE ───────────────────────────────────────────
  socket.on('createRoom', (roomId) => {
    let room = rooms.get(roomId);

    if (room) {
      // Room exists — clean stale players first
      cleanRoom(room);

      if (room.players.length >= 2) {
        socket.emit('error', 'Room is full');
        return;
      }

      // Room exists but creator left — let this user take over as P1
      if (room.players.length === 0) {
        room.players = [socket.id];
        room.gameState = newGameState();
      } else if (!room.players.includes(socket.id)) {
        // Someone is already waiting — this user becomes P2 via create
        room.players.push(socket.id);
      }
    } else {
      // Brand-new room
      room = {
        players: [socket.id],
        gameState: newGameState()
      };
      rooms.set(roomId, room);
    }

    socket.join(roomId);

    const playerNumber = room.players.indexOf(socket.id) + 1;
    socket.emit('roomCreated', { roomId, playerNumber });

    // If two players are now in, start the game
    if (room.players.length === 2) {
      room.gameState.turnMessage = 'Game Started! Player 1, find the Ace!';
      io.to(roomId).emit('gameStateUpdate', room.gameState);
    }

    console.log(`  Room "${roomId}": [${room.players.join(', ')}]`);
  });

  // ─── JOIN ─────────────────────────────────────────────
  socket.on('joinRoom', (roomId) => {
    const room = rooms.get(roomId);
    if (!room) {
      socket.emit('error', 'Room not found');
      return;
    }

    // Clean stale connections before checking capacity
    cleanRoom(room);

    // Already in the room? Just re-sync
    if (room.players.includes(socket.id)) {
      socket.join(roomId);
      const pn = room.players.indexOf(socket.id) + 1;
      socket.emit('roomJoined', { roomId, playerNumber: pn, state: room.gameState });
      return;
    }

    if (room.players.length >= 2) {
      socket.emit('error', 'Room is full');
      return;
    }

    room.players.push(socket.id);
    socket.join(roomId);

    room.gameState.turnMessage = 'Game Started! Player 1, find the Ace!';

    socket.emit('roomJoined', { roomId, playerNumber: 2, state: room.gameState });
    // Notify Player 1
    if (room.players[0]) {
      io.to(room.players[0]).emit('gameStateUpdate', room.gameState);
    }

    console.log(`  Room "${roomId}": [${room.players.join(', ')}]`);
  });

  // ─── FLIP ─────────────────────────────────────────────
  socket.on('flipCard', ({ roomId, cardId }) => {
    const room = rooms.get(roomId);
    if (!room || room.gameState.isProcessing || room.gameState.winner) return;

    const playerIndex = room.players.indexOf(socket.id);
    if (playerIndex === -1 || playerIndex !== room.gameState.currentPlayerIndex) return;

    const card = room.gameState.cards.find(c => c.id === cardId);
    if (!card || card.isFlipped || card.isTemporary) return;

    const isCorrect = card.value === room.gameState.nextExpected;

    if (isCorrect) {
      card.isFlipped = true;
      room.gameState.nextExpected += 1;
      room.gameState.scores[playerIndex] = room.gameState.nextExpected - 1;
      room.gameState.lastFlippedId = cardId;

      if (room.gameState.nextExpected > 10) {
        room.gameState.winner = playerIndex + 1;
        room.gameState.scores[playerIndex] = 10;
        room.gameState.turnMessage = `Incredible! Player ${playerIndex + 1} memorized the whole sequence!`;
      } else {
        room.gameState.turnMessage = `Correct! Now find ${labelFor(room.gameState.nextExpected)}...`;
      }

      io.to(roomId).emit('gameStateUpdate', room.gameState);
    } else {
      card.isTemporary = true;
      room.gameState.isProcessing = true;
      room.gameState.lastFlippedId = cardId;
      const nextPlayerIndex = (playerIndex + 1) % 2;
      room.gameState.turnMessage = `Wrong! That was ${labelFor(card.value)}. Progress reset!`;

      io.to(roomId).emit('gameStateUpdate', room.gameState);

      setTimeout(() => {
        const roomRef = rooms.get(roomId);
        if (!roomRef) return;

        roomRef.gameState.cards.forEach(c => {
          c.isFlipped = false;
          c.isTemporary = false;
        });

        roomRef.gameState.nextExpected = 1;
        roomRef.gameState.scores = [0, 0];
        roomRef.gameState.isProcessing = false;
        roomRef.gameState.currentPlayerIndex = nextPlayerIndex;
        roomRef.gameState.lastFlippedId = null;
        roomRef.gameState.turnMessage = `Player ${nextPlayerIndex + 1}, your turn! Start with Ace.`;

        io.to(roomId).emit('gameStateUpdate', roomRef.gameState);
      }, 1500);
    }
  });

  // ─── RESTART ──────────────────────────────────────────
  socket.on('restartGame', (roomId) => {
    const room = rooms.get(roomId);
    if (!room) return;

    room.gameState = newGameState();
    room.gameState.turnMessage = 'Game Restarted! Player 1, find the Ace!';

    io.to(roomId).emit('gameStateUpdate', room.gameState);
  });

  // ─── DISCONNECT ───────────────────────────────────────
  socket.on('disconnect', () => {
    console.log('- Disconnected:', socket.id);

    rooms.forEach((room, roomId) => {
      const idx = room.players.indexOf(socket.id);
      if (idx !== -1) {
        room.players.splice(idx, 1);
        console.log(`  Removed from "${roomId}". Remaining: [${room.players.join(', ')}]`);

        if (room.players.length === 0) {
          rooms.delete(roomId);
          console.log(`  Room "${roomId}" deleted (empty)`);
        } else {
          room.gameState.turnMessage = 'Opponent disconnected. Waiting for reconnect...';
          io.to(roomId).emit('gameStateUpdate', room.gameState);
        }
      }
    });
  });
});

// Catch-all route to serve the React app for any unknown paths (SPA routing)
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'));
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
