import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh } from 'three';
import { useControls, folder, Leva } from 'leva';
import { NavMeshService } from '../utils/navmeshServiceSimple';
import useGameStore from '../store/gameStore';

interface NavMeshLevaDebugProps {
  navMeshService: NavMeshService | null;
}

export function NavMeshLevaDebug({ navMeshService }: NavMeshLevaDebugProps) {
  const groupRef = useRef<Group>(null);
  const meshRef = useRef<Mesh | null>(null);
  const { isPaused, isGameOver, enemies, playerPosition, obstacles, grid, debugMode } = useGameStore();

  // Interface Leva organisée en dossiers avec descriptions
  const controls = useControls('🎮 NavMesh Controls', {
    '🗺️ NavMesh Visualization': folder({
      showNavMesh: { 
        value: true, 
        label: 'Show Grid'
      },
      navMeshOpacity: { 
        value: 0.3, 
        min: 0.1, 
        max: 1, 
        step: 0.1, 
        label: 'Grid Opacity'
      },
      navMeshColor: { 
        value: '#00ff00', 
        label: 'Grid Color'
      }
    }),
    
    '🤖 AI Settings': folder({
      useNavMeshAI: { 
        value: true, 
        label: 'Enable NavMesh'
      },
      showEnemyPaths: {
        value: true,
        label: 'Show Enemy Paths'
      }
    }),
    
    '🔍 Debug Helpers': folder({
      showObstacles: {
        value: true,
        label: 'Show Obstacles'
      },
      showWalls: {
        value: true,
        label: 'Show Boundary Walls'
      }
    })
  }, { collapsed: false });

  // Mettre à jour le store avec l'état useNavMeshAI
  const { setUseNavMesh } = useGameStore();
  useEffect(() => {
    setUseNavMesh(controls.useNavMeshAI);
  }, [controls.useNavMeshAI, setUseNavMesh]);

  // Créer/mettre à jour le mesh debug du navmesh
  useEffect(() => {
    if (!controls.showNavMesh || !navMeshService || !navMeshService.isReady()) {
      if (meshRef.current && groupRef.current) {
        groupRef.current.remove(meshRef.current);
        meshRef.current.geometry.dispose();
        if (Array.isArray(meshRef.current.material)) {
          meshRef.current.material.forEach(mat => mat.dispose());
        } else {
          meshRef.current.material.dispose();
        }
        meshRef.current = null;
      }
      return;
    }

    const group = groupRef.current;
    if (!group) return;

    // Retirer l'ancien mesh si il existe
    if (meshRef.current) {
      group.remove(meshRef.current);
      meshRef.current.geometry.dispose();
      if (Array.isArray(meshRef.current.material)) {
        meshRef.current.material.forEach(mat => mat.dispose());
      } else {
        meshRef.current.material.dispose();
      }
    }

    // Créer le nouveau mesh
    const mesh = navMeshService.createDebugMesh();
    if (mesh && mesh.material && 'color' in mesh.material && 'opacity' in mesh.material) {
      (mesh.material as any).color.set(controls.navMeshColor);
      (mesh.material as any).opacity = controls.navMeshOpacity;
      group.add(mesh);
      meshRef.current = mesh;
      console.log('🔧 NavMesh visualization updated');
    }

    return () => {
      if (meshRef.current && group) {
        group.remove(meshRef.current);
        meshRef.current.geometry.dispose();
        if (Array.isArray(meshRef.current.material)) {
          meshRef.current.material.forEach(mat => mat.dispose());
        } else {
          meshRef.current.material.dispose();
        }
        meshRef.current = null;
      }
    };
  }, [navMeshService, controls.showNavMesh, controls.navMeshOpacity, controls.navMeshColor]);

  // Mettre à jour le service à chaque frame
  useFrame((state, deltaTime) => {
    if (isPaused || isGameOver || !navMeshService) return;
    navMeshService.update(deltaTime);
  });


  // Visualiser les obstacles 3D
  const obstacleVisualization = React.useMemo(() => {
    if (!controls.showObstacles) return [];

    return obstacles.map((obstacle, index) => (
      <mesh
        key={`obstacle-vis-${index}`}
        position={[obstacle.x, obstacle.height / 2 + 0.05, obstacle.z]}
      >
        <boxGeometry args={[0.9, obstacle.height, 0.9]} />
        <meshBasicMaterial
          color="#ff6600"
          transparent
          opacity={0.3}
          wireframe
        />
      </mesh>
    ));
  }, [obstacles, controls.showObstacles]);

  // Visualiser les murs invisibles
  const wallVisualization = React.useMemo(() => {
    if (!controls.showWalls) return [];

    const gridWidth = grid[0]?.length || 20;
    const gridHeight = grid.length || 20;
    const WALL_HEIGHT = 10;
    const WALL_THICKNESS = 0.5;

    return [
      // North wall
      <mesh
        key="wall-north"
        position={[gridWidth / 2 - 0.5, WALL_HEIGHT / 2, -1 - WALL_THICKNESS / 2]}
      >
        <boxGeometry args={[gridWidth + 2, WALL_HEIGHT, WALL_THICKNESS]} />
        <meshBasicMaterial color="#0000ff" transparent opacity={0.2} wireframe />
      </mesh>,
      // South wall
      <mesh
        key="wall-south"
        position={[gridWidth / 2 - 0.5, WALL_HEIGHT / 2, gridHeight + WALL_THICKNESS / 2]}
      >
        <boxGeometry args={[gridWidth + 2, WALL_HEIGHT, WALL_THICKNESS]} />
        <meshBasicMaterial color="#0000ff" transparent opacity={0.2} wireframe />
      </mesh>,
      // West wall
      <mesh
        key="wall-west"
        position={[-1 - WALL_THICKNESS / 2, WALL_HEIGHT / 2, gridHeight / 2 - 0.5]}
      >
        <boxGeometry args={[WALL_THICKNESS, WALL_HEIGHT, gridHeight + 2]} />
        <meshBasicMaterial color="#0000ff" transparent opacity={0.2} wireframe />
      </mesh>,
      // East wall
      <mesh
        key="wall-east"
        position={[gridWidth + WALL_THICKNESS / 2, WALL_HEIGHT / 2, gridHeight / 2 - 0.5]}
      >
        <boxGeometry args={[WALL_THICKNESS, WALL_HEIGHT, gridHeight + 2]} />
        <meshBasicMaterial color="#0000ff" transparent opacity={0.2} wireframe />
      </mesh>
    ];
  }, [grid, controls.showWalls]);


  // Visualiser les chemins des ennemis en temps réel
  const enemyPaths = React.useMemo(() => {
    if (!controls.showEnemyPaths || !navMeshService) return [];

    return enemies.map(enemy => {
      // Calculer le chemin de l'ennemi vers le joueur en temps réel
      const path = navMeshService.findPath(enemy.position, playerPosition);
      
      if (!path || path.length < 2) return null;

      const pathElements = [];
      
      // Créer des segments de ligne entre chaque point du chemin
      for (let i = 0; i < path.length - 1; i++) {
        const start = path[i];
        const end = path[i + 1];
        
        const distance = Math.sqrt(
          Math.pow(end.x - start.x, 2) + 
          Math.pow(end.z - start.z, 2)
        );
        
        const midpoint = {
          x: (start.x + end.x) / 2,
          y: 0.2,
          z: (start.z + end.z) / 2
        };
        
        pathElements.push(
          <mesh key={`path-segment-${enemy.id}-${i}`} position={[midpoint.x, midpoint.y, midpoint.z]}>
            <cylinderGeometry args={[0.02, 0.02, distance, 4]} />
            <meshBasicMaterial color="#00ffff" transparent opacity={0.8} />
          </mesh>
        );
      }
      
      // Ajouter des points sur chaque waypoint
      path.forEach((point, index) => {
        pathElements.push(
          <mesh key={`waypoint-${enemy.id}-${index}`} position={[point.x, 0.25, point.z]}>
            <sphereGeometry args={[0.05, 6, 6]} />
            <meshBasicMaterial color={index === 0 ? "#00ff00" : index === path.length - 1 ? "#ff0000" : "#ffff00"} />
          </mesh>
        );
      });

      return (
        <group key={`enemy-path-${enemy.id}`}>
          {pathElements}
        </group>
      );
    }).filter(Boolean);
  }, [navMeshService, enemies, controls.showEnemyPaths, playerPosition]);

  if (!navMeshService) {
    return null;
  }

  return (
    <group ref={groupRef}>
      {obstacleVisualization}
      {wallVisualization}
      {enemyPaths}
    </group>
  );
}

