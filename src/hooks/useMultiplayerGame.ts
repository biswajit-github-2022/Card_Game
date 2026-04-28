import { useState, useEffect, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

// In production, connect to the same server serving the page.
// In development, connect to the local backend on port 3001.
const SOCKET_URL = import.meta.env.PROD
  ? window.location.origin
  : 'http://localhost:3001';

export interface CardData {
  id: number;
  value: number;
  label: string;
  isFlipped: boolean;
  isTemporary: boolean;
}

export interface GameState {
  cards: CardData[];
  currentPlayerIndex: number;
  nextExpected: number;
  winner: 1 | 2 | null;
  scores: [number, number];
  isProcessing: boolean;
  lastFlippedId: number | null;
  turnMessage: string;
}

export function useMultiplayerGame() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [roomId, setRoomId] = useState<string>('');
  const [playerNumber, setPlayerNumber] = useState<1 | 2 | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.on('roomCreated', ({ roomId, playerNumber }) => {
      setRoomId(roomId);
      setPlayerNumber(playerNumber);
    });

    newSocket.on('roomJoined', ({ roomId, playerNumber, state }) => {
      setRoomId(roomId);
      setPlayerNumber(playerNumber as (1 | 2));
      setGameState(state);
    });

    newSocket.on('gameStateUpdate', (state: GameState) => {
      setGameState(state);
    });

    newSocket.on('error', (msg: string) => {
      setError(msg);
      setTimeout(() => setError(null), 3000);
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const createRoom = useCallback((id: string) => {
    if (socket) socket.emit('createRoom', id);
  }, [socket]);

  const joinRoom = useCallback((id: string) => {
    if (socket) socket.emit('joinRoom', id);
  }, [socket]);

  const flipCard = useCallback((cardId: number) => {
    if (socket && roomId) {
      socket.emit('flipCard', { roomId, cardId });
    }
  }, [socket, roomId]);

  const restartGame = useCallback(() => {
    if (socket && roomId) {
      socket.emit('restartGame', roomId);
    }
  }, [socket, roomId]);

  return {
    roomId,
    playerNumber,
    gameState,
    error,
    createRoom,
    joinRoom,
    flipCard,
    restartGame
  };
}
