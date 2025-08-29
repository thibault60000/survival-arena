import React, { useState, useEffect } from 'react';
import { Html } from '@react-three/drei';
import { useSpring, animated } from '@react-spring/web';
import useGameStore from '../store/gameStore';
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
    setPaused,
    showUI,
    levelLoadingState
  } = useGameStore();

  const [showWaveAnnouncement, setShowWaveAnnouncement] = useState(false);
  const [lastWave, setLastWave] = useState(-1); // Start at -1 so wave 0 triggers announcement
  const [showControls, setShowControls] = useState(true);

  const healthPercentage = (playerHealth / playerMaxHealth) * 100;

  // Animation for UI elements - show when obstacles start appearing
  const shouldShowUI = showUI && (levelLoadingState === 'obstacles-appearing' || levelLoadingState === 'complete');
  
  const statsAnimation = useSpring({
    opacity: shouldShowUI ? 1 : 0,
    transform: shouldShowUI ? 'translateY(0px)' : 'translateY(-20px)',
    config: { tension: 120, friction: 30 }
  });

  const controlsAnimation = useSpring({
    opacity: shouldShowUI ? 1 : 0,
    transform: shouldShowUI ? 'translateX(0px)' : 'translateX(20px)',
    config: { tension: 120, friction: 30, delay: 300 }
  });

  useEffect(() => {
    if (currentWave > lastWave && levelLoadingState === 'complete') {
      setShowWaveAnnouncement(true);
      setTimeout(() => setShowWaveAnnouncement(false), 2000);
      setLastWave(currentWave);
    }
  }, [currentWave, lastWave, levelLoadingState]);

  // Debug log
  console.log('UI Debug:', { isGameOver, showUI });

  // In-game HUD (hidden when game is over)
  if (!isGameOver) {
    return (
      <>
        <Html fullscreen>
          <div className="game-hud">
            {/* Stats Panel */}
            <animated.div className="stats-panel" style={statsAnimation}>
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
            </animated.div>

            {/* Controls Hint - Can be toggled */}
            {showControls && (
              <animated.div className="controls-hint" style={controlsAnimation}>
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
            </animated.div>
          )}

          {/* Show controls button when hidden */}
          {!showControls && (
            <animated.div 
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
                fontWeight: 700,
                ...controlsAnimation
              }}
              onClick={() => setShowControls(true)}
            >
              SHOW CONTROLS
            </animated.div>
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

  // Game Over Screen is now handled outside the canvas
  return null;
}