import { Vector3 } from 'three';
import { PathFinding } from './pathfinding';
import { NavMeshService } from './navmeshServiceSimple';

export interface AIConfig {
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackCooldown: number;
  useNavMesh?: boolean;
}

export class EnemyAI {
  private pathfinding: PathFinding;
  private navMeshService?: NavMeshService;
  private agentId?: number;
  private lastAttackTime: number = 0;
  private currentPath: { x: number; z: number }[] | null = null;
  private navMeshPath: Vector3[] | null = null;
  private pathIndex: number = 0;
  private navMeshPathIndex: number = 0;
  private lastPathRequest: number = 0;
  private pathRequestCooldown: number = 500; // ms

  constructor(grid: boolean[][]) {
    this.pathfinding = new PathFinding(grid);
  }

  updateGrid(grid: boolean[][]) {
    this.pathfinding = new PathFinding(grid);
  }

  enableNavMesh(navMeshService: NavMeshService, enemyPosition: Vector3): void {
    if (!navMeshService.isReady()) {
      console.warn('NavMesh service not ready');
      return;
    }

    this.navMeshService = navMeshService;
    
    // Créer un agent pour cet ennemi
    this.agentId = navMeshService.addAgent(enemyPosition, {
      radius: 0.25,
      height: 1.0,
      maxSpeed: 3.0
    });

    if (this.agentId === -1) {
      console.warn('Failed to create NavMesh agent for enemy');
      this.navMeshService = undefined;
    }
  }

  disableNavMesh(): void {
    if (this.navMeshService && this.agentId !== undefined) {
      this.navMeshService.removeAgent(this.agentId);
    }
    this.navMeshService = undefined;
    this.agentId = undefined;
    this.navMeshPath = null;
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

  calculateNavMeshMovement(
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

    if (distance > config.detectionRange || !this.navMeshService || this.agentId === undefined) {
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack: false
      };
    }

    // Demander un nouveau path si nécessaire
    const now = Date.now();
    if (now - this.lastPathRequest > this.pathRequestCooldown) {
      this.navMeshPath = this.navMeshService.findPath(enemyPosition, playerPosition);
      this.navMeshPathIndex = 0;
      this.lastPathRequest = now;

      // Également définir la cible pour l'agent
      this.navMeshService.setAgentTarget(this.agentId, playerPosition);
    }

    // Utiliser le path pour le mouvement
    if (this.navMeshPath && this.navMeshPath.length > 1) {
      const targetIndex = Math.min(this.navMeshPathIndex + 1, this.navMeshPath.length - 1);
      const targetPosition = this.navMeshPath[targetIndex];
      
      const toTarget = targetPosition.clone().sub(enemyPosition);
      const distanceToTarget = toTarget.length();

      // Si proche du waypoint actuel, passer au suivant
      if (distanceToTarget < 0.3 && this.navMeshPathIndex < this.navMeshPath.length - 2) {
        this.navMeshPathIndex++;
      }

      const movement = toTarget.normalize().multiplyScalar(config.speed * deltaTime);
      
      return {
        movement,
        shouldAttack
      };
    }

    // Fallback vers mouvement direct si pas de path
    const direction = playerPosition.clone().sub(enemyPosition).normalize();
    return {
      movement: direction.multiplyScalar(config.speed * deltaTime),
      shouldAttack
    };
  }

  calculateMovement(
    enemyPosition: Vector3,
    playerPosition: Vector3,
    config: AIConfig,
    deltaTime: number,
    gridBounds?: { width: number; height: number }
  ): {
    movement: Vector3;
    shouldAttack: boolean;
  } {
    // Utiliser NavMesh si disponible et activé
    if (config.useNavMesh && this.navMeshService && this.navMeshService.isReady()) {
      return this.calculateNavMeshMovement(enemyPosition, playerPosition, config, deltaTime);
    }

    // Sinon utiliser l'ancien système A*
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