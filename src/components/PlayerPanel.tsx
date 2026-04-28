import './PlayerPanel.css';

interface PlayerPanelProps {
  playerNumber: 1 | 2;
  score: number;
  isActive: boolean;
  nextExpected: number;
}

function labelFor(v: number) {
  return v === 1 ? 'A' : String(v);
}

export default function PlayerPanel({
  playerNumber,
  score,
  isActive,
  nextExpected,
}: PlayerPanelProps) {
  return (
    <div
      className={`player-panel player-${playerNumber} ${isActive ? 'active' : ''}`}
      id={`player-panel-${playerNumber}`}
    >
      {/* Glow ring */}
      <div className="panel-glow" />

      <div className="panel-header">
        <div className="player-avatar">
          <span className="avatar-icon">{playerNumber === 1 ? '👑' : '⚔️'}</span>
        </div>
        <div className="player-info">
          <h3 className="player-name">Player {playerNumber}</h3>
          <span className={`player-badge ${isActive ? 'active-badge' : ''}`}>
            {isActive ? '● Your Turn' : '○ Waiting'}
          </span>
        </div>
      </div>

      <div className="panel-stats">
        <div className="stat">
          <span className="stat-label">Current Streak</span>
          <span className="stat-value">{score}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Looking For</span>
          <span className="stat-value highlight">{nextExpected <= 10 ? labelFor(nextExpected) : '✓'}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${(score / 10) * 100}%` }}
        />
      </div>
    </div>
  );
}
