import React, { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics, RapierRigidBody } from '@react-three/rapier';
import { Leva } from 'leva';
import useGameStore from '../store/gameStore';
import { Terrain } from './Terrain';
import { Player } from './Player';
import { WaveManager } from './WaveManager';
import { SmoothCamera } from './SmoothCamera';
import { UI } from './UI';
import { GameOverScreen } from './GameOverScreen';
import { Projectile } from './Projectile';
import { DebrisManager } from './DebrisManager';
import { NavMeshLevaDebug } from './NavMeshLevaDebug';
import { TeleportEffect } from './TeleportEffect';
import { WeaponSelectionUI } from './WeaponSelectionUI';
import { WeaponHUD } from './WeaponHUD';
import { getLevelConfig } from '../utils/levelConfig';

export function Game() {
  const playerRef = useRef<RapierRigidBody>(null);
  const { 
    projectiles, 
    currentLevel, 
    initLevel, 
    setPaused,
    isPaused,
    isGameOver,
    navMeshService,
    initializeNavMesh,
    grid,
    obstacles,
    levelLoadingState,
    debugMode,
    isTeleporting,
    teleportFromPosition,
    playerPosition,
    showWeaponSelection
  } = useGameStore();

  useEffect(() => {
    const levelConfig = getLevelConfig(currentLevel);
    initLevel(levelConfig);
  }, [currentLevel, initLevel]);

  // Initialisation du NavMesh une fois le terrain généré
  useEffect(() => {
    if (grid.length > 0 && obstacles.length >= 0 && levelLoadingState === 'complete' && !navMeshService) {
      initializeNavMesh();
    }
  }, [grid, obstacles, levelLoadingState, navMeshService, initializeNavMesh]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'p' && !isGameOver) {
        setPaused(!isPaused);
      }
    };

    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [isPaused, isGameOver, setPaused]);

  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: '#000' }}>
      {/* Interface de sélection d'arme - RENDUE EN PREMIER pour passer au-dessus de tout */}
      <WeaponSelectionUI />
      
      <Leva hidden={!debugMode} />
      
      <Canvas 
        shadows
        style={{ 
          pointerEvents: showWeaponSelection ? 'none' : 'auto',
          position: 'relative'
        }}
      >
        <SmoothCamera target={playerRef} />
        
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[10, 30, 10]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-50}
          shadow-camera-right={50}
          shadow-camera-top={50}
          shadow-camera-bottom={-50}
        />
        <pointLight position={[0, 10, 0]} intensity={0.3} />
        
        <fog attach="fog" args={['#000033', 50, 100]} />
        
        <Physics gravity={[0, -9.81, 0]} paused={isPaused || isGameOver}>
          <Terrain />
          <Player playerRef={playerRef} />
          <WaveManager />
          <DebrisManager />
          
          {projectiles.map(projectile => (
            <Projectile key={projectile.id} projectile={projectile} />
          ))}
        </Physics>
        
        {/* Visualisation du NavMesh en mode debug */}
        {debugMode && <NavMeshLevaDebug navMeshService={navMeshService} />}
        
        {/* Effet de téléportation entre les niveaux */}
        {isTeleporting && teleportFromPosition && (
          <TeleportEffect 
            position={teleportFromPosition} 
            isActive={isTeleporting}
          />
        )}
        {isTeleporting && (
          <TeleportEffect 
            position={playerPosition} 
            isActive={isTeleporting}
          />
        )}
        
        
        <UI />
      </Canvas>
      
      {/* HUD des armes - en dehors du Canvas */}
      {!isGameOver && <WeaponHUD />}
      
      {/* Écran de game over */}
      {isGameOver && <GameOverScreen />}
    </div>
  );
}