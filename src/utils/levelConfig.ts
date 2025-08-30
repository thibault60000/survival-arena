import { LevelConfig } from '../store/gameStore';

export function getLevelConfig(level: number): LevelConfig {
  // Dimensions de base plus petites et variables
  const baseWidth = 16;
  const baseHeight = 8;
  
  // Augmentation progressive mais différenciée pour X et Y
  const widthIncrease = Math.floor((level - 1) * 0.8); // Augmentation plus lente en largeur
  const heightIncrease = Math.floor((level - 1) * 0.6); // Augmentation encore plus lente en hauteur
  
  // Ajout de variabilité pour éviter des dimensions identiques
  const widthVariation = Math.floor(Math.random() * 3) - 1; // -1, 0, ou +1
  const heightVariation = Math.floor(Math.random() * 2); // 0 ou +1
  
  const gridWidth = Math.max(6, baseWidth + widthIncrease + widthVariation);
  const gridHeight = Math.max(4, baseHeight + heightIncrease + heightVariation);
  
  const baseObstacles = 6;
  const obstacleIncrease = 2;
  const obstacleCount = baseObstacles + (level - 1) * obstacleIncrease;

  const waves = generateWaves(level);

  return {
    gridWidth,
    gridHeight,
    obstacleCount: Math.min(obstacleCount, Math.floor(gridWidth * gridHeight * 0.3)),
    waves
  };
}

function generateWaves(level: number): { enemies: { type: 'basic' | 'fast' | 'tank'; count: number }[]; delay: number }[] {
  const waves = [];
  
  // Progression plus douce du nombre de vagues
  let waveCount;
  if (level === 1) {
    waveCount = 2; // Niveau 1 : seulement 2 vagues
  } else if (level <= 3) {
    waveCount = 2 + level - 1; // Niveaux 2-3 : 3-4 vagues
  } else {
    waveCount = Math.min(4 + Math.floor((level - 3) / 2), 8); // Max 8 vagues au lieu de 10
  }

  for (let i = 0; i < waveCount; i++) {
    const enemyTypes: { type: 'basic' | 'fast' | 'tank'; count: number }[] = [];
    
    // Réduction drastique du nombre d'ennemis
    const basicCount = Math.max(1, 1 + Math.floor(level / 2) + i);
    enemyTypes.push({ type: 'basic', count: basicCount });

    // Enemies rapides apparaissent plus tard et en moins grand nombre
    if (level >= 3) {
      const fastCount = Math.floor((level - 2) / 2 + i / 2);
      if (fastCount > 0) {
        enemyTypes.push({ type: 'fast', count: fastCount });
      }
    }

    // Tanks apparaissent encore plus tard et en très petit nombre
    if (level >= 5) {
      const tankCount = Math.floor((level - 4) / 3 + i / 3);
      if (tankCount > 0) {
        enemyTypes.push({ type: 'tank', count: tankCount });
      }
    }

    waves.push({
      enemies: enemyTypes,
      delay: i === 0 ? 500 : 2500 // Délai plus long entre les vagues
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