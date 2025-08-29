import { create } from 'zustand';
import { Vector3 } from 'three';

export interface Enemy {
  id: string;
  position: Vector3;
  health: number;
  maxHealth: number;
  type: 'basic' | 'fast' | 'tank';
  speed: number;
  damage: number;
  color: string;
}

export interface Projectile {
  id: string;
  position: Vector3;
  velocity: Vector3;
  damage: number;
}

export interface Debris {
  id: string;
  position: Vector3;
  velocity: Vector3;
  color: string;
  lifetime: number;
  scale: number;
}

export interface LevelConfig {
  gridWidth: number;
  gridHeight: number;
  obstacleCount: number;
  waves: Wave[];
}

export interface Wave {
  enemies: { type: Enemy['type']; count: number }[];
  delay: number;
}

export interface GameState {
  currentLevel: number;
  playerHealth: number;
  playerMaxHealth: number;
  playerPosition: Vector3;
  enemies: Enemy[];
  projectiles: Projectile[];
  debris: Debris[];
  grid: boolean[][];
  obstacles: { x: number; z: number; height: number }[];
  isGameOver: boolean;
  isPaused: boolean;
  currentWave: number;
  score: number;
  
  setPlayerPosition: (position: Vector3) => void;
  damagePlayer: (damage: number) => void;
  addEnemy: (enemy: Enemy) => void;
  removeEnemy: (id: string) => void;
  damageEnemy: (id: string, damage: number) => void;
  updateEnemyPosition: (id: string, position: Vector3) => void;
  addProjectile: (projectile: Projectile) => void;
  removeProjectile: (id: string) => void;
  addDebris: (position: Vector3, color: string, count: number, isHit: boolean) => void;
  updateDebris: (deltaTime: number) => void;
  removeDebris: (id: string) => void;
  updateProjectiles: (deltaTime: number) => void;
  initLevel: (config: LevelConfig) => void;
  nextWave: () => void;
  nextLevel: () => void;
  resetGame: () => void;
  setPaused: (paused: boolean) => void;
  setGrid: (grid: boolean[][]) => void;
  setObstacles: (obstacles: { x: number; z: number; height: number }[]) => void;
}

const useGameStore = create<GameState>((set, get) => ({
  currentLevel: 1,
  playerHealth: 100,
  playerMaxHealth: 100,
  playerPosition: new Vector3(0, 0, 0),
  enemies: [],
  projectiles: [],
  debris: [],
  grid: [],
  obstacles: [],
  isGameOver: false,
  isPaused: false,
  currentWave: 0,
  score: 0,

  setPlayerPosition: (position) => set({ playerPosition: position }),
  
  damagePlayer: (damage) => set((state) => {
    const newHealth = Math.max(0, state.playerHealth - damage);
    return {
      playerHealth: newHealth,
      isGameOver: newHealth <= 0
    };
  }),
  
  addEnemy: (enemy) => set((state) => ({
    enemies: [...state.enemies, enemy]
  })),
  
  removeEnemy: (id) => set((state) => ({
    enemies: state.enemies.filter(e => e.id !== id),
    score: state.score + 10
  })),
  
  damageEnemy: (id, damage) => set((state) => {
    const enemies = state.enemies.map(enemy => {
      if (enemy.id === id) {
        const newHealth = Math.max(0, enemy.health - damage);
        return { ...enemy, health: newHealth };
      }
      return enemy;
    });
    
    const deadEnemies = enemies.filter(e => e.health <= 0);
    const aliveEnemies = enemies.filter(e => e.health > 0);
    
    return {
      enemies: aliveEnemies,
      score: state.score + deadEnemies.length * 10
    };
  }),
  
  updateEnemyPosition: (id, position) => set((state) => ({
    enemies: state.enemies.map(enemy => 
      enemy.id === id ? { ...enemy, position: position.clone() } : enemy
    )
  })),
  
  addProjectile: (projectile) => set((state) => ({
    projectiles: [...state.projectiles, projectile]
  })),
  
  removeProjectile: (id) => set((state) => ({
    projectiles: state.projectiles.filter(p => p.id !== id)
  })),
  
  updateProjectiles: (deltaTime) => set((state) => ({
    projectiles: state.projectiles.map(p => ({
      ...p,
      position: p.position.clone().add(p.velocity.clone().multiplyScalar(deltaTime))
    }))
  })),
  
  addDebris: (position, color, count, isHit) => set((state) => {
    const newDebris: Debris[] = [];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = isHit ? 3 : 5;
      const velocity = new Vector3(
        Math.cos(angle) * speed * (0.5 + Math.random()),
        isHit ? Math.random() * 2 : Math.random() * 8 + 2,
        Math.sin(angle) * speed * (0.5 + Math.random())
      );
      
      newDebris.push({
        id: `debris-${Date.now()}-${i}-${Math.random()}`,
        position: position.clone(),
        velocity,
        color,
        lifetime: isHit ? 0.5 : 3,
        scale: isHit ? 0.05 : 0.1 + Math.random() * 0.1
      });
    }
    return { debris: [...state.debris, ...newDebris] };
  }),
  
  updateDebris: (deltaTime) => set((state) => {
    const gravity = new Vector3(0, -15, 0);
    const updatedDebris = state.debris
      .map(d => ({
        ...d,
        position: d.position.clone().add(d.velocity.clone().multiplyScalar(deltaTime)),
        velocity: d.velocity.clone().add(gravity.clone().multiplyScalar(deltaTime)),
        lifetime: d.lifetime - deltaTime
      }))
      .filter(d => d.lifetime > 0 && d.position.y > -1);
    return { debris: updatedDebris };
  }),
  
  removeDebris: (id) => set((state) => ({
    debris: state.debris.filter(d => d.id !== id)
  })),
  
  initLevel: (config) => set({
    grid: Array(config.gridHeight).fill(null).map(() => Array(config.gridWidth).fill(true)),
    obstacles: [],
    currentWave: 0,
    enemies: []
  }),
  
  nextWave: () => set((state) => ({
    currentWave: state.currentWave + 1
  })),
  
  nextLevel: () => set((state) => ({
    currentLevel: state.currentLevel + 1,
    currentWave: 0,
    enemies: [],
    projectiles: [],
    debris: [],
    playerHealth: state.playerMaxHealth
  })),
  
  resetGame: () => set({
    currentLevel: 1,
    playerHealth: 100,
    playerMaxHealth: 100,
    playerPosition: new Vector3(0, 0, 0),
    enemies: [],
    projectiles: [],
    debris: [],
    grid: [],
    obstacles: [],
    isGameOver: false,
    isPaused: false,
    currentWave: 0,
    score: 0
  }),
  
  setPaused: (paused) => set({ isPaused: paused }),
  
  setGrid: (grid) => set({ grid }),
  
  setObstacles: (obstacles) => set({ obstacles })
}));

export default useGameStore;