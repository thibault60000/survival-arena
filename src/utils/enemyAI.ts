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
      x: Math.floor(position.x + 0.5),
      z: Math.floor(position.z + 0.5)
    };
  }

  private gridToWorld(gridPos: { x: number; z: number }): Vector3 {
    return new Vector3(gridPos.x, 0, gridPos.z);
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

    if (distance > config.detectionRange) {
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack: false
      };
    }

    const enemyGrid = this.worldToGrid(enemyPosition);
    const playerGrid = this.worldToGrid(playerPosition);

    if (!this.currentPath || this.pathIndex >= this.currentPath.length - 1) {
      this.currentPath = this.pathfinding.findPath(enemyGrid, playerGrid);
      this.pathIndex = 0;
    }

    if (!this.currentPath || this.currentPath.length === 0) {
      const direction = playerPosition.clone().sub(enemyPosition).normalize();
      return {
        movement: direction.multiplyScalar(config.speed * deltaTime),
        shouldAttack
      };
    }

    const targetNode = this.currentPath[Math.min(this.pathIndex + 1, this.currentPath.length - 1)];
    const targetWorld = this.gridToWorld(targetNode);
    
    const toTarget = targetWorld.clone().sub(enemyPosition);
    const distanceToTarget = toTarget.length();

    if (distanceToTarget < 0.3) {
      this.pathIndex++;
    }

    const movement = toTarget.normalize().multiplyScalar(config.speed * deltaTime);

    return {
      movement,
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