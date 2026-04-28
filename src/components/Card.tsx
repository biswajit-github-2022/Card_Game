import { useEffect, useRef } from 'react';
import type { CardData } from '../hooks/useGameLogic';
import './Card.css';

interface CardProps {
  card: CardData;
  onClick: (id: number) => void;
  onWrongAnimEnd: (id: number) => void;
  disabled: boolean;
  highlight: boolean;
  currentPlayer: 1 | 2;
}

const suitSymbols = ['♠', '♥', '♦', '♣'];

function getSuit(id: number) {
  return suitSymbols[id % 4];
}

function getSuitColor(id: number) {
  const s = id % 4;
  return s === 1 || s === 2 ? 'red-suit' : 'black-suit';
}

export default function Card({
  card,
  onClick,
  onWrongAnimEnd,
  disabled,
  highlight,
  currentPlayer,
}: CardProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isRevealed = card.isFlipped || card.isTemporary;

  useEffect(() => {
    if (card.isTemporary) {
      timerRef.current = setTimeout(() => {
        onWrongAnimEnd(card.id);
      }, 1200);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [card.isTemporary, card.id, onWrongAnimEnd]);

  const handleClick = () => {
    if (disabled || card.isFlipped || card.isTemporary) return;
    onClick(card.id);
  };

  const suit = getSuit(card.id);
  const suitColor = getSuitColor(card.id);

  return (
    <div
      className={`card-container ${isRevealed ? 'revealed' : ''} ${
        card.isTemporary ? 'wrong-flip' : ''
      } ${highlight && card.isFlipped ? 'correct-flip' : ''} ${
        disabled || card.isFlipped ? 'no-hover' : ''
      } player-${currentPlayer}-turn`}
      onClick={handleClick}
      id={`card-${card.id}`}
    >
      <div className="card-inner">
        {/* Back Face */}
        <div className="card-face card-back">
          <div className="card-back-pattern">
            <div className="pattern-diamond"></div>
            <div className="pattern-diamond sm"></div>
            <span className="card-back-icon">✦</span>
          </div>
        </div>

        {/* Front Face */}
        <div className={`card-face card-front ${suitColor}`}>
          <span className="card-value-top">{card.label}</span>
          <span className="card-suit-top">{suit}</span>
          <span className="card-value-center">{card.label}</span>
          <span className="card-suit-center">{suit}</span>
          <span className="card-value-bottom">{card.label}</span>
          <span className="card-suit-bottom">{suit}</span>
        </div>
      </div>
    </div>
  );
}
