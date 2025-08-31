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
  
  return {
    grid: grid,
    obstacles: obstacles
  };
}

// Palette néobrutaliste ultra-vive inspirée de l'UI
const neoBrutalistColors = [
  { r: 255, g: 0, b: 102 },   // #ff0066 Rose néon
  { r: 0, g: 255, b: 136 },   // #00ff88 Vert néon
  { r: 255, g: 255, b: 0 },   // #ffff00 Jaune néon
  { r: 0, g: 255, b: 255 },   // #00ffff Cyan néon
  { r: 255, g: 64, b: 255 },  // #ff40ff Magenta vif
  { r: 64, g: 255, b: 0 },    // #40ff00 Vert lime
  { r: 255, g: 128, b: 0 },   // #ff8000 Orange vif
  { r: 128, g: 0, b: 255 },   // #8000ff Violet électrique
  { r: 255, g: 0, b: 128 },   // #ff0080 Rose bonbon
  { r: 0, g: 128, b: 255 },   // #0080ff Bleu électrique
];

function getNeoBrutalistColorByName(colorName: string) {
  const colorMap: Record<string, { r: number; g: number; b: number }> = {
    'blue': neoBrutalistColors[9],    // Bleu électrique
    'green': neoBrutalistColors[1],   // Vert néon
    'red': neoBrutalistColors[0],     // Rose néon
    'purple': neoBrutalistColors[7],  // Violet électrique
    'orange': neoBrutalistColors[6],  // Orange vif
  };
  
  return colorMap[colorName] || neoBrutalistColors[0]; // Rose néon par défaut
}

export function getObstacleColor(height: number, maxHeight: number, baseColor: string): string {
  const intensity = Math.min(height / maxHeight, 1);
  
  const selectedColor = getNeoBrutalistColorByName(baseColor);
  
  // Dégradé dramatique avec variations extrêmes de saturation et luminosité
  if (intensity < 0.2) {
    // Obstacles très bas : couleur ultra-saturée et sombre
    const r = Math.floor(selectedColor.r * 0.4);
    const g = Math.floor(selectedColor.g * 0.4); 
    const b = Math.floor(selectedColor.b * 0.4);
    return `rgb(${r}, ${g}, ${b})`;
  } else if (intensity < 0.4) {
    // Obstacles bas : couleur pure et vive (référence)
    return `rgb(${selectedColor.r}, ${selectedColor.g}, ${selectedColor.b})`;
  } else if (intensity < 0.6) {
    // Obstacles moyens : saturation boost avec éclat
    const saturationBoost = 1.3;
    const r = Math.min(255, Math.floor(selectedColor.r * saturationBoost));
    const g = Math.min(255, Math.floor(selectedColor.g * saturationBoost));
    const b = Math.min(255, Math.floor(selectedColor.b * saturationBoost));
    return `rgb(${r}, ${g}, ${b})`;
  } else if (intensity < 0.8) {
    // Obstacles hauts : mélange modéré avec blanc pour pastels
    const whiteMix = (intensity - 0.6) * 1.25; // 0 à 0.25
    const r = Math.min(255, Math.floor(selectedColor.r + (255 - selectedColor.r) * whiteMix));
    const g = Math.min(255, Math.floor(selectedColor.g + (255 - selectedColor.g) * whiteMix));
    const b = Math.min(255, Math.floor(selectedColor.b + (255 - selectedColor.b) * whiteMix));
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    // Obstacles très hauts : couleur claire mais pas blanc pur
    const whiteMix = 0.35; // Maximum 35% de mélange avec le blanc
    const r = Math.min(255, Math.floor(selectedColor.r + (255 - selectedColor.r) * whiteMix));
    const g = Math.min(255, Math.floor(selectedColor.g + (255 - selectedColor.g) * whiteMix));
    const b = Math.min(255, Math.floor(selectedColor.b + (255 - selectedColor.b) * whiteMix));
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export function getLevelColor(level: number): string {
  const colors = ['blue', 'green', 'red', 'purple', 'orange'];
  return colors[(level - 1) % colors.length];
}