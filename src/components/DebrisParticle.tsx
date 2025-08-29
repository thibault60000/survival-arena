import React, { useRef } from 'react';
import { Box } from '@react-three/drei';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import { Debris } from '../store/gameStore';

interface DebrisParticleProps {
  debris: Debris;
}

export function DebrisParticle({ debris }: DebrisParticleProps) {
  const rigidBodyRef = useRef<RapierRigidBody>(null);

  return (
    <RigidBody
      ref={rigidBodyRef}
      type="dynamic"
      position={[debris.position.x, debris.position.y, debris.position.z]}
      linearVelocity={[debris.velocity.x, debris.velocity.y, debris.velocity.z]}
      sensor // Non-tangible, passes through everything
      gravityScale={1}
    >
      <Box args={[debris.scale, debris.scale, debris.scale]}>
        <meshStandardMaterial 
          color={debris.color}
          emissive={debris.color}
          emissiveIntensity={0.3}
          transparent
          opacity={Math.min(1, debris.lifetime * 2)} // Fade out
        />
      </Box>
    </RigidBody>
  );
}