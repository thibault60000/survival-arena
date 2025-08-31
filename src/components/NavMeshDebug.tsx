import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh } from 'three';
import { NavMeshService } from '../utils/navmeshServiceSimple';
import useGameStore from '../store/gameStore';

interface NavMeshDebugProps {
  navMeshService: NavMeshService | null;
  enabled?: boolean;
}

export function NavMeshDebug({ navMeshService, enabled = true }: NavMeshDebugProps) {
  const groupRef = useRef<Group>(null);
  const { isPaused, isGameOver } = useGameStore();

  // Crée le mesh de debug quand le service navmesh est prêt
  useEffect(() => {
    if (!enabled || !navMeshService || !navMeshService.isReady()) {
      return;
    }

    const group = groupRef.current;
    if (!group) return;

    const mesh = navMeshService.createDebugMesh();
    if (mesh) {
      group.add(mesh);
      console.log('🔧 NavMesh debug mesh created');
    }

    return () => {
      if (mesh && group) {
        group.remove(mesh);
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach(mat => mat.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    };
  }, [navMeshService, enabled]);

  useFrame((state, deltaTime) => {
    if (isPaused || isGameOver || !enabled || !navMeshService) return;
    navMeshService.update(deltaTime);
  });

  if (!enabled || !navMeshService) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Helpers ajoutés dynamiquement */}
    </group>
  );
}

// Contrôles debug pour l'interface
interface NavMeshDebugControlsProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export function NavMeshDebugControls({ enabled, onToggle }: NavMeshDebugControlsProps) {
  return (
    <div 
      style={{
        position: 'absolute',
        top: '10px',
        right: '10px',
        background: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        padding: '10px',
        borderRadius: '5px',
        fontSize: '12px',
        fontFamily: 'monospace',
        zIndex: 1000
      }}
    >
      <h4 style={{ margin: '0 0 10px 0' }}>NavMesh Debug</h4>
      <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
        />
        Show NavMesh & Agents
      </label>
      <div style={{ marginTop: '10px', fontSize: '10px', opacity: 0.7 }}>
        <div>🟢 Green wireframe: NavMesh</div>
        <div>📊 Pathfinding visualization</div>
      </div>
    </div>
  );
}