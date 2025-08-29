import React, { useEffect, useMemo } from 'react';
import { Box } from '@react-three/drei';
import { RigidBody } from '@react-three/rapier';
import useGameStore from '../store/gameStore';
import { generateTerrain, getObstacleColor, getLevelColor } from '../utils/terrain';
import { getLevelConfig } from '../utils/levelConfig';

const TILE_SIZE = 1;
const TILE_HEIGHT = 0.1;

export function Terrain() {
  const { currentLevel, grid, obstacles, setGrid, setObstacles } = useGameStore();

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
  }, [currentLevel, levelConfig, setGrid, setObstacles]);

  const tiles = useMemo(() => {
    const result = [];
    for (let z = 0; z < grid.length; z++) {
      for (let x = 0; x < grid[z].length; x++) {
        const isWalkable = grid[z][x];
        const obstacle = obstacles.find(o => o.x === x && o.z === z);
        
        result.push(
          <Box
            key={`${x}-${z}`}
            position={[x * TILE_SIZE, 0, z * TILE_SIZE]}
            args={[TILE_SIZE * 0.95, TILE_HEIGHT, TILE_SIZE * 0.95]}
          >
            <meshStandardMaterial color={isWalkable ? '#333333' : '#111111'} />
          </Box>
        );

        if (obstacle) {
          result.push(
            <Box
              key={`obstacle-${x}-${z}`}
              position={[x * TILE_SIZE, obstacle.height / 2 + TILE_HEIGHT / 2, z * TILE_SIZE]}
              args={[TILE_SIZE * 0.9, obstacle.height, TILE_SIZE * 0.9]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial 
                color={getObstacleColor(obstacle.height, 3, levelColor)}
              />
            </Box>
          );
        }
      }
    }
    return result;
  }, [grid, obstacles, levelColor]);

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
      
      {/* Physics colliders for obstacles */}
      {obstacles.map(obstacle => (
        <RigidBody 
          key={`collider-${obstacle.x}-${obstacle.z}`}
          type="fixed" 
          position={[obstacle.x, obstacle.height / 2 + TILE_HEIGHT / 2, obstacle.z]}
        >
          <Box args={[0.9, obstacle.height, 0.9]}>
            <meshStandardMaterial color="transparent" transparent opacity={0} />
          </Box>
        </RigidBody>
      ))}
    </>
  );
}