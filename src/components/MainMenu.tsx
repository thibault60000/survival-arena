import React from 'react';
import '../styles/MainMenu.css';

interface MainMenuProps {
  onStart: () => void;
  onDebugStart: () => void;
}

export function MainMenu({ onStart, onDebugStart }: MainMenuProps) {
  return (
    <div className="main-menu">
      <div className="menu-background">
        <div className="grid-pattern"></div>
        <div className="floating-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
          <div className="shape shape-3"></div>
          <div className="shape shape-4"></div>
        </div>
      </div>
      
      <div className="menu-content">
        <div className="title-container">
          <h1 className="game-title">
            <span className="title-line">SURVIVAL</span>
            <span className="title-line accent">ARENA</span>
          </h1>
          <div className="title-underline"></div>
        </div>

        <div className="menu-card">
          <div className="card-decoration"></div>
          
          <div className="buttons-container">
            <button className="play-button" onClick={onStart}>
              <span className="button-text">PLAY</span>
              <div className="button-border"></div>
            </button>

            <button className="debug-button" onClick={onDebugStart}>
              <span className="button-text">DEBUG</span>
              <div className="button-border"></div>
              <div className="debug-indicator">
                <span className="debug-icon">⚙</span>
              </div>
            </button>
          </div>

          <div className="game-info">
            <div className="info-item">
              <span className="info-label">MODE</span>
              <span className="info-value">ENDLESS WAVES</span>
            </div>
            <div className="info-item">
              <span className="info-label">DIFFICULTY</span>
              <span className="info-value">PROGRESSIVE</span>
            </div>
          </div>

          <div className="controls-section">
            <h3 className="section-title">CONTROLS</h3>
            <div className="controls-grid">
              <div className="control-item">
                <span className="control-key">ZQSD</span>
                <span className="control-desc">MOVE</span>
              </div>
              <div className="control-item">
                <span className="control-key">MOUSE</span>
                <span className="control-desc">AIM</span>
              </div>
              <div className="control-item">
                <span className="control-key">CLICK</span>
                <span className="control-desc">SHOOT</span>
              </div>
              <div className="control-item">
                <span className="control-key">P</span>
                <span className="control-desc">PAUSE</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-decoration">
          <div className="footer-line"></div>
          <div className="footer-dot"></div>
          <div className="footer-line"></div>
        </div>
      </div>
    </div>
  );
}