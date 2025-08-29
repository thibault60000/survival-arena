import React from 'react';
import { useFrame } from '@react-three/fiber';
import useGameStore from '../store/gameStore';
import { DebrisParticle } from './DebrisParticle';

export function DebrisManager() {
  const { debris, updateDebris } = useGameStore();

  useFrame((state, delta) => {
    updateDebris(delta);
  });

  return (
    <>
      {debris.map(d => (
        <DebrisParticle key={d.id} debris={d} />
      ))}
    </>
  );
}