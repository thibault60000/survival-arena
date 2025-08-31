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

  // Suivi du spawn de la vague et de la présence d'ennemis
  const waveSpawnedRef = useRef<boolean>(false);
  const hasEnemiesRef = useRef<boolean>(false);

  useEffect(() => {
    const levelConfig = getLevelConfig(currentLevel);
    
    if (enemies.length > 0) {
      hasEnemiesRef.current = true;
    }
    
    if (currentWave < levelConfig.waves.length && enemies.length === 0 && !isGameOver && !isPaused && levelLoadingState === 'complete') {
      // Si on avait des ennemis et qu'ils sont tous morts, la vague est terminée
      if (hasEnemiesRef.current && waveSpawnedRef.current) {
        if (currentWave < levelConfig.waves.length - 1) {
          setTimeout(() => {
            nextWave();
            waveSpawnedRef.current = false;
            hasEnemiesRef.current = false;
          }, 800);
        } else {
          // Toutes les vagues terminées - niveau suivant
          setTimeout(() => {
            nextLevel();
            waveSpawnedRef.current = false;
            hasEnemiesRef.current = false;
          }, 800);
        }
      }
      // Sinon lance la vague actuelle si pas déjà fait
      else if (!waveSpawnedRef.current) {
        const wave = levelConfig.waves[currentWave];
        
        if (waveTimeoutRef.current) {
          clearTimeout(waveTimeoutRef.current);
        }

        waveTimeoutRef.current = setTimeout(() => {
          playWaveStartSound();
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

  // Remet à zéro les flags au nouveau niveau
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
          }, i * 100);
        }
      }
    });

    // On attend que tous les ennemis soient morts avant de passer à la vague suivante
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

  // Suit les morts d'ennemis et crée des débris
  useEffect(() => {
    enemies.forEach(enemy => {
      const previousHealth = previousEnemyHealthRef.current.get(enemy.id) || enemy.maxHealth;
      
      if (previousHealth > 0 && enemy.health <= 0) {
        addDebris(enemy.position.clone(), enemy.color, 8, false);
        playDebrisSound();
      }
      
      previousEnemyHealthRef.current.set(enemy.id, enemy.health);
    });
    
    // Nettoie les ennemis suivis qui n'existent plus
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