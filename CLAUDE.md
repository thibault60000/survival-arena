# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Survival Arena is a 3D browser-based survival game built with React, Three.js, and React Three Fiber. Players defend against waves of enemies in procedurally generated arenas with obstacles.

## Development Commands

```bash
# Install dependencies (project uses pnpm)
pnpm install

# Start development server (port 3000)
npm run dev
# or
npm start

# Build for production
npm run build

# Run tests
npm test
```

## Architecture

### Core Technologies
- **React Three Fiber** (@react-three/fiber): 3D rendering framework
- **Rapier** (@react-three/rapier): Physics engine for collision detection and movement
- **Zustand**: Global state management (see `src/store/gameStore.ts`)
- **Recast Navigation**: Pathfinding and navigation mesh for enemy AI
- **React Spring**: Animation library for smooth transitions
- **Leva**: Debug UI controls (visible in debug mode)

### Key Systems

#### Game State Management (`src/store/gameStore.ts`)
Central store managing all game state including:
- Player health, position, and status
- Enemy spawning and tracking
- Projectile physics
- Level progression and wave system
- Navigation mesh for AI pathfinding
- Teleportation effects between levels
- Animation states for level loading

#### Component Architecture

**Main Game Flow:**
- `App.tsx`: Entry point, manages game start/menu state
- `MainMenu.tsx`: Title screen with start/debug mode options
- `Game.tsx`: Core game container, orchestrates all systems

**Core Components:**
- `Player.tsx`: Player movement, shooting, collision detection
- `Enemy.tsx`: Enemy AI, pathfinding, attack patterns
- `Terrain.tsx`: Procedural level generation with tiles and obstacles
- `WaveManager.tsx`: Enemy wave spawning logic
- `Projectile.tsx`: Bullet physics and collision
- `AudioManager.tsx`: Sound effects and music system

**Visual Effects:**
- `TeleportEffect.tsx`: Level transition animation
- `DebrisParticle.tsx` / `DebrisManager.tsx`: Particle effects for hits/destruction
- `SmoothCamera.tsx` / `GameCamera.tsx`: Camera following and smoothing

**Debug Tools:**
- `NavMeshDebug.tsx` / `NavMeshLevaDebug.tsx`: Visualization of navigation mesh

### Enemy AI System (`src/utils/enemyAI.ts`)
Implements pathfinding using navigation mesh:
- Automatic fallback to direct movement if pathfinding fails
- Support for different enemy types (basic, fast, tank)
- Dynamic obstacle avoidance

### Level Generation (`src/utils/terrain.ts`)
Procedural generation with:
- Grid-based tile system
- Random obstacle placement with varying heights
- Safe spawn zone calculation for player

### Audio System
Sound effects triggered by game events:
- Tile/obstacle construction sounds during level loading
- Combat sounds (shooting, hits, damage)
- Teleportation effect for level transitions
- Background music management

## Important Patterns

1. **Physics Integration**: All movement uses Rapier physics bodies. Never modify positions directly without updating physics.

2. **Navigation Mesh**: Enemy pathfinding relies on dynamically generated navmesh. Always regenerate after terrain changes.

3. **Animation States**: Level loading uses multi-phase animation system (tiles → obstacles → UI) managed through gameStore.

4. **Debug Mode**: Accessible from main menu, enables Leva controls and navigation mesh visualization.

5. **Coordinate System**: Game uses Three.js coordinate system (Y-up). Grid positions are converted to world coordinates for rendering.

## Règles de commentaires

**Règles strictes pour les commentaires dans le code :**

1. **Commentaires en français uniquement** : Tous les commentaires doivent être rédigés en français
2. **Pas de commentaires évidents** : Ne pas commenter chaque ligne de code ou décrire ce qui est évident
3. **Commentaires utiles uniquement** : Commenter uniquement :
   - Les logiques complexes ou non-évidentes
   - Les choix de valeurs spécifiques (pourquoi 0.3 pour la marge, pourquoi 200ms pour le cooldown)
   - Les algorithmes ou calculs mathématiques
   - Les workarounds ou solutions temporaires
   - Les optimisations particulières
4. **Format concis** : Les commentaires doivent être concis et aller à l'essentiel
5. **Pas de code commenté** : Supprimer le code commenté inutilisé plutôt que de le laisser

**Exemples corrects :**
```typescript
// Marge pour éviter que le joueur se coince dans les bordures
const margin = 0.3;

// Pathfinding avec fallback vers mouvement direct si échec
const path = navMesh.findPath(start, end) || directMovement;
```

**Exemples incorrects :**
```typescript
// Set position to new position
setPosition(newPos);

// Loop through enemies
for (const enemy of enemies) {
```