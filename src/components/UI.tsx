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
    levelLoadingState,
    showWeaponSelection
  } = useGameStore();

  const [showWaveAnnouncement, setShowWaveAnnouncement] = useState(false);
  const [lastWave, setLastWave] = useState(-1);
  const [showControls, setShowControls] = useState(true);

  const healthPercentage = (playerHealth / playerMaxHealth) * 100;

  // Affiche l'UI quand les obstacles commencent à apparaître
  const shouldShowUI = showUI && (levelLoadingState === 'obstacles-appearing' || levelLoadingState === 'complete');
  
  // Réduire l'opacité quand le menu de sélection d'arme est visible
  const uiOpacity = showWeaponSelection ? 0.3 : 1;
  
  const statsAnimation = useSpring({
    opacity: shouldShowUI && !showWeaponSelection ? 1 : shouldShowUI && showWeaponSelection ? 0.3 : 0,
    transform: shouldShowUI ? 'translateY(0px)' : 'translateY(-20px)',
    config: { tension: 120, friction: 30 }
  });

  const controlsAnimation = useSpring({
    opacity: shouldShowUI && !showWeaponSelection ? 1 : shouldShowUI && showWeaponSelection ? 0.3 : 0,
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


  if (!isGameOver) {
    return (
      <>
        <Html fullscreen>
          <div className="game-hud" style={{ 
            opacity: uiOpacity,
            pointerEvents: showWeaponSelection ? 'none' : 'auto',
            filter: showWeaponSelection ? 'blur(3px)' : 'none',
            transition: 'all 0.3s ease'
          }}>
            {/* Panneau des stats */}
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

            {/* Aide aux contrôles */}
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

          {/* Bouton pour afficher les contrôles */}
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

            {/* Menu pause - caché pendant la sélection d'arme */}
            {isPaused && !showWeaponSelection && (
              <>
                {/* Overlay sombre pour la pause */}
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

            {/* Annonce de vague - cachée pendant la sélection d'arme */}
            {showWaveAnnouncement && !showWeaponSelection && (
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

  return null;
}