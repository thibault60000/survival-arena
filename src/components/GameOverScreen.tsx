import React from 'react';
import { useSpring, animated } from '@react-spring/web';
import useGameStore from '../store/gameStore';
import '../styles/GameOverScreen.css';

interface GameOverScreenProps {
  onRestart?: () => void;
}

export function GameOverScreen({ onRestart }: GameOverScreenProps) {
  const { score, currentLevel } = useGameStore();

  const slideAnimation = useSpring({
    from: { transform: 'translateY(-50px)', opacity: 0 },
    to: { transform: 'translateY(0px)', opacity: 1 },
    config: { tension: 200, friction: 25 }
  });

  const handleRestart = () => {
    if (onRestart) {
      onRestart();
    } else {
      window.location.reload();
    }
  };

  return (
    <div className="game-over-overlay">
      <animated.div className="game-over-card" style={slideAnimation}>
        <h1 className="game-over-title">GAME OVER</h1>
        
        <div className="final-stats">
          <div className="final-stat">
            <span className="final-stat-label">Final Score</span>
            <span className="final-stat-value">{score}</span>
          </div>
          <div className="final-stat">
            <span className="final-stat-label">Level Reached</span>
            <span className="final-stat-value">{currentLevel}</span>
          </div>
          <div className="final-stat">
            <span className="final-stat-label">Enemies Defeated</span>
            <span className="final-stat-value">{Math.floor(score / 10)}</span>
          </div>
        </div>
        
        <button
          className="restart-button"
          onClick={handleRestart}
        >
          BACK TO MENU
        </button>
      </animated.div>
    </div>
  );
}