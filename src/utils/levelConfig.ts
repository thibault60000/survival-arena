import { LevelConfig } from '../store/gameStore';

export function getLevelConfig(level: number): LevelConfig {
  const baseGridSize = 15;
  const gridIncrease = 3;
  const baseObstacles = 8;
  const obstacleIncrease = 3;

  const gridSize = baseGridSize + (level - 1) * gridIncrease;
  const obstacleCount = baseObstacles + (level - 1) * obstacleIncrease;

  const waves = generateWaves(level);

  return {
    gridWidth: gridSize,
    gridHeight: gridSize,
    obstacleCount: Math.min(obstacleCount, Math.floor(gridSize * gridSize * 0.25)),
    waves
  };
}

function generateWaves(level: number): { enemies: { type: 'basic' | 'fast' | 'tank'; count: number }[]; delay: number }[] {
  const waves = [];
  const waveCount = Math.min(3 + Math.floor(level / 2), 10);

  for (let i = 0; i < waveCount; i++) {
    const enemyTypes: { type: 'basic' | 'fast' | 'tank'; count: number }[] = [];
    
    const basicCount = 2 + level + i * 2;
    enemyTypes.push({ type: 'basic', count: basicCount });

    if (level >= 2) {
      const fastCount = Math.floor((level - 1) + i);
      if (fastCount > 0) {
        enemyTypes.push({ type: 'fast', count: fastCount });
      }
    }

    if (level >= 4) {
      const tankCount = Math.floor((level - 3) / 2 + i / 2);
      if (tankCount > 0) {
        enemyTypes.push({ type: 'tank', count: tankCount });
      }
    }

    waves.push({
      enemies: enemyTypes,
      delay: i === 0 ? 2000 : 5000
    });
  }

  return waves;
}

export function getEnemyStats(type: 'basic' | 'fast' | 'tank') {
  switch (type) {
    case 'basic':
      return {
        health: 30,
        speed: 2,
        damage: 10,
        color: '#ff4444'
      };
    case 'fast':
      return {
        health: 20,
        speed: 4,
        damage: 5,
        color: '#44ff44'
      };
    case 'tank':
      return {
        health: 80,
        speed: 1,
        damage: 20,
        color: '#4444ff'
      };
    default:
      return {
        health: 30,
        speed: 2,
        damage: 10,
        color: '#ff4444'
      };
  }
}