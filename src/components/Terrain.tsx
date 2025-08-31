import React, { useEffect, useMemo } from 'react';
import { Box } from '@react-three/drei';
import { RigidBody } from '@react-three/rapier';
import { useSpring, animated } from '@react-spring/three';
import useGameStore from '../store/gameStore';
import { generateTerrain, getObstacleColor, getLevelColor } from '../utils/terrain';
import { getLevelConfig } from '../utils/levelConfig';

const TILE_SIZE = 1;
const TILE_HEIGHT = 0.1;


function AnimatedObstacle({ 
  x, 
  z, 
  height, 
  isVisible, 
  levelColor 
}: { 
  x: number; 
  z: number; 
  height: number; 
  isVisible: boolean; 
  levelColor: string; 
}) {
  // Animation fluide qui fait grandir l'obstacle depuis le sol
  const { scaleY, positionY } = useSpring({
    from: { scaleY: 0.01, positionY: TILE_HEIGHT / 2 + 0.005 },
    to: { scaleY: height, positionY: height / 2 + TILE_HEIGHT / 2 },
    config: { 
      tension: 120, 
      friction: 30,
      mass: 1.2,
      easing: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    }
  });

  return (
    <animated.group position-y={positionY}>
      <RigidBody type="fixed" position={[x, 0, z]}>
        <animated.mesh
          scale-x={0.9}
          scale-y={scaleY}
          scale-z={0.9}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[TILE_SIZE, 1, TILE_SIZE]} />
          <meshStandardMaterial 
            color={getObstacleColor(height, 3, levelColor)}
          />
        </animated.mesh>
      </RigidBody>
    </animated.group>
  );
}

