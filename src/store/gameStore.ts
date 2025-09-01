import { create } from 'zustand';
import { Vector3 } from 'three';
import { NavMeshService } from '../utils/navmeshServiceSimple';
import { playTileBuildSound, playObstacleBuildSound, playPlayerDamageSound, playGameOverSound, playTeleportSound } from '../components/AudioManager';

export type WeaponType = 'pistol' | 'shotgun';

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
  currentWeapon: WeaponType;
  availableWeapons: WeaponType[];
  showWeaponSelection: boolean;
  enemies: Enemy[];
  projectiles: Projectile[];
  debris: Debris[];
  grid: boolean[][];
  obstacles: { x: number; z: number; height: number }[];
  isGameOver: boolean;
  isPaused: boolean;
  currentWave: number;
  score: number;
  
  // Animation states
  levelLoadingState: 'loading' | 'tiles-appearing' | 'obstacles-appearing' | 'ui-appearing' | 'complete';
  visibleTiles: Set<string>;
  visibleObstacles: Set<string>;
  showUI: boolean;
  
  // NavMesh
  navMeshService: NavMeshService | null;
  useNavMesh: boolean;
  
  // Debug mode
  debugMode: boolean;
  
  // Teleport effect
  isTeleporting: boolean;
  teleportFromPosition: Vector3 | null;
  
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
  
  // NavMesh methods
  initializeNavMesh: () => Promise<void>;
  setUseNavMesh: (use: boolean) => void;
  
  // Animation methods
  setLevelLoadingState: (state: GameState['levelLoadingState']) => void;
  addVisibleTile: (tileKey: string) => void;
  addVisibleObstacle: (obstacleKey: string) => void;
  setShowUI: (show: boolean) => void;
  startLevelAnimation: () => void;
  
  // Debug mode
  setDebugMode: (debug: boolean) => void;
  
  // Teleport methods
  startTeleport: () => void;
  completeTeleport: () => void;
  
  // Weapon methods
  setCurrentWeapon: (weapon: WeaponType) => void;
  unlockWeapon: (weapon: WeaponType) => void;
  setShowWeaponSelection: (show: boolean) => void;
}

