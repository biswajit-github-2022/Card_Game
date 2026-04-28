import Card from './Card';
import type { CardData } from '../hooks/useGameLogic';
import './GameBoard.css';

interface GameBoardProps {
  cards: CardData[];
  onFlip: (id: number) => void;
  onWrongAnimEnd: (id: number) => void;
  disabled: boolean;
  lastFlippedId: number | null;
  currentPlayer: 1 | 2;
}

export default function GameBoard({
  cards,
  onFlip,
  onWrongAnimEnd,
  disabled,
  lastFlippedId,
  currentPlayer,
}: GameBoardProps) {
  return (
    <section className="game-board" id="game-board">
      <div className="cards-grid">
        {cards.map((card, index) => (
          <div
            key={card.id}
            className="card-slot"
            style={{ animationDelay: `${index * 0.06}s` }}
          >
            <Card
              card={card}
              onClick={onFlip}
              onWrongAnimEnd={onWrongAnimEnd}
              disabled={disabled}
              highlight={card.id === lastFlippedId}
              currentPlayer={currentPlayer}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
