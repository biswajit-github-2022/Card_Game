import './WinnerModal.css';

interface WinnerModalProps {
  winner: 1 | 2;
  scores: [number, number];
  onRestart: () => void;
}

export default function WinnerModal({ winner, scores, onRestart }: WinnerModalProps) {
  return (
    <div className="modal-overlay" id="winner-modal">
      <div className="modal-content">
        {/* Confetti particles */}
        <div className="confetti-container">
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className="confetti-piece"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
                backgroundColor: ['#6366f1', '#f43f5e', '#fbbf24', '#34d399', '#818cf8', '#fb7185'][
                  i % 6
                ],
              }}
            />
          ))}
        </div>

        <div className="winner-trophy">🏆</div>
        <h2 className="winner-title">
          Player {winner} <span className="wins-text">Wins!</span>
        </h2>
        <p className="winner-subtitle">
          Flipped all cards in the correct sequence!
        </p>

        <div className="final-scores">
          <div className={`final-score-card ${winner === 1 ? 'winner-card' : ''}`}>
            <span className="fs-label">Player 1</span>
            <span className="fs-value">{scores[0]}</span>
            <span className="fs-detail">cards</span>
          </div>
          <div className="vs-divider">vs</div>
          <div className={`final-score-card ${winner === 2 ? 'winner-card' : ''}`}>
            <span className="fs-label">Player 2</span>
            <span className="fs-value">{scores[1]}</span>
            <span className="fs-detail">cards</span>
          </div>
        </div>

        <button className="restart-btn" onClick={onRestart} id="restart-btn">
          <span className="btn-icon">🔄</span> Play Again
        </button>
      </div>
    </div>
  );
}
