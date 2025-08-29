import React, { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Cylinder, Box, Line, Html } from '@react-three/drei';
import { Vector3, Mesh, Raycaster, Vector2 } from 'three';
import { useSpring, animated } from '@react-spring/three';
import useGameStore from '../store/gameStore';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';

const PLAYER_SPEED = 5;
const PLAYER_RADIUS = 0.3;
const PLAYER_HEIGHT = 1;

function checkPlayerCollision(position: Vector3, grid: boolean[][], radius: number): boolean {
  // Vérifier les 4 coins autour de la position avec le rayon de collision
  const offsets = [
    { x: radius, z: radius },
    { x: -radius, z: radius },
    { x: radius, z: -radius },
    { x: -radius, z: -radius },
    { x: 0, z: 0 } // Centre
  ];
  
  for (const offset of offsets) {
    const testX = position.x + offset.x;
    const testZ = position.z + offset.z;
    
    const gridX = Math.round(testX);
    const gridZ = Math.round(testZ);
    
    if (
      gridX < 0 || 
      gridX >= grid[0]?.length ||
      gridZ < 0 || 
      gridZ >= grid.length ||
      !grid[gridZ] ||
      !grid[gridZ][gridX]
    ) {
      return false;
    }
  }
  return true;
}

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
      if (isGameOver || isPaused) return; // Enlever le check levelLoadingState pour le débogage
      
      const projectileId = `projectile-${Date.now()}-${Math.random()}`;
      const velocity = aimDirection.clone().multiplyScalar(20);
      
      const projectileStartPos = playerPosition.clone();
      projectileStartPos.y = 0.5; // Ensure projectile starts at correct height
      addProjectile({
        id: projectileId,
        position: projectileStartPos,
        velocity,
        damage: 10
      });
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
  }, [keys, aimDirection, playerPosition, addProjectile, isGameOver, isPaused, levelLoadingState]);

  useFrame((state, delta) => {
    if (isGameOver || isPaused || !rigidBodyRef.current) return; // Enlever le check levelLoadingState pour le débogage

    // Get current position from rigid body for smooth movement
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
      newPosition.y = 0.5; // Keep player at fixed height
      
      // Vérifier les collisions avec le rayon du joueur
      const canMove = checkPlayerCollision(newPosition, grid, PLAYER_RADIUS);
      
      if (canMove) {
        // Use velocity for smoother movement
        const velocity = movement.clone().multiplyScalar(1 / delta);
        rigidBodyRef.current.setLinvel({ x: velocity.x, y: 0, z: velocity.z }, true);
        
        // Only update store position periodically to reduce updates
        const now = Date.now();
        if (now - lastUpdateRef.current > 100) { // Update every 100ms
          setPlayerPosition(currentPosition);
          lastUpdateRef.current = now;
        }
      }
    } else {
      // Stop movement when no keys pressed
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
      }
    }
  });

  const healthPercentage = (playerHealth / playerMaxHealth) * 100;

  return (
    <>
      <RigidBody
        ref={rigidBodyRef}
        type="dynamic"
        position={[playerPosition.x, playerPosition.y, playerPosition.z]}
        lockRotations
        linearDamping={5}
        angularDamping={5}
        enabledRotations={[false, false, false]}
      >
        <animated.group 
          scale={spawnAnimation.scale}
          position-y={spawnAnimation.positionY}
          rotation-y={spawnAnimation.rotation}
        >
          <Cylinder
            ref={meshRef}
            args={[PLAYER_RADIUS, PLAYER_RADIUS, PLAYER_HEIGHT, 8]}
            position={[0, PLAYER_HEIGHT / 2, 0]}
          >
            <animated.meshStandardMaterial color="#00ff00" transparent opacity={spawnAnimation.opacity} />
          </Cylinder>
          
          <Box
            args={[0.1, 0.2, 0.5]}
            position={[PLAYER_RADIUS + 0.1, PLAYER_HEIGHT / 2, 0]}
            rotation={[0, Math.atan2(aimDirection.x, aimDirection.z), 0]}
          >
            <animated.meshStandardMaterial color="#444444" transparent opacity={spawnAnimation.opacity} />
          </Box>

          {/* Player Health Bar - Hidden when game over */}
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

      {(
        <Line
          points={[
            new Vector3(playerPosition.x, playerPosition.y + 0.5, playerPosition.z),
            new Vector3(
              playerPosition.x + aimDirection.x * 10,
              playerPosition.y + 0.5,
              playerPosition.z + aimDirection.z * 10
            )
          ]}
          color="red"
          lineWidth={1}
          opacity={0.5}
          transparent
        />
      )}
    </>
  );
}