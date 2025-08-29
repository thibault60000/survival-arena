import React, { useEffect, useMemo } from 'react';
import { Box } from '@react-three/drei';
import { RigidBody } from '@react-three/rapier';
import { useSpring, animated } from '@react-spring/three';
import useGameStore from '../store/gameStore';
import { generateTerrain, getObstacleColor, getLevelColor } from '../utils/terrain';
import { getLevelConfig } from '../utils/levelConfig';

const TILE_SIZE = 1;
const TILE_HEIGHT = 0.1;

function AnimatedTile({ x, z, isWalkable, isVisible }: { 
  x: number; 
  z: number; 
  isWalkable: boolean; 
  isVisible: boolean; 
}) {
  const { scale } = useSpring({
    from: { scale: 0 },
    to: { scale: isVisible ? 1 : 0 },
    config: { tension: 400, friction: 20 }, // Plus rapide et moins de friction
    immediate: false
  });

  if (!isVisible) return null;

  return (
    <animated.mesh
      position={[x * TILE_SIZE, 0, z * TILE_SIZE]}
      scale={scale}
    >
      <boxGeometry args={[TILE_SIZE * 0.95, TILE_HEIGHT, TILE_SIZE * 0.95]} />
      <meshStandardMaterial 
        color={isWalkable ? '#333333' : '#111111'}
      />
    </animated.mesh>
  );
}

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
  // Smooth ease-in-out animation that grows from ground level
  const { scaleY, positionY } = useSpring({
    from: { scaleY: 0.01, positionY: TILE_HEIGHT / 2 + 0.005 },
    to: { scaleY: height, positionY: height / 2 + TILE_HEIGHT / 2 },
    config: { 
      tension: 120, 
      friction: 30,
      mass: 1.2,
      easing: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 // ease-in-out cubic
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
    
    // Start tile animation when terrain is generated
    setTimeout(() => {
      console.log('🎬 Starting tile animation...', { gridSize: terrain.grid.length, obstacleCount: terrain.obstacles.length });
      startLevelAnimation();
    }, 200);
  }, [currentLevel, levelConfig, setGrid, setObstacles, startLevelAnimation]);

  const tiles = useMemo(() => {
    if (levelLoadingState === 'loading') return [];
    
    const result = [];
    
    if (levelLoadingState === 'tiles-appearing') {
      // Pendant l'animation, on affiche seulement les tiles visibles avec une animation simple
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
      // État complet - afficher toutes les tiles statiques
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
        // Complete state - static obstacles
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

  return (
    <>
      {/* Ground plane for physics */}
      <RigidBody type="fixed" position={[grid[0]?.length / 2 - 0.5, -0.1, grid.length / 2 - 0.5]}>
        <Box args={[grid[0]?.length || 20, 0.1, grid.length || 20]}>
          <meshStandardMaterial color="transparent" transparent opacity={0} />
        </Box>
      </RigidBody>
      
      {/* Visual tiles */}
      {tiles}
      
      {/* Obstacles (with integrated physics when complete) */}
      {obstacleElements}
    </>
  );
}