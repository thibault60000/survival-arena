import { Vector3 } from 'three';
import { PathFinding } from './pathfinding';

export interface AIConfig {
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackCooldown: number;
}

export class EnemyAI {
  private pathfinding: PathFinding;
  private lastAttackTime: number = 0;
  private currentPath: { x: number; z: number }[] | null = null;
  private pathIndex: number = 0;

  constructor(grid: boolean[][]) {
    this.pathfinding = new PathFinding(grid);
  }

  updateGrid(grid: boolean[][]) {
    this.pathfinding = new PathFinding(grid);
  }

  private worldToGrid(position: Vector3): { x: number; z: number } {
    return {
      x: Math.round(position.x),
      z: Math.round(position.z)
    };
  }

  private gridToWorld(gridPos: { x: number; z: number }): Vector3 {
    return new Vector3(gridPos.x, 0, gridPos.z);
  }

  private isPositionAccessible(position: Vector3): boolean {
    const gridPos = this.worldToGrid(position);
    if (gridPos.x < 0 || gridPos.x >= this.pathfinding.grid[0]?.length || 
        gridPos.z < 0 || gridPos.z >= this.pathfinding.grid.length) {
      return false;
    }
    return this.pathfinding.grid[gridPos.z][gridPos.x];
  }

  private canMoveTo(from: Vector3, to: Vector3, radius: number = 0.4): boolean {
    // Vérifier plusieurs points le long du mouvement pour éviter de passer à travers les obstacles
    const steps = 5;
    const delta = to.clone().sub(from);
    
    for (let i = 1; i <= steps; i++) {
      const checkPoint = from.clone().add(delta.clone().multiplyScalar(i / steps));
      
      // Vérifier les 4 coins autour de la position avec le rayon de collision
      const offsets = [
        { x: radius, z: radius },
        { x: -radius, z: radius },
        { x: radius, z: -radius },
        { x: -radius, z: -radius },
        { x: 0, z: 0 } // Centre
      ];
      
      for (const offset of offsets) {
        const testPos = checkPoint.clone();
        testPos.x += offset.x;
        testPos.z += offset.z;
        
        if (!this.isPositionAccessible(testPos)) {
          return false;
        }
      }
    }
    return true;
  }

  calculateMovement(
    enemyPosition: Vector3,
    playerPosition: Vector3,
    config: AIConfig,
    deltaTime: number
  ): {
    movement: Vector3;
    shouldAttack: boolean;
  } {
    const distance = enemyPosition.distanceTo(playerPosition);
    
    const shouldAttack = distance <= config.attackRange && 
      Date.now() - this.lastAttackTime > config.attackCooldown;

    if (shouldAttack) {
      this.lastAttackTime = Date.now();
    }

    // Si on est déjà proche, ne pas bouger
    if (distance <= config.attackRange) {
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack
      };
    }

    // Si le joueur est trop loin, ne pas le poursuivre
    if (distance > config.detectionRange) {
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack: false
      };
    }

    const enemyGrid = this.worldToGrid(enemyPosition);
    const playerGrid = this.worldToGrid(playerPosition);

    // Trouver les positions accessibles les plus proches si nécessaire
    const validEnemyGrid = this.pathfinding.findNearestAccessible(enemyGrid) || enemyGrid;
    const validPlayerGrid = this.pathfinding.findNearestAccessible(playerGrid) || playerGrid;

    // Recalculer le chemin si nécessaire
    const needNewPath = !this.currentPath || 
                       this.pathIndex >= this.currentPath.length - 1 ||
                       (this.currentPath.length > 0 && 
                        (this.currentPath[this.currentPath.length - 1].x !== validPlayerGrid.x ||
                         this.currentPath[this.currentPath.length - 1].z !== validPlayerGrid.z));

    if (needNewPath) {
      this.currentPath = this.pathfinding.findPath(validEnemyGrid, validPlayerGrid);
      this.pathIndex = 0;
    }

    // Si pas de chemin trouvé, ne pas bouger (obstacle entre nous et le joueur)
    if (!this.currentPath || this.currentPath.length <= 1) {
      // On peut essayer un mouvement direct seulement si c'est accessible
      const direction = playerPosition.clone().sub(enemyPosition).normalize();
      const nextPosition = enemyPosition.clone().add(direction.multiplyScalar(config.speed * deltaTime));
      
      // Vérifier si on peut bouger vers cette position
      if (this.canMoveTo(enemyPosition, nextPosition)) {
        return {
          movement: direction.multiplyScalar(config.speed * deltaTime),
          shouldAttack
        };
      }
      
      // Si on ne peut pas bouger directement, essayer de contourner
      // Essayer de bouger perpendiculairement
      const perpDirections = [
        new Vector3(-direction.z, 0, direction.x), // 90° à gauche
        new Vector3(direction.z, 0, -direction.x)  // 90° à droite
      ];
      
      for (const perpDir of perpDirections) {
        const testPos = enemyPosition.clone().add(perpDir.multiplyScalar(config.speed * deltaTime));
        if (this.canMoveTo(enemyPosition, testPos)) {
          return {
            movement: perpDir.multiplyScalar(config.speed * deltaTime),
            shouldAttack: false
          };
        }
      }
      
      // Aucun mouvement possible
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack: false
      };
    }

    // Suivre le chemin
    const targetIndex = Math.min(this.pathIndex + 1, this.currentPath.length - 1);
    const targetNode = this.currentPath[targetIndex];
    const targetWorld = this.gridToWorld(targetNode);
    targetWorld.y = 0.5; // Garder la hauteur constante
    
    const toTarget = targetWorld.clone().sub(enemyPosition);
    toTarget.y = 0; // Ignorer la composante Y
    const distanceToTarget = toTarget.length();

    // Si on est proche du nœud cible, passer au suivant
    if (distanceToTarget < 0.5) {
      this.pathIndex++;
      if (this.pathIndex >= this.currentPath.length - 1) {
        // On a atteint la fin du chemin, recalculer
        this.currentPath = null;
      }
    }

    // Se déplacer vers le nœud cible
    if (distanceToTarget > 0.01) {
      const movement = toTarget.normalize().multiplyScalar(config.speed * deltaTime);
      const nextPosition = enemyPosition.clone().add(movement);
      
      // Vérifier que le mouvement est valide
      if (this.canMoveTo(enemyPosition, nextPosition)) {
        return {
          movement,
          shouldAttack
        };
      } else {
        // Si on ne peut pas suivre le chemin, le recalculer
        this.currentPath = null;
        return {
          movement: new Vector3(0, 0, 0),
          shouldAttack: false
        };
      }
    }

    return {
      movement: new Vector3(0, 0, 0),
      shouldAttack
    };
  }

  simpleChase(
    enemyPosition: Vector3,
    playerPosition: Vector3,
    config: AIConfig,
    deltaTime: number
  ): {
    movement: Vector3;
    shouldAttack: boolean;
  } {
    const distance = enemyPosition.distanceTo(playerPosition);
    
    const shouldAttack = distance <= config.attackRange && 
      Date.now() - this.lastAttackTime > config.attackCooldown;

    if (shouldAttack) {
      this.lastAttackTime = Date.now();
    }

    if (distance <= config.attackRange) {
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack
      };
    }

    const direction = playerPosition.clone().sub(enemyPosition).normalize();
    const movement = direction.multiplyScalar(config.speed * deltaTime);

    return {
      movement,
      shouldAttack
    };
  }
}