import { useState, useCallback } from 'react';

export interface CardData {
  id: number;
  value: number;       // 1–10
  label: string;       // "A", "2", "3", …, "10"
  isFlipped: boolean;  // permanently revealed
  isTemporary: boolean; // briefly shown before flipping back
}

export interface GameState {
  cards: CardData[];
  currentPlayer: 1 | 2;
  nextExpected: number;         // the next value the sequence needs
  winner: 1 | 2 | null;
  scores: [number, number];     // cards each player contributed
  isProcessing: boolean;        // lock during flip animation
  gameStarted: boolean;
  lastFlippedId: number | null; // for highlight animation
  turnMessage: string;
}

function labelFor(value: number): string {
  return value === 1 ? 'A' : String(value);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(): CardData[] {
  const values = Array.from({ length: 10 }, (_, i) => i + 1);
  return shuffle(values).map((v, i) => ({
    id: i,
    value: v,
    label: labelFor(v),
    isFlipped: false,
    isTemporary: false,
  }));
}

const INITIAL_STATE: GameState = {
  cards: [],
  currentPlayer: 1,
  nextExpected: 1,
  winner: null,
  scores: [0, 0],
  isProcessing: false,
  gameStarted: false,
  lastFlippedId: null,
  turnMessage: 'Player 1, flip a card!',
};

export function useGameLogic() {
  const [state, setState] = useState<GameState>(INITIAL_STATE);

  /* ---- Start / Restart ---- */
  const startGame = useCallback(() => {
    setState({
      ...INITIAL_STATE,
      cards: buildDeck(),
      gameStarted: true,
      turnMessage: 'Player 1, flip a card to begin!',
    });
  }, []);

  /* ---- Flip a card ---- */
  const flipCard = useCallback((cardId: number) => {
    setState((prev) => {
      // guards
      if (prev.isProcessing || prev.winner) return prev;
      const card = prev.cards.find((c) => c.id === cardId);
      if (!card || card.isFlipped) return prev;

      const isCorrect = card.value === prev.nextExpected;

      if (isCorrect) {
        // Card stays face-up, player continues
        const newCards = prev.cards.map((c) =>
          c.id === cardId ? { ...c, isFlipped: true, isTemporary: false } : c
        );
        const newNext = prev.nextExpected + 1;
        const newScores: [number, number] = [...prev.scores];
        newScores[prev.currentPlayer - 1] += 1;

        const won = newNext > 10;

        return {
          ...prev,
          cards: newCards,
          nextExpected: newNext,
          scores: newScores,
          lastFlippedId: cardId,
          winner: won ? prev.currentPlayer : null,
          turnMessage: won
            ? `🎉 Player ${prev.currentPlayer} wins!`
            : `Correct! Find the ${labelFor(newNext)} next!`,
        };
      } else {
        // Wrong card — show it briefly, then flip back & switch player
        const newCards = prev.cards.map((c) =>
          c.id === cardId ? { ...c, isTemporary: true } : c
        );
        const nextPlayer: 1 | 2 = prev.currentPlayer === 1 ? 2 : 1;

        return {
          ...prev,
          cards: newCards,
          isProcessing: true,
          lastFlippedId: cardId,
          turnMessage: `Wrong! That was ${labelFor(card.value)}. Switching to Player ${nextPlayer}…`,
        };
      }
    });
  }, []);

  /* Called after the "wrong card" animation delay */
  const finishWrongFlip = useCallback((cardId: number) => {
    setState((prev) => {
      const newCards = prev.cards.map((c) =>
        c.id === cardId ? { ...c, isTemporary: false } : c
      );
      const nextPlayer: 1 | 2 = prev.currentPlayer === 1 ? 2 : 1;
      return {
        ...prev,
        cards: newCards,
        currentPlayer: nextPlayer,
        isProcessing: false,
        lastFlippedId: null,
        turnMessage: `Player ${nextPlayer}, find the ${labelFor(prev.nextExpected)}!`,
      };
    });
  }, []);

  return { state, startGame, flipCard, finishWrongFlip };
}
