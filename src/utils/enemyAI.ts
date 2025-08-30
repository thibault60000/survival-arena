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
  private pathRequestCooldown: number = 250; // ms - Plus réactif

  // eslint-disable-next-line @typescript-eslint/no-useless-constructor
  constructor() {
    // Initialize with default values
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

    if (distance > config.detectionRange) {
      return {
        movement: new Vector3(0, 0, 0),
        shouldAttack: false
      };
    }

    const direction = playerPosition.clone().sub(enemyPosition).normalize();
    let movement = direction.multiplyScalar(config.speed * deltaTime);

    // Enhanced obstacle avoidance with better path finding
    const testPosition = enemyPosition.clone().add(movement);
    const isBlocked = this.isPositionBlocked(testPosition, obstacles);

    if (isBlocked) {
      // Try more alternative directions with better logic
      const yAxis = new Vector3(0, 1, 0);
      const alternatives = [];
      
      // Create 8 directions around the enemy (every 45 degrees)
      for (let i = 1; i <= 8; i++) {
        const angle = (i * Math.PI) / 4; // 45°, 90°, 135°, 180°, 225°, 270°, 315°, 360°
        alternatives.push(direction.clone().applyAxisAngle(yAxis, angle));
        alternatives.push(direction.clone().applyAxisAngle(yAxis, -angle));
      }

      // Test alternatives in order of preference (closer to direct path first)
      for (const altDirection of alternatives) {
        const altMovement = altDirection.multiplyScalar(config.speed * deltaTime);
        const altTestPosition = enemyPosition.clone().add(altMovement);
        
        if (!this.isPositionBlocked(altTestPosition, obstacles)) {
          movement = altMovement;
          break;
        }
      }
      
      // If still blocked, try smaller movements (wall sliding)
      if (this.isPositionBlocked(enemyPosition.clone().add(movement), obstacles)) {
        const slideMovement = movement.multiplyScalar(0.5);
        const slidePosition = enemyPosition.clone().add(slideMovement);
        
        if (!this.isPositionBlocked(slidePosition, obstacles)) {
          movement = slideMovement;
        } else {
          // Last resort: try perpendicular movement (wall following)
          const perpendicular = new Vector3(-direction.z, 0, direction.x).normalize();
          const perpMovement = perpendicular.multiplyScalar(config.speed * deltaTime * 0.7);
          const perpPosition = enemyPosition.clone().add(perpMovement);
          
          if (!this.isPositionBlocked(perpPosition, obstacles)) {
            movement = perpMovement;
          } else {
            // Try the other perpendicular direction
            const perpMovement2 = perpendicular.multiplyScalar(-config.speed * deltaTime * 0.7);
            const perpPosition2 = enemyPosition.clone().add(perpMovement2);
            
            if (!this.isPositionBlocked(perpPosition2, obstacles)) {
              movement = perpMovement2;
            } else {
              // Complete blockage, minimal movement
              movement = movement.multiplyScalar(0.1);
            }
          }
        }
      }
    }

    return {
      movement,
      shouldAttack
    };
  }
  
  private isPositionBlocked(position: Vector3, obstacles: Array<{x: number, z: number, height: number}>): boolean {
    return obstacles.some(obstacle => {
      const distance = Math.sqrt(
        Math.pow(position.x - obstacle.x, 2) + 
        Math.pow(position.z - obstacle.z, 2)
      );
      return distance < 0.9; // Slightly larger radius for better avoidance
    });
  }
}