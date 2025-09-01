import React from 'react';
import { Box } from '@react-three/drei';
import { animated } from '@react-spring/three';

export type WeaponType = 'pistol' | 'shotgun';

interface WeaponProps {
  type: WeaponType;
  opacity: any; // Animation value
  muzzleFlash: boolean;
}

export function Weapon({ type, opacity, muzzleFlash }: WeaponProps) {
  return (
    <>
      {/* Arme positionnée à droite du joueur */}
      <group position={[0.4, 0, 0.1]}>
        {type === 'pistol' ? (
          <>
            {/* Pistolet - design compact */}
            <Box
              args={[0.08, 0.25, 0.12]}
              position={[0, -0.05, -0.15]}
            >
              <animated.meshStandardMaterial color="#333333" transparent opacity={opacity} />
            </Box>
            
            <Box
              args={[0.12, 0.15, 0.4]}
              position={[0, 0.02, 0]}
            >
              <animated.meshStandardMaterial color="#444444" transparent opacity={opacity} />
            </Box>
            
            <Box
              args={[0.06, 0.06, 0.5]}
              position={[0, 0.05, 0.25]}
            >
              <animated.meshStandardMaterial color="#555555" transparent opacity={opacity} />
            </Box>
            
            <Box
              args={[0.08, 0.12, 0.2]}
              position={[0, 0, -0.35]}
            >
              <animated.meshStandardMaterial color="#333333" transparent opacity={opacity} />
            </Box>
          </>
        ) : (
          <>
            {/* Fusil à pompe - design plus gros et imposant */}
            <Box
              args={[0.1, 0.3, 0.15]}
              position={[0, -0.05, -0.2]}
            >
              <animated.meshStandardMaterial color="#2a2a2a" transparent opacity={opacity} />
            </Box>
            
            <Box
              args={[0.15, 0.18, 0.5]}
              position={[0, 0.02, 0]}
            >
              <animated.meshStandardMaterial color="#3a3a3a" transparent opacity={opacity} />
            </Box>
            
            {/* Canon plus large pour le fusil à pompe */}
            <Box
              args={[0.1, 0.1, 0.6]}
              position={[0, 0.08, 0.3]}
            >
              <animated.meshStandardMaterial color="#4a4a4a" transparent opacity={opacity} />
            </Box>
            
            {/* Pompe caractéristique */}
            <Box
              args={[0.12, 0.08, 0.25]}
              position={[0, -0.02, 0.1]}
            >
              <animated.meshStandardMaterial color="#2a2a2a" transparent opacity={opacity} />
            </Box>
            
            {/* Crosse plus large */}
            <Box
              args={[0.1, 0.15, 0.25]}
              position={[0, 0, -0.4]}
            >
              <animated.meshStandardMaterial color="#2a2a2a" transparent opacity={opacity} />
            </Box>
          </>
        )}
        
        {/* Effet de flash au tir */}
        {muzzleFlash && (
          <group position={[0, type === 'shotgun' ? 0.08 : 0.05, type === 'shotgun' ? 0.6 : 0.5]}>
            <mesh>
              <coneGeometry args={type === 'shotgun' ? [0.2, 0.35, 8] : [0.15, 0.3, 8]} />
              <meshStandardMaterial 
                color="#ffaa00" 
                transparent 
                opacity={0.8}
                emissive="#ff6600"
              />
            </mesh>
            <mesh>
              <coneGeometry args={type === 'shotgun' ? [0.12, 0.25, 6] : [0.1, 0.2, 6]} />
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
    </>
  );
}