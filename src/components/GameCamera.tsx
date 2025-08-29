import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { PerspectiveCamera as ThreePerspectiveCamera, Vector3 } from 'three';
import useGameStore from '../store/gameStore';

export function GameCamera() {
  const cameraRef = useRef<ThreePerspectiveCamera>(null);
  const { camera, set } = useThree();
  const { playerPosition } = useGameStore();

  useFrame(() => {
    if (!cameraRef.current) return;

    const cameraOffset = new Vector3(0, 12, 8);
    const targetPosition = playerPosition.clone().add(cameraOffset);
    
    camera.position.lerp(targetPosition, 0.1);
    
    const lookAtPosition = playerPosition.clone();
    camera.lookAt(lookAtPosition);
    
    camera.updateProjectionMatrix();
  });

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault
      position={[0, 12, 8]}
      fov={60}
      near={0.1}
      far={1000}
    />
  );
}