const useGameStore = create<GameState>((set, get) => ({
  currentLevel: 1,
  playerHealth: 100,
  playerMaxHealth: 100,
  playerPosition: new Vector3(0, 0, 0),
  currentWeapon: 'pistol',
  availableWeapons: ['pistol'],
  showWeaponSelection: false,
  enemies: [],
  projectiles: [],
  debris: [],
  grid: [],
  obstacles: [],
  isGameOver: false,
  isPaused: false,
  currentWave: 0,
  score: 0,
  
  // Animation states
  levelLoadingState: 'loading',
  visibleTiles: new Set<string>(),
  visibleObstacles: new Set<string>(),
  showUI: false,
  
  // NavMesh
  navMeshService: null,
  useNavMesh: true, // Activé par défaut
  
  // Debug mode
  debugMode: false,
  
  // Teleport effect
  isTeleporting: false,
  teleportFromPosition: null,

  setPlayerPosition: (position) => set({ playerPosition: position }),
  
  damagePlayer: (damage) => set((state) => {
    const newHealth = Math.max(0, state.playerHealth - damage);
    const isGameOver = newHealth <= 0;
    
    // Play damage sound
    playPlayerDamageSound();
    
    // Play game over sound if player dies
    if (isGameOver && !state.isGameOver) {
      playGameOverSound();
    }
    
    return {
      playerHealth: newHealth,
      isGameOver
    };
  }),
  
  addEnemy: (enemy) => set((state) => ({
    enemies: [...state.enemies, enemy]
  })),
  
  removeEnemy: (id) => set((state) => {
    const newScore = state.score + 10;
    
    // Débloquer le fusil à pompe et déclencher la sélection d'arme à 50 points
    if (newScore >= 50 && state.score < 50) {
      return {
        enemies: state.enemies.filter(e => e.id !== id),
        score: newScore,
        availableWeapons: state.availableWeapons.includes('shotgun' as WeaponType) 
          ? state.availableWeapons 
          : [...state.availableWeapons, 'shotgun' as WeaponType],
        showWeaponSelection: true,
        isPaused: true
      };
    }
    
    return {
      enemies: state.enemies.filter(e => e.id !== id),
      score: newScore
    };
  }),
  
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
    const newScore = state.score + deadEnemies.length * 10;
    
    // Débloquer le fusil à pompe et déclencher la sélection d'arme à 50 points
    if (newScore >= 50 && state.score < 50) {
      return {
        enemies: aliveEnemies,
        score: newScore,
        availableWeapons: state.availableWeapons.includes('shotgun' as WeaponType) 
          ? state.availableWeapons 
          : [...state.availableWeapons, 'shotgun' as WeaponType],
        showWeaponSelection: true,
        isPaused: true
      };
    }
    
    return {
      enemies: aliveEnemies,
      score: newScore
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
  
  initLevel: (config) => {
    const grid = Array(config.gridHeight).fill(null).map(() => Array(config.gridWidth).fill(true));
    const safePosition = findSafeSpawnPosition(grid, []);
    
    set({
      grid,
      obstacles: [],
      currentWave: 0,
      enemies: [],
      levelLoadingState: 'loading', // Reactivate animation
      visibleTiles: new Set(),
      visibleObstacles: new Set(),
      showUI: false, // Hide UI until animation complete
      playerPosition: safePosition
    });
  },
  
  nextWave: () => set((state) => ({
    currentWave: state.currentWave + 1
  })),
  
  nextLevel: () => {
    const state = get();
    
    // Start teleportation effect
    playTeleportSound();
    set({
      isTeleporting: true,
      teleportFromPosition: state.playerPosition.clone()
    });
    
    // After teleport animation, change level
    setTimeout(() => {
      const currentState = get();
      
      // Nettoyer le navMeshService existant
      if (currentState.navMeshService) {
        currentState.navMeshService.dispose();
      }
      
      set({
        currentLevel: currentState.currentLevel + 1,
        currentWave: 0,
        enemies: [],
        projectiles: [],
        debris: [],
        playerHealth: currentState.playerMaxHealth,
        levelLoadingState: 'loading',
        visibleTiles: new Set(),
        visibleObstacles: new Set(),
        showUI: false,
        navMeshService: null,
        isTeleporting: false,
        teleportFromPosition: null
        // playerPosition will be set when terrain generates with obstacles
      });
    }, 800); // Durée du son de téléportation réduite
  },
  
  resetGame: () => set((state) => {
    // Nettoyer le navMeshService existant
    if (state.navMeshService) {
      state.navMeshService.dispose();
    }
    
    return {
      currentLevel: 1,
      playerHealth: 100,
      playerMaxHealth: 100,
      playerPosition: new Vector3(0, 0, 0),
      currentWeapon: 'pistol',
      availableWeapons: ['pistol'],
      showWeaponSelection: false,
      enemies: [],
      projectiles: [],
      debris: [],
      grid: [],
      obstacles: [],
      isGameOver: false,
      isPaused: false,
      currentWave: 0,
      score: 0,
      levelLoadingState: 'loading',
      visibleTiles: new Set(),
      visibleObstacles: new Set(),
      showUI: false,
      navMeshService: null
    };
  }),
  
  setPaused: (paused) => set({ isPaused: paused }),
  
  setGrid: (grid) => set({ grid }),
  
  setObstacles: (obstacles) => set((state) => {
    // Find safe position for player after obstacles are placed
    const safePosition = findSafeSpawnPosition(state.grid, obstacles);
    return { 
      obstacles,
      playerPosition: safePosition
    };
  }),
  
  // NavMesh methods
  initializeNavMesh: async () => {
    const state = get();
    if (!state.navMeshService && state.grid.length > 0) {
      const navMeshService = new NavMeshService();
      const success = await navMeshService.generateNavMesh(state.grid, state.obstacles);
      
      if (success) {
        set({ navMeshService });
        
        // Force re-enable NavMesh for all existing enemies
        // This helps when NavMesh is initialized after enemies are created
        setTimeout(() => {
        }, 100);
      } else {
      }
    }
  },
  
  setUseNavMesh: (use) => set({ useNavMesh: use }),
  
  // Animation methods
  setLevelLoadingState: (state) => set({ levelLoadingState: state }),
  
  addVisibleTile: (tileKey) => set((state) => {
    const newSet = new Set(state.visibleTiles);
    newSet.add(tileKey);
    return { visibleTiles: newSet };
  }),
  
  addVisibleObstacle: (obstacleKey) => set((state) => {
    const newSet = new Set(state.visibleObstacles);
    newSet.add(obstacleKey);
    return { visibleObstacles: newSet };
  }),
  
  setShowUI: (show) => set({ showUI: show }),
  
  startLevelAnimation: () => {
    const { grid, obstacles } = get();
    
    // Quick fallback pour le débogage - montrer tout de suite
    if (grid.length === 0) {
      setTimeout(() => get().startLevelAnimation(), 100);
      return;
    }
    
    // Initialize all obstacles as "present" but with 0 height
    const allObstacles = new Set(obstacles.map(obs => `${obs.x}-${obs.z}`));
    
    set({ 
      levelLoadingState: 'tiles-appearing',
      visibleTiles: new Set(),
      visibleObstacles: allObstacles, // All obstacles present from start but height 0
      showUI: false
    });
    
    // Animation plus performante avec requestAnimationFrame
    let lastTileTime = 0;
    let lastObstacleTime = 0;
    let tileIndex = 0;
    let obstacleIndex = 0;
    
    const totalTiles = grid.length * (grid[0]?.length || 0);
    const TILE_DELAY = 2; // 2ms entre chaque tuile = animation ultra rapide
    const OBSTACLE_DELAY = 60; // 60ms entre chaque obstacle
    
    const animate = (currentTime: number) => {
      const state = get();
      
      // Phase 1: Apparition des tuiles ligne par ligne (haut-gauche vers bas-droite)
      if (state.levelLoadingState === 'tiles-appearing') {
        if (currentTime - lastTileTime > TILE_DELAY && tileIndex < totalTiles) {
          const newTiles = new Set(state.visibleTiles);
          const gridWidth = grid[0]?.length || 1;
          
          // Add multiple tiles per frame for ultra-fast animation
          const tilesToAdd = Math.min(4, totalTiles - tileIndex); // 4 tuiles par frame
          for (let i = 0; i < tilesToAdd; i++) {
            const row = Math.floor(tileIndex / gridWidth);
            const col = tileIndex % gridWidth;
            const tileKey = `${col}-${row}`;
            newTiles.add(tileKey);
            tileIndex++;
          }
          
          set({ visibleTiles: newTiles });
          
          // Play sound for tile construction (only once per batch)
          if (tilesToAdd > 0) {
            playTileBuildSound();
          }
          lastTileTime = currentTime;
        }
        
        if (tileIndex >= totalTiles) {
          set({ levelLoadingState: 'obstacles-appearing' });
        }
      }
      
      // Phase 2: Croissance des obstacles un par un
      else if (state.levelLoadingState === 'obstacles-appearing') {
        if (currentTime - lastObstacleTime > OBSTACLE_DELAY && obstacleIndex < obstacles.length) {
          // Create a new set with only obstacles that should grow so far
          const growingObstacles = new Set<string>();
          for (let i = 0; i <= obstacleIndex; i++) {
            const obstacle = obstacles[i];
            growingObstacles.add(`${obstacle.x}-${obstacle.z}`);
          }
          
          set({ visibleObstacles: growingObstacles });
          
          // Play sound for obstacle construction
          playObstacleBuildSound();
          
          obstacleIndex++;
          lastObstacleTime = currentTime;
        }
        
        if (obstacleIndex >= obstacles.length) {
          set({ 
            levelLoadingState: 'complete',
            showUI: true
          });
          return; // Animation terminée
        }
      }
      
      if (state.levelLoadingState !== 'complete') {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  },
  
  setDebugMode: (debug) => set({ debugMode: debug }),
  
  // Teleport methods
  startTeleport: () => set((state) => ({
    isTeleporting: true,
    teleportFromPosition: state.playerPosition.clone()
  })),
  
  completeTeleport: () => set({ 
    isTeleporting: false, 
    teleportFromPosition: null 
  }),
  
  // Weapon methods
  setCurrentWeapon: (weapon) => set({ currentWeapon: weapon }),
  
  unlockWeapon: (weapon) => set((state) => ({
    availableWeapons: state.availableWeapons.includes(weapon) 
      ? state.availableWeapons 
      : [...state.availableWeapons, weapon]
  })),
  
  setShowWeaponSelection: (show) => set({ showWeaponSelection: show })
}));

// Helper function to find a safe spawn position (no obstacles)
function findSafeSpawnPosition(grid: boolean[][], obstacles: { x: number; z: number; height: number }[]): Vector3 {
  if (grid.length === 0 || grid[0].length === 0) {
    return new Vector3(0, 0, 0);
  }
  
  const gridWidth = grid[0].length;
  const gridHeight = grid.length;
  
  // Create obstacle position map for quick lookup (obstacles are in world coordinates)
  const obstacleMap = new Set();
  obstacles.forEach(obs => {
    obstacleMap.add(`${obs.x},${obs.z}`);
  });
  
  // Try center positions first (most likely to be free)
  const centerX = Math.floor(gridWidth / 2);
  const centerZ = Math.floor(gridHeight / 2);
  
  const candidates = [
    { x: centerX, z: centerZ },
    { x: centerX - 1, z: centerZ },
    { x: centerX + 1, z: centerZ },
    { x: centerX, z: centerZ - 1 },
    { x: centerX, z: centerZ + 1 },
  ];
  
  // Check center area first
  for (const pos of candidates) {
    if (pos.x >= 0 && pos.x < gridWidth && 
        pos.z >= 0 && pos.z < gridHeight && 
        grid[pos.z][pos.x]) {
      if (!obstacleMap.has(`${pos.x},${pos.z}`)) {
        return new Vector3(pos.x, 0, pos.z);
      }
    }
  }
  
  // If center area is blocked, find any safe position
  for (let gridZ = 0; gridZ < gridHeight; gridZ++) {
    for (let gridX = 0; gridX < gridWidth; gridX++) {
      if (grid[gridZ][gridX] && !obstacleMap.has(`${gridX},${gridZ}`)) {
        return new Vector3(gridX, 0, gridZ);
      }
    }
  }
  
  // Fallback to calculated center
  return new Vector3(centerX, 0, centerZ);
}

export default useGameStore;