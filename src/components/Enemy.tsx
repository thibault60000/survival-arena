import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cylinder, Html } from '@react-three/drei';
import { Mesh } from 'three';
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
  const [ai] = useState(() => new EnemyAI([]));
  const { 
    playerPosition, 
    damagePlayer, 
    removeEnemy,
    updateEnemyPosition,
    grid,
    isPaused,
    isGameOver,
    navMeshService,
    useNavMesh
  } = useGameStore();

  useEffect(() => {
    if (grid.length > 0) {
      ai.updateGrid(grid);
    }
  }, [grid, ai]);

  // Activer NavMesh si disponible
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
    
    // Utiliser calculateMovement qui gère automatiquement NavMesh vs A*
    const { movement, shouldAttack } = ai.calculateMovement(
      enemy.position,
      playerPosition,
      config,
      delta
    );

    if (movement.length() > 0) {
      const newPosition = enemy.position.clone().add(movement);
      newPosition.y = 0.5; // Keep enemy at fixed height
      
      // Clamp position to grid boundaries (0 to gridSize-1)
      const margin = 0.3; // Small margin to prevent getting stuck
      const gridWidth = grid[0]?.length || 20;
      const gridHeight = grid.length || 20;
      newPosition.x = Math.max(-0.5 + margin, Math.min(gridWidth - 0.5 - margin, newPosition.x));
      newPosition.z = Math.max(-0.5 + margin, Math.min(gridHeight - 0.5 - margin, newPosition.z));
      
      rigidBodyRef.current.setTranslation(newPosition, true);
      updateEnemyPosition(enemy.id, newPosition);
    }

    if (shouldAttack) {
      damagePlayer(enemy.damage);
    }
  });

  const healthPercentage = (enemy.health / enemy.maxHealth) * 100;

  // Animation de disparition au game over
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
      {/* Collider pour la physique */}
      <CuboidCollider args={[0.3, 0.5, 0.3]} position={[0, 0.5, 0]} />
      
      <animated.group scale={disappearAnimation.scale}>
        {/* Cylinder visuel */}
        <Cylinder
          ref={meshRef}
          args={[0.3, 0.3, 1, 8]}
          position={[0, 0.5, 0]}
        >
          <animated.meshStandardMaterial color={enemy.color} transparent opacity={disappearAnimation.opacity} />
        </Cylinder>


        {/* Enemy Health Bar - Hidden when game over */}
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