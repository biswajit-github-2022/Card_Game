import { useState, useEffect } from 'react';
import { useMultiplayerGame } from './hooks/useMultiplayerGame';
import GameBoard from './components/GameBoard';
import PlayerPanel from './components/PlayerPanel';
import WinnerModal from './components/WinnerModal';
import './App.css';

function App() {
  const { 
    roomId, 
    playerNumber, 
    gameState, 
    error, 
    createRoom, 
    joinRoom, 
    flipCard, 
    restartGame 
  } = useMultiplayerGame();

  const [inputRoomId, setInputRoomId] = useState('');
  const [showRoleReveal, setShowRoleReveal] = useState(false);

  // Trigger reveal when player role is first assigned
  useEffect(() => {
    if (playerNumber && gameState && !showRoleReveal) {
      setShowRoleReveal(true);
      const timer = setTimeout(() => setShowRoleReveal(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [playerNumber, !!gameState]);

  /* ---------- Lobby / Start Screen ---------- */
  if (!playerNumber || !gameState) {
    return (
      <div className="app">
        <div className="bg-blob blob-1" />
        <div className="bg-blob blob-2" />

        <div className="start-screen">
          <div className="logo-section">
            <span className="logo-icon">🃏</span>
            <h1 className="logo-title">Flip Royale</h1>
            <p className="logo-tagline">Multiplayer Duel Mode</p>
          </div>

          <div className="lobby-controls">
            <div className="input-group">
              <input 
                type="text" 
                placeholder="Enter Room ID..." 
                value={inputRoomId}
                onChange={(e) => setInputRoomId(e.target.value)}
                className="room-input"
              />
              {error && <p className="error-text">{error}</p>}
            </div>
            
            <div className="button-row">
              <button 
                className="lobby-btn create" 
                onClick={() => createRoom(inputRoomId)}
                disabled={!inputRoomId}
              >
                Create Room
              </button>
              <button 
                className="lobby-btn join" 
                onClick={() => joinRoom(inputRoomId)}
                disabled={!inputRoomId}
              >
                Join Room
              </button>
            </div>
          </div>

          <div className="rules-card">
            <h2 className="rules-heading">Multiplayer Rules</h2>
            <ul className="rules-list">
              <li><span className="rule-num">1</span> Share your Room ID with a friend.</li>
              <li><span className="rule-num">2</span> You each play from your own browser.</li>
              <li><span className="rule-num">3</span> The board is synchronized in real-time.</li>
              <li><span className="rule-num">4</span> Correct sequence (A→10) wins the match!</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- Game Screen ---------- */
  return (
    <div className="app">
      <div className="bg-blob blob-1" />
      <div className="bg-blob blob-2" />

      <header className="game-header">
        <div className="header-left">
          <span className="header-icon">🃏</span>
          <div className="header-text">
            <h1 className="header-title">Flip Royale</h1>
            <span className="room-badge">Room: {roomId} | You are Player {playerNumber}</span>
          </div>
        </div>
        <button className="new-game-btn" onClick={restartGame}>
          Reset Match
        </button>
      </header>

      <div className={`turn-banner player-${gameState.currentPlayerIndex + 1}-accent`}>
        <p className="turn-message">{gameState.turnMessage}</p>
      </div>

      <main className="game-layout">
        <aside className="panel-left">
          <PlayerPanel
            playerNumber={1}
            score={gameState.scores[0]}
            isActive={gameState.currentPlayerIndex === 0}
            nextExpected={gameState.nextExpected}
          />
        </aside>

        <div className="board-area">
          <GameBoard
            cards={gameState.cards}
            onFlip={flipCard}
            onWrongAnimEnd={() => {}} // animations handled by server state delays
            disabled={gameState.isProcessing || !!gameState.winner || (gameState.currentPlayerIndex + 1 !== playerNumber)}
            lastFlippedId={gameState.lastFlippedId}
            currentPlayer={(gameState.currentPlayerIndex + 1) as (1 | 2)}
          />
        </div>

        <aside className="panel-right">
          <PlayerPanel
            playerNumber={2}
            score={gameState.scores[1]}
            isActive={gameState.currentPlayerIndex === 1}
            nextExpected={gameState.nextExpected}
          />
        </aside>
      </main>

      <div className="sequence-tracker">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((v) => (
          <span
            key={v}
            className={`seq-pill ${v < gameState.nextExpected ? 'done' : ''} ${
              v === gameState.nextExpected ? 'current' : ''
            }`}
          >
            {v === 1 ? 'A' : v}
          </span>
        ))}
      </div>

      {/* Winner modal */}
      {gameState.winner && (
        <WinnerModal
          winner={gameState.winner}
          scores={gameState.scores}
          onRestart={restartGame}
        />
      )}

      {/* Role Reveal Overlay */}
      {showRoleReveal && (
        <div className={`role-reveal-overlay player-${playerNumber}-theme`}>
          <div className="role-reveal-content">
            <span className="role-icon">{playerNumber === 1 ? '👑' : '⚔️'}</span>
            <p className="role-subtitle">You are</p>
            <h2 className="role-title">Player {playerNumber}</h2>
            <div className="role-divider"></div>
            <p className="role-hint">Your turn will be outlined in {playerNumber === 1 ? 'Blue' : 'Red'}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
