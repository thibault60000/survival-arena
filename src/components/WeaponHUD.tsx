import React from 'react';
import { createPortal } from 'react-dom';
import useGameStore, { WeaponType } from '../store/gameStore';

export function WeaponHUD() {
  const { currentWeapon, score, showWeaponSelection } = useGameStore();

  const getWeaponName = (type: WeaponType) => {
    switch (type) {
      case 'pistol': return 'Pistolet';
      case 'shotgun': return 'Fusil à pompe';
      default: return type;
    }
  };

  const getWeaponStats = (type: WeaponType) => {
    switch (type) {
      case 'pistol': return {
        damage: '10',
        shots: '1',
        icon: '🔫'
      };
      case 'shotgun': return {
        damage: '8×3',
        shots: '3',
        icon: '💥'
      };
      default: return {
        damage: '?',
        shots: '?',
        icon: '🔫'
      };
    }
  };

  const stats = getWeaponStats(currentWeapon);
  const nextUnlock = 50;
  const pointsToNext = Math.max(0, nextUnlock - score);
  const isUnlocked = score >= nextUnlock;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: '20px',
        left: '20px', // Déplacé à gauche pour éviter le conflit avec l'UI des vagues
        zIndex: 1000,
        fontFamily: 'Space Grotesk, monospace',
        pointerEvents: 'none',
        userSelect: 'none',
        opacity: showWeaponSelection ? 0.2 : 1,
        filter: showWeaponSelection ? 'blur(2px)' : 'none',
        transition: 'opacity 0.3s ease, filter 0.3s ease'
      }}
    >
      {/* Arme actuelle */}
      <div
        style={{
          background: '#000000',
          border: '3px solid #ffffff',
          boxShadow: '6px 6px 0px #00ff88',
          padding: '15px',
          marginBottom: '10px',
          minWidth: '200px',
          boxSizing: 'border-box' as const
        }}
      >
        <div
          style={{
            color: '#00ff88',
            fontSize: '12px',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '8px'
          }}
        >
          🎯 Arme équipée
        </div>
        
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '8px'
          }}
        >
          <span style={{ fontSize: '20px' }}>{stats.icon}</span>
          <div>
            <div
              style={{
                color: '#ffffff',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              {getWeaponName(currentWeapon)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '15px' }}>
          <div>
            <div
              style={{
                color: '#888888',
                fontSize: '10px',
                textTransform: 'uppercase'
              }}
            >
              Dégâts
            </div>
            <div
              style={{
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
            >
              {stats.damage}
            </div>
          </div>
          
          <div>
            <div
              style={{
                color: '#888888',
                fontSize: '10px',
                textTransform: 'uppercase'
              }}
            >
              Projectiles
            </div>
            <div
              style={{
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
            >
              {stats.shots}
            </div>
          </div>
        </div>
      </div>

      {/* Prochain débloquage */}
      <div
        style={{
          background: isUnlocked ? '#00ff88' : '#333333',
          border: '3px solid #ffffff',
          boxShadow: `6px 6px 0px ${isUnlocked ? '#ffffff' : '#666666'}`,
          padding: '12px',
          minWidth: '200px',
          boxSizing: 'border-box' as const
        }}
      >
        <div
          style={{
            color: isUnlocked ? '#000000' : '#ffffff',
            fontSize: '12px',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            marginBottom: '6px'
          }}
        >
          {isUnlocked ? '✅ Débloqué !' : '🔒 Prochaine arme'}
        </div>
        
        {!isUnlocked ? (
          <>
            <div
              style={{
                color: '#ffffff',
                fontSize: '14px',
                marginBottom: '4px'
              }}
            >
              🔫💥 Fusil à pompe
            </div>
            <div
              style={{
                color: '#ff0066',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              {pointsToNext} points restants
            </div>
          </>
        ) : (
          <div
            style={{
              color: '#000000',
              fontSize: '14px',
              fontWeight: 'bold'
            }}
          >
            Fusil à pompe disponible !
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}