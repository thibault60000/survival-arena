import React, { useState, useEffect } from 'react';
import { Html } from '@react-three/drei';
import { Vector3 } from 'three';
import useGameStore from '../store/gameStore';
import { getLevelConfig } from '../utils/levelConfig';
import '../styles/GameUI.css';

export function UI() {
  const { 
    playerHealth, 
    playerMaxHealth, 
    currentLevel, 
    currentWave, 
    score, 
    isGameOver,
    isPaused,
    enemies,
    resetGame,
    setPaused
  } = useGameStore();

  const [showWaveAnnouncement, setShowWaveAnnouncement] = useState(false);
  const [lastWave, setLastWave] = useState(currentWave);
  const [showControls, setShowControls] = useState(true);

  const healthPercentage = (playerHealth / playerMaxHealth) * 100;

  useEffect(() => {
    if (currentWave > lastWave) {
      setShowWaveAnnouncement(true);
      setTimeout(() => setShowWaveAnnouncement(false), 2000);
      setLastWave(currentWave);
    }
  }, [currentWave, lastWave]);

  // In-game HUD (hidden when game is over)
  if (!isGameOver) {
    return (
      <>
        <Html fullscreen>
          <div className="game-hud">
            {/* Stats Panel */}
            <div className="stats-panel">
              <div className="stats-grid">
                <div className="stat-item">
                  <span className="stat-label">Level</span>
                  <span className="stat-value">{currentLevel}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Wave</span>
                  <span className="stat-value highlight">{currentWave + 1}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Score</span>
                  <span className="stat-value">{score}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Enemies</span>
                  <span className="stat-value highlight">{enemies.length}</span>
                </div>
                
                <div className="player-health-section">
                  <div className="health-label">PLAYER HEALTH</div>
                  <div className="health-bar-container">
                    <div 
                      className="health-bar-fill" 
                      style={{ width: `${healthPercentage}%` }}
                    ></div>
                    <span className="health-value">{Math.floor(playerHealth)} / {playerMaxHealth}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Controls Hint - Can be toggled */}
            {showControls && (
              <div className="controls-hint">
              <div className="controls-hint-item">
                <span className="control-key-hint">ZQSD</span>
                <span>Move</span>
              </div>
              <div className="controls-hint-item">
                <span className="control-key-hint">MOUSE</span>
                <span>Aim</span>
              </div>
              <div className="controls-hint-item">
                <span className="control-key-hint">CLICK</span>
                <span>Shoot</span>
              </div>
              <div className="controls-hint-item">
                <span className="control-key-hint">P</span>
                <span>Pause</span>
              </div>
              <div 
                className="controls-hint-item"
                style={{ 
                  marginTop: '0.5rem', 
                  paddingTop: '0.5rem', 
                  borderTop: '1px solid rgba(255,255,255,0.2)',
                  cursor: 'pointer'
                }}
                onClick={() => setShowControls(false)}
              >
                <span style={{ fontSize: '0.6rem', opacity: 0.7 }}>Click to hide controls</span>
              </div>
            </div>
          )}

          {/* Show controls button when hidden */}
          {!showControls && (
            <div 
              style={{
                position: 'absolute',
                bottom: '20px',
                right: '20px',
                background: 'rgba(10, 10, 10, 0.9)',
                border: '2px solid #00ff88',
                padding: '0.3rem 0.5rem',
                cursor: 'pointer',
                fontSize: '0.7rem',
                color: '#00ff88',
                fontFamily: 'Space Grotesk, monospace',
                fontWeight: 700
              }}
              onClick={() => setShowControls(true)}
            >
              SHOW CONTROLS
            </div>
          )}

            {/* Pause Menu */}
            {isPaused && (
              <>
                {/* Dark overlay for pause */}
                <div 
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0, 0, 0, 0.7)',
                    backdropFilter: 'blur(2px)',
                    pointerEvents: 'all',
                    zIndex: 100
                  }}
                  onClick={() => setPaused(false)}
                />
                <div className="pause-screen">
                  <div className="pause-card">
                    <h1 className="pause-title">PAUSED</h1>
                    <button
                      className="resume-button"
                      onClick={() => setPaused(false)}
                    >
                      RESUME
                    </button>
                    <div style={{
                      fontSize: '0.7rem',
                      color: '#ffffff',
                      marginTop: '0.75rem',
                      opacity: 0.8
                    }}>
                      Press P or click outside to resume
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Wave Announcement */}
            {showWaveAnnouncement && (
              <div className="wave-announcement">
                <h2 className="wave-text">
                  WAVE <span className="wave-number">{currentWave + 1}</span>
                </h2>
              </div>
            )}
          </div>
        </Html>
      </>
    );
  }

  // Game Over Screen (separate from in-game HUD)
  return (
    <>
      <Html fullscreen>
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(10, 10, 10, 0.98)',
            backdropFilter: 'blur(10px)',
            pointerEvents: 'all',
            zIndex: 1000,
            fontFamily: 'Space Grotesk, monospace'
          }}
        >
          <div 
            style={{
              background: '#ffffff',
              border: '6px solid #0a0a0a',
              padding: '3rem',
              textAlign: 'center',
              boxShadow: '10px 10px 0 #ff0066, 20px 20px 0 #0a0a0a',
              maxWidth: '500px',
              width: '90%',
              animation: 'slide-in 0.3s ease-out'
            }}
          >
            <h1 
              style={{
                fontSize: '3rem',
                fontWeight: 700,
                color: '#ff0066',
                margin: '0 0 2rem 0',
                textShadow: '3px 3px 0 #0a0a0a',
                letterSpacing: '-0.05em'
              }}
            >
              GAME OVER
            </h1>
            
            <div 
              style={{
                background: '#f0f0f0',
                border: '3px solid #0a0a0a',
                padding: '1.5rem',
                marginBottom: '2rem'
              }}
            >
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0.5rem 0',
                  borderBottom: '1px dashed #0a0a0a'
                }}
              >
                <span 
                  style={{
                    fontWeight: 700,
                    color: '#666',
                    textTransform: 'uppercase',
                    fontSize: '0.875rem'
                  }}
                >
                  Final Score
                </span>
                <span 
                  style={{
                    fontWeight: 700,
                    color: '#0a0a0a',
                    fontSize: '1.25rem'
                  }}
                >
                  {score}
                </span>
              </div>
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0.5rem 0',
                  borderBottom: '1px dashed #0a0a0a'
                }}
              >
                <span 
                  style={{
                    fontWeight: 700,
                    color: '#666',
                    textTransform: 'uppercase',
                    fontSize: '0.875rem'
                  }}
                >
                  Level Reached
                </span>
                <span 
                  style={{
                    fontWeight: 700,
                    color: '#0a0a0a',
                    fontSize: '1.25rem'
                  }}
                >
                  {currentLevel}
                </span>
              </div>
              <div 
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '0.5rem 0'
                }}
              >
                <span 
                  style={{
                    fontWeight: 700,
                    color: '#666',
                    textTransform: 'uppercase',
                    fontSize: '0.875rem'
                  }}
                >
                  Enemies Defeated
                </span>
                <span 
                  style={{
                    fontWeight: 700,
                    color: '#0a0a0a',
                    fontSize: '1.25rem'
                  }}
                >
                  {Math.floor(score / 10)}
                </span>
              </div>
            </div>
            
            <button
              style={{
                background: '#00ff88',
                border: '4px solid #0a0a0a',
                padding: '1rem 2rem',
                fontSize: '1.5rem',
                fontWeight: 700,
                letterSpacing: '0.05em',
                cursor: 'pointer',
                transition: 'all 0.2s',
                fontFamily: 'Space Grotesk, monospace'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translate(-4px, -4px)';
                e.currentTarget.style.boxShadow = '4px 4px 0 #ffff00, 8px 8px 0 #0a0a0a';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translate(0, 0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
              onClick={() => {
                // Reload the page to return to main menu
                window.location.reload();
              }}
            >
              BACK TO MENU
            </button>
          </div>
        </div>
      </Html>
    </>
  );
}