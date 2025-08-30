import { Vector3, MeshBasicMaterial, Mesh, BufferGeometry, Float32BufferAttribute } from 'three';
import { ObstacleData } from './terrain';

interface Node {
  x: number;
  z: number;
  f: number;
  g: number;
  h: number;
  parent: Node | null;
}

export interface NavMeshAgent {
  id: number;
  position: Vector3;
  target?: Vector3;
  radius: number;
  height: number;
  maxSpeed: number;
}

// Version simplifiée qui utilise un algorithme A* intégré avec une API NavMesh
export class NavMeshService {
  private agents: Map<number, NavMeshAgent> = new Map();
  private nextAgentId: number = 0;
  private ready: boolean = false;
  private navGrid: boolean[][] = [];
  private obstacles: ObstacleData[] = [];

  constructor() {
    console.log('🎯 NavMesh Service (Simple) initialized');
  }

  async generateNavMesh(grid: boolean[][], obstacles: ObstacleData[]): Promise<boolean> {
    try {
      // Créer une copie de la grille pour y intégrer les obstacles
      const navGrid = grid.map(row => [...row]);
      
      // Marquer les cases avec obstacles comme non-walkable
      obstacles.forEach(obstacle => {
        if (obstacle.z >= 0 && obstacle.z < navGrid.length && 
            obstacle.x >= 0 && obstacle.x < navGrid[obstacle.z].length) {
          navGrid[obstacle.z][obstacle.x] = false;
          console.log(`🚧 Obstacle marked at (${obstacle.x}, ${obstacle.z})`);
        }
      });
      
      this.navGrid = navGrid;
      this.obstacles = obstacles;
      this.ready = true;
      console.log(`🗺️ NavMesh (Simple) generated successfully with ${obstacles.length} obstacles`);
      return true;
    } catch (error) {
      console.error('Error generating NavMesh:', error);
      return false;
    }
  }

  createDebugMesh(): Mesh | null {
    if (!this.ready || this.navGrid.length === 0) return null;

    // Créer une géométrie qui représente les tiles walkable du navmesh
    const vertices: number[] = [];
    const indices: number[] = [];
    let vertexIndex = 0;

    const tileSize = 1;
    
    for (let z = 0; z < this.navGrid.length; z++) {
      for (let x = 0; x < this.navGrid[z].length; x++) {
        if (this.navGrid[z][x]) { // Tile walkable
          // Créer un quad pour cette tile (centré sur la tile comme les tiles du terrain)
          const x0 = x * tileSize - tileSize * 0.475; // Ajustement pour centrer comme les tiles
          const z0 = z * tileSize - tileSize * 0.475;
          const x1 = x0 + tileSize * 0.95; // Même taille que les tiles visuelles
          const z1 = z0 + tileSize * 0.95;

          // 4 vertices pour le quad (plus haut que le terrain)
          const y = 0.12; // Juste au-dessus des tiles (0.1 + marge)
          vertices.push(
            x0, y, z0,  // Bottom-left
            x1, y, z0,  // Bottom-right
            x1, y, z1,  // Top-right
            x0, y, z1   // Top-left
          );

          // 2 triangles pour le quad
          indices.push(
            vertexIndex, vertexIndex + 1, vertexIndex + 2,
            vertexIndex, vertexIndex + 2, vertexIndex + 3
          );

          vertexIndex += 4;
        }
      }
    }

    if (vertices.length === 0) return null;

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new MeshBasicMaterial({ 
      color: 0x00ff00, 
      wireframe: true, 
      transparent: true, 
      opacity: 0.3 
    });

    const mesh = new Mesh(geometry, material);
    console.log(`🗺️ NavMesh debug created with ${vertices.length / 3} vertices (${vertexIndex / 4} walkable tiles)`);
    return mesh;
  }

  addAgent(position: Vector3, config?: { radius?: number; height?: number; maxSpeed?: number }): number {
    if (!this.ready) return -1;

    const agentConfig = {
      radius: config?.radius || 0.3,
      height: config?.height || 2.0,
      maxSpeed: config?.maxSpeed || 2.0
    };

    const agentId = this.nextAgentId++;
    const agent: NavMeshAgent = {
      id: agentId,
      position: position.clone(),
      radius: agentConfig.radius,
      height: agentConfig.height,
      maxSpeed: agentConfig.maxSpeed
    };

    this.agents.set(agentId, agent);
    console.log(`✅ NavMesh Agent ${agentId} added`);
    return agentId;
  }

  removeAgent(agentId: number): boolean {
    const removed = this.agents.delete(agentId);
    if (removed) {
      console.log(`❌ NavMesh Agent ${agentId} removed`);
    }
    return removed;
  }

