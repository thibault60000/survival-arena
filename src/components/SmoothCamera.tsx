import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { PerspectiveCamera as ThreePerspectiveCamera, Vector3 } from 'three';

interface SmoothCameraProps {
  target: React.RefObject<any>;
}

export function SmoothCamera({ target }: SmoothCameraProps) {
  const cameraRef = useRef<ThreePerspectiveCamera>(null);
  const currentLookAt = useRef(new Vector3());
  
  useFrame((state) => {
    if (target.current) {
      // Follow player mode - only when target exists
      let targetPosition: Vector3;
      if (target.current.translation) {
        const trans = target.current.translation();
        targetPosition = new Vector3(trans.x, trans.y, trans.z);
      } else {
        return;
      }
      
      // Camera follows with proper top-down offset - more inclined
      const cameraOffset = new Vector3(0, 12, 10);
      const desiredCameraPosition = targetPosition.clone().add(cameraOffset);
      
      // Smooth camera movement
      state.camera.position.lerp(desiredCameraPosition, 0.15);
      
      // Smooth look at slightly ahead of player for better visibility
      const lookAtOffset = new Vector3(0, 0, -1);
      const lookAtTarget = targetPosition.clone().add(lookAtOffset);
      currentLookAt.current.lerp(lookAtTarget, 0.15);
      state.camera.lookAt(currentLookAt.current);
    }
    
    state.camera.updateProjectionMatrix();
  });

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault
      position={[10, 25, 10]}
      fov={50}
      near={0.1}
      far={1000}
    />
  );
}