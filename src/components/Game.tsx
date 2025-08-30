import React, { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics, RapierRigidBody } from '@react-three/rapier';
import { Vector3 } from 'three';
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
    setPlayerPosition,
    navMeshService,
    initializeNavMesh,
    grid,
    obstacles,
    levelLoadingState,
    debugMode,
    isTeleporting,
    teleportFromPosition,
    playerPosition
  } = useGameStore();

  useEffect(() => {
    const levelConfig = getLevelConfig(currentLevel);
    initLevel(levelConfig);
  }, [currentLevel, initLevel]);

  // Initialiser le NavMesh quand le terrain est prêt
  useEffect(() => {
    if (grid.length > 0 && obstacles.length >= 0 && levelLoadingState === 'complete' && !navMeshService) {
      console.log('🎯 Initializing NavMesh...');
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
      {/* Leva Panel - Outside of Canvas to avoid SVG conflicts */}
      <Leva hidden={!debugMode} />
      
      <Canvas shadows>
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
        
        {/* NavMesh Debug Visualization - Only in debug mode */}
        {debugMode && <NavMeshLevaDebug navMeshService={navMeshService} />}
        
        {/* Teleport Effect */}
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
      
      {/* Game Over Screen - Outside of Canvas for better control */}
      {isGameOver && <GameOverScreen />}
    </div>
  );
}