  setAgentTarget(agentId: number, target: Vector3): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    agent.target = target.clone();
    return true;
  }

  private heuristic(a: Node, b: Node): number {
    return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.z - b.z, 2));
  }

  private getNeighbors(node: Node): Node[] {
    const neighbors: Node[] = [];
    const directions = [
      { x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 },
      { x: 1, z: 1 }, { x: -1, z: 1 }, { x: 1, z: -1 }, { x: -1, z: -1 }
    ];

    for (const dir of directions) {
      const newX = node.x + dir.x;
      const newZ = node.z + dir.z;

      if (newX >= 0 && newX < this.navGrid[0].length && 
          newZ >= 0 && newZ < this.navGrid.length && 
          this.navGrid[newZ][newX]) {
        neighbors.push({
          x: newX, z: newZ, f: 0, g: 0, h: 0, parent: null
        });
      }
    }
    return neighbors;
  }

  findPath(start: Vector3, end: Vector3): Vector3[] | null {
    if (!this.ready || this.navGrid.length === 0) return null;

    const startGrid = { x: Math.floor(start.x + 0.5), z: Math.floor(start.z + 0.5) };
    const endGrid = { x: Math.floor(end.x + 0.5), z: Math.floor(end.z + 0.5) };

    // Check bounds and walkability
    if (startGrid.x < 0 || startGrid.x >= this.navGrid[0].length ||
        startGrid.z < 0 || startGrid.z >= this.navGrid.length ||
        endGrid.x < 0 || endGrid.x >= this.navGrid[0].length ||
        endGrid.z < 0 || endGrid.z >= this.navGrid.length ||
        !this.navGrid[startGrid.z][startGrid.x] ||
        !this.navGrid[endGrid.z][endGrid.x]) {
      return null;
    }

    const openSet: Node[] = [];
    const closedSet: Set<string> = new Set();

    const startNode: Node = {
      x: startGrid.x, z: startGrid.z, f: 0, g: 0, h: 0, parent: null
    };

    openSet.push(startNode);

    while (openSet.length > 0) {
      let currentIndex = 0;
      let current = openSet[0];

      for (let i = 1; i < openSet.length; i++) {
        if (openSet[i].f < current.f) {
          current = openSet[i];
          currentIndex = i;
        }
      }

      openSet.splice(currentIndex, 1);
      closedSet.add(`${current.x},${current.z}`);

      if (current.x === endGrid.x && current.z === endGrid.z) {
        const path: Vector3[] = [];
        let temp: Node | null = current;
        while (temp) {
          path.push(new Vector3(temp.x, 0, temp.z));
          temp = temp.parent;
        }
        return path.reverse();
      }

      const neighbors = this.getNeighbors(current);

      for (const neighbor of neighbors) {
        const key = `${neighbor.x},${neighbor.z}`;
        if (closedSet.has(key)) continue;

        const isDiagonal = Math.abs(neighbor.x - current.x) === 1 && Math.abs(neighbor.z - current.z) === 1;
        const tentativeG = current.g + (isDiagonal ? 1.414 : 1);

        let isInOpenSet = false;
        let openNode: Node | undefined;

        for (const node of openSet) {
          if (node.x === neighbor.x && node.z === neighbor.z) {
            isInOpenSet = true;
            openNode = node;
            break;
          }
        }

        if (!isInOpenSet) {
          neighbor.g = tentativeG;
          neighbor.h = this.heuristic(neighbor, { x: endGrid.x, z: endGrid.z, f: 0, g: 0, h: 0, parent: null });
          neighbor.f = neighbor.g + neighbor.h;
          neighbor.parent = current;
          openSet.push(neighbor);
        } else if (openNode && tentativeG < openNode.g) {
          openNode.g = tentativeG;
          openNode.f = openNode.g + openNode.h;
          openNode.parent = current;
        }
      }
    }

    return null;
  }

  update(deltaTime: number): void {
    // Pas besoin de mise à jour pour la version simple
  }

  getAgent(agentId: number): NavMeshAgent | undefined {
    return this.agents.get(agentId);
  }

  getAllAgents(): NavMeshAgent[] {
    return Array.from(this.agents.values());
  }

  getObstacles(): ObstacleData[] {
    return this.obstacles;
  }

  getNavGrid(): boolean[][] {
    return this.navGrid;
  }

  getWalkableTileCount(): number {
    if (!this.navGrid || this.navGrid.length === 0) return 0;
    
    let count = 0;
    for (let z = 0; z < this.navGrid.length; z++) {
      for (let x = 0; x < this.navGrid[z].length; x++) {
        if (this.navGrid[z][x]) count++;
      }
    }
    return count;
  }

  isReady(): boolean {
    return this.ready && this.navGrid.length > 0;
  }

  dispose(): void {
    this.agents.clear();
    this.navGrid = [];
    this.obstacles = [];
    this.ready = false;
    console.log('🔄 NavMesh Service disposed');
  }
}