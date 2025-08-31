import React, { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, Mesh } from 'three';
import { animated, useSpring } from '@react-spring/three';

interface TeleportEffectProps {
  position: Vector3;
  isActive: boolean;
  onComplete?: () => void;
}

export function TeleportEffect({ position, isActive, onComplete }: TeleportEffectProps) {
  const meshRef = useRef<Mesh>(null);
  const startTime = useRef<number>(Date.now());
  
  const { scale, opacity } = useSpring({
    scale: isActive ? 1.5 : 0.1,
    opacity: isActive ? 0.4 : 0,
    config: { tension: 400, friction: 30 },
    onRest: () => {
      if (isActive && onComplete) {
        setTimeout(() => onComplete(), 50);
      }
    }
  });

  useFrame(() => {
    if (!meshRef.current || !isActive) return;
    
    const elapsed = (Date.now() - startTime.current) / 1000;
    
    // Effet de rotation
    meshRef.current.rotation.y = elapsed * 4;
    meshRef.current.rotation.x = Math.sin(elapsed * 3) * 0.3;
  });

  useEffect(() => {
    if (isActive) {
      startTime.current = Date.now();
    }
  }, [isActive]);

  if (!isActive) return null;

  return (
    <group position={[position.x, position.y + 0.5, position.z]}>
      {/* Anneau de téléportation principal */}
      <animated.mesh ref={meshRef} scale={scale}>
        <torusGeometry args={[0.6, 0.05, 8, 24]} />
        <animated.meshBasicMaterial 
          color="#00ffff" 
          transparent 
          opacity={opacity}
        />
      </animated.mesh>
      
      {/* Anneau lumineux interne */}
      <animated.mesh scale={scale.to(s => s * 0.8)}>
        <torusGeometry args={[0.6, 0.02, 8, 16]} />
        <animated.meshBasicMaterial 
          color="#ffffff" 
          transparent 
          opacity={opacity.to(o => o * 0.6)}
        />
      </animated.mesh>

      {/* Effets de particules */}
      {Array.from({ length: 6 }).map((_, i) => {
        const angle = (i / 6) * Math.PI * 2;
        const radius = 1;
        return (
          <animated.mesh
            key={i}
            position={[
              Math.cos(angle) * radius,
              Math.sin(angle * 2) * 0.2,
              Math.sin(angle) * radius
            ]}
            scale={scale.to(s => s * 0.05)}
          >
            <sphereGeometry args={[0.05, 6, 6]} />
            <animated.meshBasicMaterial 
              color="#ff0066" 
              transparent 
              opacity={opacity.to(o => o * 0.8)}
            />
          </animated.mesh>
        );
      })}

      {/* Faisceau d'énergie */}
      <animated.mesh scale={scale.to(s => [s * 0.05, s * 0.6, s * 0.05])}>
        <cylinderGeometry args={[0.3, 0.3, 2, 8]} />
        <animated.meshBasicMaterial 
          color="#00ff88" 
          transparent 
          opacity={opacity.to(o => o * 0.2)}
        />
      </animated.mesh>
    </group>
  );
}