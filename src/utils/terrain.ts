import { ensureAccessibility } from './pathfinding';

export interface TerrainConfig {
  width: number;
  height: number;
  obstacleCount: number;
  minObstacleHeight: number;
  maxObstacleHeight: number;
}

export interface ObstacleData {
  x: number;
  z: number;
  height: number;
}

export function generateTerrain(config: TerrainConfig): {
  grid: boolean[][];
  obstacles: ObstacleData[];
} {
  const { width, height, obstacleCount } = config;
  
  const grid: boolean[][] = Array(height).fill(null).map(() => Array(width).fill(true));
  
  const obstacles: ObstacleData[] = [];
  const positions = new Set<string>();
  
  let placedObstacles = 0;
  let attempts = 0;
  const maxAttempts = obstacleCount * 10;
  
  while (placedObstacles < obstacleCount && attempts < maxAttempts) {
    const x = Math.floor(Math.random() * width);
    const z = Math.floor(Math.random() * height);
    const key = `${x},${z}`;
    
    const isCenter = Math.abs(x - width / 2) < 2 && Math.abs(z - height / 2) < 2;
    
    if (!positions.has(key) && !isCenter) {
      positions.add(key);
      grid[z][x] = false;
      
      const height = config.minObstacleHeight + 
        Math.random() * (config.maxObstacleHeight - config.minObstacleHeight);
      
      obstacles.push({ x, z, height });
      placedObstacles++;
    }
    
    attempts++;
  }
  
  const accessibleGrid = ensureAccessibility(grid);
  
  const finalObstacles = obstacles.filter(obs => !accessibleGrid[obs.z][obs.x]);
  
  return {
    grid: accessibleGrid,
    obstacles: finalObstacles
  };
}

export function getObstacleColor(height: number, maxHeight: number, baseColor: string): string {
  const intensity = height / maxHeight;
  
  const colors: Record<string, { r: number; g: number; b: number }> = {
    blue: { r: 0, g: 100, b: 255 },
    green: { r: 0, g: 255, b: 100 },
    red: { r: 255, g: 100, b: 100 },
    purple: { r: 200, g: 100, b: 255 },
    orange: { r: 255, g: 150, b: 0 }
  };
  
  const base = colors[baseColor] || colors.blue;
  
  const r = Math.floor(base.r * (0.5 + intensity * 0.5));
  const g = Math.floor(base.g * (0.5 + intensity * 0.5));
  const b = Math.floor(base.b * (0.5 + intensity * 0.5));
  
  return `rgb(${r}, ${g}, ${b})`;
}

export function getLevelColor(level: number): string {
  const colors = ['blue', 'green', 'red', 'purple', 'orange'];
  return colors[(level - 1) % colors.length];
}