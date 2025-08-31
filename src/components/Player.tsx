import React, { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Capsule, Box, Line, Html } from '@react-three/drei';
import { Vector3, Mesh, Raycaster, Vector2 } from 'three';
import { useSpring, animated } from '@react-spring/three';
import useGameStore from '../store/gameStore';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import { playShootSound } from './AudioManager';

const PLAYER_SPEED = 5;
const PLAYER_RADIUS = 0.3;
const PLAYER_HEIGHT = 1.35;

export function Player({ playerRef }: { playerRef?: React.RefObject<RapierRigidBody | null> }) {
  const localRigidBodyRef = useRef<RapierRigidBody>(null);
  const rigidBodyRef = playerRef || localRigidBodyRef;
  const meshRef = useRef<Mesh>(null);
  const lastUpdateRef = useRef(0);
  const { camera } = useThree();
  const { 
    playerPosition, 
    setPlayerPosition,
    playerHealth,
    playerMaxHealth,
    grid, 
    addProjectile,
    isGameOver,
    isPaused,
    levelLoadingState
  } = useGameStore();
  
  const [keys, setKeys] = useState({
    z: false,
    q: false,
    s: false,
    d: false
  });

  const [mousePosition, setMousePosition] = useState(new Vector2());
  const [aimDirection, setAimDirection] = useState(new Vector3(1, 0, 0));
  const [playerRotation, setPlayerRotation] = useState(0);
  const [muzzleFlash, setMuzzleFlash] = useState(false);
  
  // Calcul de la position du canon pour les projectiles et le laser
  const getMuzzleWorldPosition = (currentPos: Vector3, rotation: number) => {
    const muzzleOffset = new Vector3(0.4, PLAYER_HEIGHT / 2 + 0.05, 0.6);
    muzzleOffset.applyAxisAngle(new Vector3(0, 1, 0), rotation);
    return currentPos.clone().add(muzzleOffset);
  };
  
  const spawnAnimation = useSpring({
    scale: isGameOver ? 0 : 1, // Disparaît au game over
    opacity: isGameOver ? 0 : 1, // Devient invisible au game over
    positionY: 0,
    rotation: 0,
    config: { tension: 120, friction: 14 }
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key in keys) {
        setKeys(prev => ({ ...prev, [key]: true }));
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key in keys) {
        setKeys(prev => ({ ...prev, [key]: false }));
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -(e.clientY / window.innerHeight) * 2 + 1;
      setMousePosition(new Vector2(x, y));
    };

    const handleClick = () => {
      if (isGameOver || isPaused || !rigidBodyRef.current) return;
      
      const projectileId = `projectile-${Date.now()}-${Math.random()}`;
      const velocity = aimDirection.clone().multiplyScalar(20);
      
      // Position cohérente du projectile depuis le corps physique
      const currentTranslation = rigidBodyRef.current.translation();
      const currentPos = new Vector3(currentTranslation.x, currentTranslation.y, currentTranslation.z);
      const projectileStartPos = getMuzzleWorldPosition(currentPos, playerRotation);
      
      addProjectile({
        id: projectileId,
        position: projectileStartPos,
        velocity,
        damage: 10
      });
      
      // Déclenchement du flash et du son
      setMuzzleFlash(true);
      setTimeout(() => setMuzzleFlash(false), 100);
      
      playShootSound();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, aimDirection, playerPosition, addProjectile, isGameOver, isPaused, levelLoadingState, playerRotation]);

  useFrame((state, delta) => {
    if (isGameOver || isPaused || !rigidBodyRef.current) return;

    // Récupération de la position actuelle depuis le corps physique
    const currentTranslation = rigidBodyRef.current.translation();
    const currentPosition = new Vector3(currentTranslation.x, currentTranslation.y, currentTranslation.z);

    const movement = new Vector3();
    if (keys.z) movement.z -= 1;
    if (keys.s) movement.z += 1;
    if (keys.q) movement.x -= 1;
    if (keys.d) movement.x += 1;

    if (movement.length() > 0) {
      movement.normalize().multiplyScalar(PLAYER_SPEED * delta);
      
      const newPosition = currentPosition.clone().add(movement);
      newPosition.y = 0.5; // Hauteur fixe du joueur
      
      // Limitation aux bordures de la grille avec une marge pour éviter de se bloquer
      const margin = 0.3;
      newPosition.x = Math.max(-0.5 + margin, Math.min(grid[0].length - 0.5 - margin, newPosition.x));
      newPosition.z = Math.max(-0.5 + margin, Math.min(grid.length - 0.5 - margin, newPosition.z));
      
      const gridX = Math.floor(newPosition.x + 0.5);
      const gridZ = Math.floor(newPosition.z + 0.5);
      
      if (
        grid[gridZ] && 
        grid[gridZ][gridX] && 
        gridX >= 0 && 
        gridX < grid[0].length &&
        gridZ >= 0 && 
        gridZ < grid.length
      ) {
        // Calcul du mouvement effectif et application de la vélocité
        const actualMovement = newPosition.clone().sub(currentPosition);
        const velocity = actualMovement.multiplyScalar(1 / delta);
        rigidBodyRef.current.setLinvel({ x: velocity.x, y: 0, z: velocity.z }, true);
        
        // Mise à jour périodique de la position dans le store (optimisation)
        const now = Date.now();
        if (now - lastUpdateRef.current > 100) {
          setPlayerPosition(currentPosition);
          lastUpdateRef.current = now;
        }
      }
    } else {
      // Arrêt du mouvement si aucune touche n'est pressée
      rigidBodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    }

    const raycaster = new Raycaster();
    raycaster.setFromCamera(mousePosition, camera);
    
    const plane = new Vector3(0, 1, 0);
    const planePoint = new Vector3(0, currentPosition.y + 0.5, 0);
    const rayOrigin = raycaster.ray.origin;
    const rayDirection = raycaster.ray.direction;
    
    const denominator = plane.dot(rayDirection);
    if (Math.abs(denominator) > 0.0001) {
      const t = planePoint.sub(rayOrigin).dot(plane) / denominator;
      if (t >= 0) {
        const intersectionPoint = rayOrigin.clone().add(rayDirection.multiplyScalar(t));
        const direction = intersectionPoint.sub(currentPosition).normalize();
        direction.y = 0;
        setAimDirection(direction);
        
        // Rotation du joueur selon la direction de visée
        const rotation = Math.atan2(direction.x, direction.z);
        setPlayerRotation(rotation);
      }
    }
  });

  const healthPercentage = (playerHealth / playerMaxHealth) * 100;

  return (
    <>
      <RigidBody
        ref={rigidBodyRef}
        type="dynamic"
        position={[playerPosition.x, 0.675, playerPosition.z]}
        lockRotations
        linearDamping={5}
        angularDamping={5}
        enabledRotations={[false, false, false]}
      >
        <Box args={[0.6, PLAYER_HEIGHT, 0.4]} position={[0, PLAYER_HEIGHT / 2, 0]} visible={false} />
        <animated.group 
          scale={spawnAnimation.scale}
          position-y={spawnAnimation.positionY}
          rotation-y={playerRotation}
        >
          <Capsule
            ref={meshRef}
            args={[PLAYER_RADIUS, PLAYER_HEIGHT - 2 * PLAYER_RADIUS, 4, 16]}
            position={[0, PLAYER_HEIGHT / 2, 0]}
          >
            <animated.meshStandardMaterial color="#ffff00" transparent opacity={spawnAnimation.opacity} />
          </Capsule>
          
          {/* Arme positionnée à droite du joueur */}
          <group position={[0.4, PLAYER_HEIGHT / 2, 0.1]}>
            <Box
              args={[0.08, 0.25, 0.12]}
              position={[0, -0.05, -0.15]}
            >
              <animated.meshStandardMaterial color="#333333" transparent opacity={spawnAnimation.opacity} />
            </Box>
            
            <Box
              args={[0.12, 0.15, 0.4]}
              position={[0, 0.02, 0]}
            >
              <animated.meshStandardMaterial color="#444444" transparent opacity={spawnAnimation.opacity} />
            </Box>
            
            <Box
              args={[0.06, 0.06, 0.5]}
              position={[0, 0.05, 0.25]}
            >
              <animated.meshStandardMaterial color="#555555" transparent opacity={spawnAnimation.opacity} />
            </Box>
            
            <Box
              args={[0.08, 0.12, 0.2]}
              position={[0, 0, -0.35]}
            >
              <animated.meshStandardMaterial color="#333333" transparent opacity={spawnAnimation.opacity} />
            </Box>
            
            {/* Effet de flash au tir */}
            {muzzleFlash && (
              <group position={[0, 0.05, 0.5]}>
                <mesh>
                  <coneGeometry args={[0.15, 0.3, 8]} />
                  <meshStandardMaterial 
                    color="#ffaa00" 
                    transparent 
                    opacity={0.8}
                    emissive="#ff6600"
                  />
                </mesh>
                <mesh>
                  <coneGeometry args={[0.1, 0.2, 6]} />
                  <meshStandardMaterial 
                    color="#ffffff" 
                    transparent 
                    opacity={0.9}
                    emissive="#ffff00"
                  />
                </mesh>
              </group>
            )}
          </group>

          {/* Barre de vie au-dessus du joueur */}
          {!isGameOver && (
            <Html
              position={[0, 1.8, 0]}
              center
              distanceFactor={10}
              style={{
                pointerEvents: 'none',
                userSelect: 'none'
              }}
            >
            <div
              style={{
                width: '80px',
                padding: '2px',
                background: '#0a0a0a',
                border: '2px solid #0a0a0a'
              }}
            >
              <div
                style={{
                  height: '8px',
                  background: '#333',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${healthPercentage}%`,
                    height: '100%',
                    background: healthPercentage > 50 ? '#00ff88' : 
                               healthPercentage > 25 ? '#ffff00' : '#ff0066',
                    transition: 'width 0.3s',
                    position: 'relative'
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(0,0,0,0.1) 4px, rgba(0,0,0,0.1) 8px)'
                    }}
                  />
                </div>
              </div>
              <div
                style={{
                  fontSize: '10px',
                  color: '#ffffff',
                  textAlign: 'center',
                  fontWeight: 'bold',
                  marginTop: '2px',
                  fontFamily: 'Space Grotesk, monospace',
                  textShadow: '1px 1px 0 rgba(0,0,0,0.5)'
                }}
              >
                {Math.floor(playerHealth)}/{playerMaxHealth}
              </div>
            </div>
            </Html>
          )}
        </animated.group>
      </RigidBody>

      {(() => {
        // Ligne de visée laser depuis la position actuelle
        const currentTranslation = rigidBodyRef.current?.translation();
        const currentPos = currentTranslation ? 
          new Vector3(currentTranslation.x, currentTranslation.y, currentTranslation.z) : 
          playerPosition;
        
        const muzzleWorldPos = getMuzzleWorldPosition(currentPos, playerRotation);
        
        return (
          <Line
            points={[
              muzzleWorldPos,
              new Vector3(
                muzzleWorldPos.x + aimDirection.x * 10,
                muzzleWorldPos.y,
                muzzleWorldPos.z + aimDirection.z * 10
              )
            ]}
            color="red"
            lineWidth={1}
            opacity={0.5}
            transparent
          />
        );
      })()}
    </>
  );
}