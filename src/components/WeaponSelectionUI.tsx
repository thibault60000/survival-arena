import React, { useCallback, useEffect } from 'react';
import ReactDOM from 'react-dom';
import useGameStore, { WeaponType } from '../store/gameStore';
import styles from '../styles/WeaponSelectionUI.module.css';

const weaponConfig = {
  pistol: {
    emoji: '🔫',
    name: 'PISTOLET',
    description: '🎯 Précis • 10 DMG'
  },
  shotgun: {
    emoji: '🔫💥',
    name: 'FUSIL À POMPE',
    description: '💥 Zone • 3×8 DMG'
  }
};

export function WeaponSelectionUI() {
  const { 
    currentWeapon, 
    availableWeapons, 
    showWeaponSelection,
    setCurrentWeapon, 
    setShowWeaponSelection,
    setPaused
  } = useGameStore();

  const handleWeaponSelect = useCallback((weapon: WeaponType) => {
    console.log('🎯 Sélection arme:', weapon);
    setCurrentWeapon(weapon);
    setShowWeaponSelection(false);
    setPaused(false);
  }, [setCurrentWeapon, setShowWeaponSelection, setPaused]);

  const handleDecline = useCallback(() => {
    console.log('❌ Refus changement arme');
    setShowWeaponSelection(false);
    setPaused(false);
  }, [setShowWeaponSelection, setPaused]);

  // Capturer tous les événements pendant l'affichage
  useEffect(() => {
    if (showWeaponSelection) {
      // Test de débogage
      console.log('🔥 WeaponSelectionUI est maintenant visible');
      
      const handleGlobalClick = (e: MouseEvent) => {
        console.log('🖱️ Clic global détecté:', e.target);
      };
      
      // Écouter les clics globalement pour debug
      document.addEventListener('click', handleGlobalClick, true);
      
      // Forcer le focus sur l'UI
      const timer = setTimeout(() => {
        const overlay = document.querySelector(`.${styles.overlay}`) as HTMLElement;
        if (overlay) {
          overlay.focus();
          console.log('✅ Focus forcé sur l\'overlay');
        }
      }, 100);
      
      return () => {
        document.removeEventListener('click', handleGlobalClick, true);
        clearTimeout(timer);
      };
    }
  }, [showWeaponSelection]);

  if (!showWeaponSelection) return null;

  // Trouver le portail root
  const portalRoot = document.getElementById('portal-root') || document.body;

  // Utiliser un portail React pour rendre l'UI complètement en dehors
  return ReactDOM.createPortal(
    <div 
      className={styles.overlay}
      tabIndex={-1}
      onClick={(e) => {
        console.log('🎮 Clic sur overlay');
        e.stopPropagation();
      }}
    >
      <div 
        className={styles.content}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.emojis}>🎉✨🔫✨🎉</div>
          <h1 className={styles.title}>NOUVELLE ARME !</h1>
          <div className={styles.badge}>🚀 FUSIL À POMPE DÉBLOQUÉ</div>
          <p className={styles.subtitle}>Tu as atteint 50 points ! Choisis ton arme :</p>
        </div>

        {/* Weapons */}
        <div className={styles.weaponsContainer}>
          {availableWeapons.map(weapon => {
            const config = weaponConfig[weapon];
            const isSelected = weapon === currentWeapon;
            
            return (
              <button
                key={weapon}
                className={`${styles.weaponButton} ${isSelected ? styles.selected : ''}`}
                onClick={(e) => {
                  console.log(`🔫 Clic sur bouton ${weapon}`);
                  e.preventDefault();
                  e.stopPropagation();
                  handleWeaponSelect(weapon);
                }}
                onMouseDown={(e) => {
                  console.log(`🖱️ MouseDown sur ${weapon}`);
                  e.stopPropagation();
                }}
                onMouseUp={(e) => {
                  console.log(`🖱️ MouseUp sur ${weapon}`);
                  e.stopPropagation();
                }}
                type="button"
              >
                <span className={styles.weaponIcon}>
                  {config.emoji}
                </span>
                <span className={styles.weaponName}>
                  {config.name}
                </span>
                <span className={styles.weaponDesc}>
                  {config.description}
                </span>
                {isSelected && (
                  <span className={styles.checkBadge}>
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className={styles.actions}>
          <button 
            className={styles.declineButton} 
            onClick={(e) => {
              console.log('🚫 Clic sur bouton décliner');
              e.preventDefault();
              e.stopPropagation();
              handleDecline();
            }}
            onMouseDown={(e) => {
              console.log('🖱️ MouseDown sur décliner');
              e.stopPropagation();
            }}
            type="button"
          >
            🚫 CONTINUER SANS CHANGER
          </button>
        </div>
      </div>
    </div>,
    portalRoot
  );
}