export function Terrain() {
  const { 
    currentLevel, 
    grid, 
    obstacles, 
    setGrid, 
    setObstacles, 
    visibleTiles, 
    visibleObstacles, 
    startLevelAnimation,
    levelLoadingState 
  } = useGameStore();

  const levelConfig = useMemo(() => getLevelConfig(currentLevel), [currentLevel]);
  const levelColor = useMemo(() => getLevelColor(currentLevel), [currentLevel]);

  useEffect(() => {
    const terrain = generateTerrain({
      width: levelConfig.gridWidth,
      height: levelConfig.gridHeight,
      obstacleCount: levelConfig.obstacleCount,
      minObstacleHeight: 1,
      maxObstacleHeight: 3
    });

    setGrid(terrain.grid);
    setObstacles(terrain.obstacles);
    
    // Lance l'animation des tiles après génération du terrain
    setTimeout(() => {
      console.log('🎬 Starting tile animation...', { gridSize: terrain.grid.length, obstacleCount: terrain.obstacles.length });
      startLevelAnimation();
    }, 200);
  }, [currentLevel, levelConfig, setGrid, setObstacles, startLevelAnimation]);

  const tiles = useMemo(() => {
    if (levelLoadingState === 'loading') return [];
    
    const result = [];
    
    if (levelLoadingState === 'tiles-appearing') {
      // Affiche seulement les tiles visibles pendant l'animation
      for (let z = 0; z < grid.length; z++) {
        for (let x = 0; x < grid[z].length; x++) {
          const tileKey = `${x}-${z}`;
          if (visibleTiles.has(tileKey)) {
            const isWalkable = grid[z][x];
            result.push(
              <Box
                key={tileKey}
                position={[x * TILE_SIZE, 0, z * TILE_SIZE]}
                args={[TILE_SIZE * 0.95, TILE_HEIGHT, TILE_SIZE * 0.95]}
              >
                <meshStandardMaterial color={isWalkable ? '#333333' : '#111111'} />
              </Box>
            );
          }
        }
      }
    } else {
      // État complet - affiche toutes les tiles
      for (let z = 0; z < grid.length; z++) {
        for (let x = 0; x < grid[z].length; x++) {
          const isWalkable = grid[z][x];
          const tileKey = `${x}-${z}`;
          result.push(
            <Box
              key={tileKey}
              position={[x * TILE_SIZE, 0, z * TILE_SIZE]}
              args={[TILE_SIZE * 0.95, TILE_HEIGHT, TILE_SIZE * 0.95]}
            >
              <meshStandardMaterial color={isWalkable ? '#333333' : '#111111'} />
            </Box>
          );
        }
      }
    }
    
    return result;
  }, [grid, visibleTiles, levelLoadingState]);

  const obstacleElements = useMemo(() => {
    if (levelLoadingState === 'loading' || levelLoadingState === 'tiles-appearing') {
      return [];
    }
    
    return obstacles.map(obstacle => {
      const obstacleKey = `${obstacle.x}-${obstacle.z}`;
      const isVisible = visibleObstacles.has(obstacleKey);
      
      if (levelLoadingState === 'obstacles-appearing') {
        if (!isVisible) return null;
        
        return (
          <AnimatedObstacle
            key={obstacleKey}
            x={obstacle.x}
            z={obstacle.z}
            height={obstacle.height}
            isVisible={isVisible}
            levelColor={levelColor}
          />
        );
      } else {
        // État complet - obstacles statiques
        return (
          <RigidBody 
            key={obstacleKey}
            type="fixed" 
            position={[obstacle.x, obstacle.height / 2 + TILE_HEIGHT / 2, obstacle.z]}
          >
            <Box
              args={[TILE_SIZE * 0.9, obstacle.height, TILE_SIZE * 0.9]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial 
                color={getObstacleColor(obstacle.height, 3, levelColor)}
              />
            </Box>
          </RigidBody>
        );
      }
    }).filter(Boolean);
  }, [obstacles, visibleObstacles, levelColor, levelLoadingState]);

  const WALL_HEIGHT = 10;
  const WALL_THICKNESS = 0.5;
  const gridWidth = grid[0]?.length || 20;
  const gridHeight = grid.length || 20;

  return (
    <>
      {/* Plan de sol pour la physique */}
      <RigidBody type="fixed" position={[gridWidth / 2 - 0.5, -0.1, gridHeight / 2 - 0.5]}>
        <Box args={[gridWidth, 0.1, gridHeight]}>
          <meshStandardMaterial color="transparent" transparent opacity={0} />
        </Box>
      </RigidBody>
      
      {/* Murs invisibles - Nord */}
      <RigidBody type="fixed" position={[gridWidth / 2 - 0.5, WALL_HEIGHT / 2, -1 - WALL_THICKNESS / 2]}>
        <Box args={[gridWidth + 2, WALL_HEIGHT, WALL_THICKNESS]}>
          <meshStandardMaterial color="transparent" transparent opacity={0} />
        </Box>
      </RigidBody>
      
      {/* Murs invisibles - Sud */}
      <RigidBody type="fixed" position={[gridWidth / 2 - 0.5, WALL_HEIGHT / 2, gridHeight + WALL_THICKNESS / 2]}>
        <Box args={[gridWidth + 2, WALL_HEIGHT, WALL_THICKNESS]}>
          <meshStandardMaterial color="transparent" transparent opacity={0} />
        </Box>
      </RigidBody>
      
      {/* Murs invisibles - Ouest */}
      <RigidBody type="fixed" position={[-1 - WALL_THICKNESS / 2, WALL_HEIGHT / 2, gridHeight / 2 - 0.5]}>
        <Box args={[WALL_THICKNESS, WALL_HEIGHT, gridHeight + 2]}>
          <meshStandardMaterial color="transparent" transparent opacity={0} />
        </Box>
      </RigidBody>
      
      {/* Murs invisibles - Est */}
      <RigidBody type="fixed" position={[gridWidth + WALL_THICKNESS / 2, WALL_HEIGHT / 2, gridHeight / 2 - 0.5]}>
        <Box args={[WALL_THICKNESS, WALL_HEIGHT, gridHeight + 2]}>
          <meshStandardMaterial color="transparent" transparent opacity={0} />
        </Box>
      </RigidBody>
      
      {/* Tiles visuelles */}
      {tiles}
      
      {/* Obstacles avec physique intégrée */}
      {obstacleElements}
    </>
  );
}