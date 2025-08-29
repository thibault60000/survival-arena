import React, { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import useGameStore from '../store/gameStore';
import { getLevelConfig, getEnemyStats } from '../utils/levelConfig';
import { Enemy } from './Enemy';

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

  useEffect(() => {
    const levelConfig = getLevelConfig(currentLevel);
    
    if (currentWave < levelConfig.waves.length && enemies.length === 0 && !isGameOver && !isPaused && levelLoadingState === 'complete') {
      const wave = levelConfig.waves[currentWave];
      
      if (waveTimeoutRef.current) {
        clearTimeout(waveTimeoutRef.current);
      }

      waveTimeoutRef.current = setTimeout(() => {
        spawnWave(wave);
      }, wave.delay);
    } else if (currentWave >= levelConfig.waves.length && enemies.length === 0 && !isGameOver && levelLoadingState === 'complete') {
      nextLevel();
    }

    return () => {
      if (waveTimeoutRef.current) {
        clearTimeout(waveTimeoutRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentWave, enemies.length, currentLevel, isGameOver, isPaused, levelLoadingState]);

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

    setTimeout(() => {
      nextWave();
    }, wave.enemies.reduce((acc, group) => acc + group.count, 0) * 200 + 1000);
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
        // Create death debris
        addDebris(enemy.position.clone(), enemy.color, 8, false);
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