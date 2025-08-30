import React, { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import useGameStore from '../store/gameStore';
import { getLevelConfig, getEnemyStats } from '../utils/levelConfig';
import { Enemy } from './Enemy';
import { playDebrisSound, playWaveStartSound } from './AudioManager';

export function WaveManager() {
  const { 
    currentLevel,
    currentWave, 
    enemies, 
    grid,
    addEnemy,
    addDebris,
    nextWave,
    nextLevel,
    isGameOver,
    isPaused,
    levelLoadingState
  } = useGameStore();

  const waveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousEnemyHealthRef = useRef<Map<string, number>>(new Map());

  // State to track if current wave has been spawned and if enemies have been spawned
  const waveSpawnedRef = useRef<boolean>(false);
  const hasEnemiesRef = useRef<boolean>(false);

  useEffect(() => {
    const levelConfig = getLevelConfig(currentLevel);
    
    // Track if we currently have enemies
    if (enemies.length > 0) {
      hasEnemiesRef.current = true;
    }
    
    // Check if we need to spawn a new wave
    if (currentWave < levelConfig.waves.length && enemies.length === 0 && !isGameOver && !isPaused && levelLoadingState === 'complete') {
      // If we had enemies and now they're gone, it means wave was cleared
      if (hasEnemiesRef.current && waveSpawnedRef.current) {
        // Wave was cleared, advance to next wave
        if (currentWave < levelConfig.waves.length - 1) {
          setTimeout(() => {
            nextWave();
            waveSpawnedRef.current = false;
            hasEnemiesRef.current = false;
          }, 1500);
        } else {
          // All waves completed - advance to next level
          setTimeout(() => {
            nextLevel();
            waveSpawnedRef.current = false;
            hasEnemiesRef.current = false;
          }, 1500);
        }
      }
      // Otherwise spawn the current wave if not already spawned
      else if (!waveSpawnedRef.current) {
        const wave = levelConfig.waves[currentWave];
        
        if (waveTimeoutRef.current) {
          clearTimeout(waveTimeoutRef.current);
        }

        waveTimeoutRef.current = setTimeout(() => {
          playWaveStartSound(); // Play dramatic sound when wave begins
          spawnWave(wave);
          waveSpawnedRef.current = true;
        }, wave.delay);
      }
    }

    return () => {
      if (waveTimeoutRef.current) {
        clearTimeout(waveTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWave, enemies.length, currentLevel, isGameOver, isPaused, levelLoadingState]);

  // Reset wave spawned flag when starting a new level
  useEffect(() => {
    waveSpawnedRef.current = false;
    hasEnemiesRef.current = false;
  }, [currentLevel]);

  const spawnWave = (wave: { enemies: { type: 'basic' | 'fast' | 'tank'; count: number }[]; delay: number }) => {
    wave.enemies.forEach(enemyGroup => {
      for (let i = 0; i < enemyGroup.count; i++) {
        const stats = getEnemyStats(enemyGroup.type);
        const spawnPosition = findSpawnPosition();
        
        if (spawnPosition) {
          const enemy = {
            id: `enemy-${Date.now()}-${Math.random()}`,
            position: new Vector3(spawnPosition.x, 0.5, spawnPosition.z),
            health: stats.health,
            maxHealth: stats.health,
            type: enemyGroup.type,
            speed: stats.speed,
            damage: stats.damage,
            color: stats.color
          };
          
          setTimeout(() => {
            addEnemy(enemy);
          }, i * 200);
        }
      }
    });

    // Ne plus appeler nextWave() ici - on attend que tous les ennemis soient morts
  };

  const findSpawnPosition = (): { x: number; z: number } | null => {
    const edges: { x: number; z: number }[] = [];
    
    for (let x = 0; x < grid[0]?.length; x++) {
      if (grid[0][x]) edges.push({ x, z: 0 });
      if (grid[grid.length - 1][x]) edges.push({ x, z: grid.length - 1 });
    }
    
    for (let z = 1; z < grid.length - 1; z++) {
      if (grid[z][0]) edges.push({ x: 0, z });
      if (grid[z][grid[0].length - 1]) edges.push({ x: grid[0].length - 1, z });
    }

    if (edges.length === 0) return null;
    
    return edges[Math.floor(Math.random() * edges.length)];
  };

  // Track enemy deaths and create debris
  useEffect(() => {
    enemies.forEach(enemy => {
      const previousHealth = previousEnemyHealthRef.current.get(enemy.id) || enemy.maxHealth;
      
      // Enemy just died
      if (previousHealth > 0 && enemy.health <= 0) {
        // Create death debris and play sound
        addDebris(enemy.position.clone(), enemy.color, 8, false);
        playDebrisSound();
      }
      
      previousEnemyHealthRef.current.set(enemy.id, enemy.health);
    });
    
    // Clean up tracked enemies that no longer exist
    const currentEnemyIds = new Set(enemies.map(e => e.id));
    Array.from(previousEnemyHealthRef.current.keys()).forEach(id => {
      if (!currentEnemyIds.has(id)) {
        previousEnemyHealthRef.current.delete(id);
      }
    });
  }, [enemies, addDebris]);

  return (
    <>
      {enemies.map(enemy => (
        <Enemy key={enemy.id} enemy={enemy} />
      ))}
    </>
  );
}