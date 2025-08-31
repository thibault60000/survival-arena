import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cylinder, Html } from '@react-three/drei';
import { Mesh, Vector3 } from 'three';
import { useSpring, animated } from '@react-spring/three';
import { RigidBody, RapierRigidBody, CuboidCollider } from '@react-three/rapier';
import useGameStore, { Enemy as EnemyType } from '../store/gameStore';
import { EnemyAI, AIConfig } from '../utils/enemyAI';

interface EnemyProps {
  enemy: EnemyType;
}

const AI_CONFIGS: Record<EnemyType['type'], AIConfig> = {
  basic: {
    speed: 2,
    detectionRange: 15,
    attackRange: 1,
    attackCooldown: 1000,
    useNavMesh: true
  },
  fast: {
    speed: 4,
    detectionRange: 20,
    attackRange: 0.8,
    attackCooldown: 800,
    useNavMesh: true
  },
  tank: {
    speed: 1,
    detectionRange: 10,
    attackRange: 1.2,
    attackCooldown: 1500,
    useNavMesh: true
  }
};

export function Enemy({ enemy }: EnemyProps) {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const meshRef = useRef<Mesh>(null);
  const [ai] = useState(() => new EnemyAI());
  const { 
    playerPosition, 
    damagePlayer, 
    removeEnemy,
    updateEnemyPosition,
    grid,
    obstacles,
    isPaused,
    isGameOver,
    addDebris,
    navMeshService,
    useNavMesh
  } = useGameStore();

  // Activation du NavMesh si disponible pour le pathfinding
  useEffect(() => {
    if (useNavMesh && navMeshService && navMeshService.isReady()) {
      ai.enableNavMesh(navMeshService, enemy.position);
      console.log(`🤖 NavMesh enabled for enemy ${enemy.id}`);
    } else {
      ai.disableNavMesh();
    }

    return () => {
      ai.disableNavMesh();
    };
  }, [useNavMesh, navMeshService, ai, enemy.id, enemy.position]);

  useEffect(() => {
    if (enemy.health <= 0) {
      removeEnemy(enemy.id);
    }
  }, [enemy.health, enemy.id, removeEnemy]);

  useFrame((state, delta) => {
    if (isPaused || isGameOver || !rigidBodyRef.current) return;

    const config = AI_CONFIGS[enemy.type];
    
    // Calcul du mouvement avec gestion automatique NavMesh/A*
    const { movement, shouldAttack } = ai.calculateMovement(
      enemy.position,
      playerPosition,
      config,
      delta,
      obstacles
    );

    if (movement.length() > 0) {
      const newPosition = enemy.position.clone().add(movement);
      newPosition.y = 0.5; // Hauteur fixe de l'ennemi
      
      // Vérification des collisions avec les obstacles
      const isObstacleBlocked = obstacles.some(obstacle => {
        const distance = Math.sqrt(
          Math.pow(newPosition.x - obstacle.x, 2) + 
          Math.pow(newPosition.z - obstacle.z, 2)
        );
        return distance < 0.8; // Rayon de collision avec marge
      });
      
      // Vérification des limites de la grille
      const margin = 0.3;
      const gridWidth = grid[0]?.length || 20;
      const gridHeight = grid.length || 20;
      const isOutOfBounds = 
        newPosition.x < -0.5 + margin || newPosition.x > gridWidth - 0.5 - margin ||
        newPosition.z < -0.5 + margin || newPosition.z > gridHeight - 0.5 - margin;
      
      // Mouvement uniquement si pas de collision et dans les limites
      if (!isObstacleBlocked && !isOutOfBounds) {
        rigidBodyRef.current.setTranslation(newPosition, true);
        updateEnemyPosition(enemy.id, newPosition);
      } else {
        // Évitement d'obstacles simple avec mouvements alternatifs
        const yAxis = new Vector3(0, 1, 0);
        const alternativeMoves = [
          movement.clone().applyAxisAngle(yAxis, Math.PI / 4),
          movement.clone().applyAxisAngle(yAxis, -Math.PI / 4),
          movement.clone().applyAxisAngle(yAxis, Math.PI / 2),
          movement.clone().applyAxisAngle(yAxis, -Math.PI / 2)
        ];
        
        for (const altMovement of alternativeMoves) {
          const altPosition = enemy.position.clone().add(altMovement);
          altPosition.y = 0.5;
          
          const altObstacleBlocked = obstacles.some(obstacle => {
            const distance = Math.sqrt(
              Math.pow(altPosition.x - obstacle.x, 2) + 
              Math.pow(altPosition.z - obstacle.z, 2)
            );
            return distance < 0.8;
          });
          
          const altOutOfBounds = 
            altPosition.x < -0.5 + margin || altPosition.x > gridWidth - 0.5 - margin ||
            altPosition.z < -0.5 + margin || altPosition.z > gridHeight - 0.5 - margin;
          
          if (!altObstacleBlocked && !altOutOfBounds) {
            rigidBodyRef.current.setTranslation(altPosition, true);
            updateEnemyPosition(enemy.id, altPosition);
            break;
          }
        }
      }
    }

    if (shouldAttack) {
      damagePlayer(enemy.damage);
      // Génération de débris jaunes lors des dégâts au joueur
      addDebris(playerPosition.clone(), '#ffff00', 15, true);
    }
  });

  const healthPercentage = (enemy.health / enemy.maxHealth) * 100;

  // Animation de disparition des ennemis lors du game over
  const disappearAnimation = useSpring({
    scale: isGameOver ? 0 : 1,
    opacity: isGameOver ? 0 : 1,
    config: { tension: 200, friction: 20 }
  });

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="kinematicPosition"
      position={[enemy.position.x, enemy.position.y, enemy.position.z]}
      lockRotations
    >
      <CuboidCollider args={[0.3, 0.5, 0.3]} position={[0, 0.5, 0]} />
      
      <animated.group scale={disappearAnimation.scale}>
        <Cylinder
          ref={meshRef}
          args={[0.3, 0.3, 1, 8]}
          position={[0, 0.5, 0]}
        >
          <animated.meshStandardMaterial color={enemy.color} transparent opacity={disappearAnimation.opacity} />
        </Cylinder>


        {/* Barre de vie de l'ennemi */}
        {!isGameOver && (
          <Html
            position={[0, 1.5, 0]}
            center
            distanceFactor={10}
            style={{
              pointerEvents: 'none',
              userSelect: 'none'
            }}
          >
          <div
            style={{
              width: '50px',
              height: '6px',
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              borderRadius: '3px',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                width: `${healthPercentage}%`,
                height: '100%',
                backgroundColor: '#ff0000',
                transition: 'width 0.3s'
              }}
            />
          </div>
        </Html>
        )}
      </animated.group>
    </RigidBody>
  );
}