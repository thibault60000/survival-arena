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

  // Créer le mesh debug quand le service navmesh est prêt
  useEffect(() => {
    if (!enabled || !navMeshService || !navMeshService.isReady()) {
      return;
    }

    const group = groupRef.current;
    if (!group) return;

    // Créer le mesh debug pour visualiser le navmesh
    const mesh = navMeshService.createDebugMesh();
    if (mesh) {
      group.add(mesh);
      console.log('🔧 NavMesh debug mesh created');
    }

    return () => {
      // Cleanup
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

  // Mettre à jour le service à chaque frame
  useFrame((state, deltaTime) => {
    if (isPaused || isGameOver || !enabled || !navMeshService) return;

    // Mettre à jour le service navmesh
    navMeshService.update(deltaTime);
  });

  if (!enabled || !navMeshService) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {/* Les helpers sont ajoutés dynamiquement au group */}
    </group>
  );
}

// Composant de contrôle debug pour l'interface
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