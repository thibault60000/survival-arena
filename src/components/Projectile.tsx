import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import { Mesh, Vector3 } from 'three';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import useGameStore, { Projectile as ProjectileType } from '../store/gameStore';
import { playDebrisSound } from './AudioManager';

interface ProjectileProps {
  projectile: ProjectileType;
}

export function Projectile({ projectile }: ProjectileProps) {
  const rigidBodyRef = useRef<RapierRigidBody>(null);
  const meshRef = useRef<Mesh>(null);
  const { 
    removeProjectile, 
    enemies, 
    damageEnemy, 
    addDebris,
    obstacles,
    grid 
  } = useGameStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      removeProjectile(projectile.id);
    }, 5000);

    return () => clearTimeout(timer);
  }, [projectile.id, removeProjectile]);

  useFrame((state, delta) => {
    if (!rigidBodyRef.current) return;

    const movement = projectile.velocity.clone().multiplyScalar(delta);
    const newPosition = projectile.position.clone().add(movement);
    
    const gridX = Math.floor(newPosition.x + 0.5);
    const gridZ = Math.floor(newPosition.z + 0.5);
    
    if (
      !grid[gridZ] || 
      !grid[gridZ][gridX] ||
      gridX < 0 || 
      gridX >= grid[0]?.length ||
      gridZ < 0 || 
      gridZ >= grid.length
    ) {
      removeProjectile(projectile.id);
      return;
    }

    const hitObstacle = obstacles.some(obs => {
      const distance = new Vector3(obs.x, 0, obs.z).distanceTo(
        new Vector3(newPosition.x, 0, newPosition.z)
      );
      return distance < 0.5 && newPosition.y < obs.height;
    });

    if (hitObstacle) {
      removeProjectile(projectile.id);
      return;
    }

    // Vérifie les collisions avec les ennemis
    for (const enemy of enemies) {
      // Calcul de distance uniquement sur le plan XZ pour une meilleure collision
      const enemyPos2D = new Vector3(enemy.position.x, 0, enemy.position.z);
      const projectilePos2D = new Vector3(newPosition.x, 0, newPosition.z);
      const distance = enemyPos2D.distanceTo(projectilePos2D);
      
      const heightDiff = Math.abs(newPosition.y - enemy.position.y);
      if (distance < 0.6 && heightDiff < 1) {
        // Effet d'impact plus spectaculaire avec plus de débris
        addDebris(enemy.position.clone(), enemy.color, 8, true);
        // Débris blancs pour l'effet d'impact
        addDebris(enemy.position.clone(), '#ffffff', 5, true);
        // Débris jaunes pour l'explosion
        addDebris(enemy.position.clone(), '#ffff00', 4, true);
        
        playDebrisSound();
        damageEnemy(enemy.id, projectile.damage);
        removeProjectile(projectile.id);
        return;
      }
    }

    rigidBodyRef.current.setTranslation(newPosition, true);
    projectile.position.copy(newPosition);
  });

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="kinematicPosition"
      position={[projectile.position.x, projectile.position.y, projectile.position.z]}
      sensor
    >
      <Sphere ref={meshRef} args={[0.1, 8, 8]}>
        <meshStandardMaterial 
          color="#ffff00" 
          emissive="#ffff00"
          emissiveIntensity={0.5}
        />
      </Sphere>
    </RigidBody>
  );
}