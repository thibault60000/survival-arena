import { Vector3 } from 'three';
import { NavMeshService } from './navmeshServiceSimple';

export interface AIConfig {
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackCooldown: number;
  useNavMesh?: boolean;
}

export class EnemyAI {
  private navMeshService?: NavMeshService;
  private agentId?: number;
  private lastAttackTime: number = 0;
  private navMeshPath: Vector3[] | null = null;
  private navMeshPathIndex: number = 0;
  private lastPathRequest: number = 0;
  private pathRequestCooldown: number = 500; // ms

  constructor() {
    // NavMesh will be enabled later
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
    obstacles: Array<{x: number, z: number, height: number}> = []
  ): {
    movement: Vector3;
    shouldAttack: boolean;
  } {
    // Always use NavMesh if available
    if (this.navMeshService && this.navMeshService.isReady()) {
      return this.calculateNavMeshMovement(enemyPosition, playerPosition, config, deltaTime);
    }

    // Fallback to simple chase with obstacle avoidance if NavMesh not ready
    return this.simpleChase(enemyPosition, playerPosition, config, deltaTime, obstacles);
  }

  simpleChase(
    enemyPosition: Vector3,
    playerPosition: Vector3,
    config: AIConfig,
    deltaTime: number,
    obstacles: Array<{x: number, z: number, height: number}> = []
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
    let movement = direction.multiplyScalar(config.speed * deltaTime);

    // Simple obstacle avoidance - if direct path is blocked, try alternative directions
    const testPosition = enemyPosition.clone().add(movement);
    const isBlocked = obstacles.some(obstacle => {
      const distance = Math.sqrt(
        Math.pow(testPosition.x - obstacle.x, 2) + 
        Math.pow(testPosition.z - obstacle.z, 2)
      );
      return distance < 0.8; // Same collision radius as in Enemy.tsx
    });

    if (isBlocked) {
      // Try alternative directions (wall following behavior)
      const yAxis = new Vector3(0, 1, 0);
      const alternatives = [
        direction.clone().applyAxisAngle(yAxis, Math.PI / 3), // 60° left
        direction.clone().applyAxisAngle(yAxis, -Math.PI / 3), // 60° right
        direction.clone().applyAxisAngle(yAxis, Math.PI / 2), // 90° left
        direction.clone().applyAxisAngle(yAxis, -Math.PI / 2), // 90° right
      ];

      for (const altDirection of alternatives) {
        const altMovement = altDirection.multiplyScalar(config.speed * deltaTime);
        const altTestPosition = enemyPosition.clone().add(altMovement);
        
        const altBlocked = obstacles.some(obstacle => {
          const distance = Math.sqrt(
            Math.pow(altTestPosition.x - obstacle.x, 2) + 
            Math.pow(altTestPosition.z - obstacle.z, 2)
          );
          return distance < 0.8;
        });

        if (!altBlocked) {
          movement = altMovement;
          break;
        }
      }
    }

    return {
      movement,
      shouldAttack
    };
  }
}