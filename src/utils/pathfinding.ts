export interface Node {
  x: number;
  z: number;
  f: number;
  g: number;
  h: number;
  parent: Node | null;
}

export class PathFinding {
  public grid: boolean[][];
  private width: number;
  private height: number;

  constructor(grid: boolean[][]) {
    this.grid = grid;
    this.height = grid.length;
    this.width = grid[0]?.length || 0;
  }

  private getNeighbors(node: Node): Node[] {
    const neighbors: Node[] = [];
    const directions = [
      { x: 0, z: 1 },
      { x: 1, z: 0 },
      { x: 0, z: -1 },
      { x: -1, z: 0 },
      { x: 1, z: 1 },
      { x: -1, z: 1 },
      { x: 1, z: -1 },
      { x: -1, z: -1 }
    ];

    for (const dir of directions) {
      const newX = node.x + dir.x;
      const newZ = node.z + dir.z;

      if (
        newX >= 0 &&
        newX < this.width &&
        newZ >= 0 &&
        newZ < this.height &&
        this.grid[newZ][newX]
      ) {
        neighbors.push({
          x: newX,
          z: newZ,
          f: 0,
          g: 0,
          h: 0,
          parent: null
        });
      }
    }

    return neighbors;
  }

  private heuristic(a: Node, b: Node): number {
    return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.z - b.z, 2));
  }

  findPath(start: { x: number; z: number }, end: { x: number; z: number }): { x: number; z: number }[] | null {
    // Vérifier que les positions sont dans les limites
    if (start.z < 0 || start.z >= this.height || start.x < 0 || start.x >= this.width ||
        end.z < 0 || end.z >= this.height || end.x < 0 || end.x >= this.width) {
      return null;
    }
    
    // Si la position de départ ou d'arrivée est un obstacle, retourner null
    if (!this.grid[start.z][start.x] || !this.grid[end.z][end.x]) {
      return null;
    }

    const openSet: Node[] = [];
    const closedSet: Set<string> = new Set();

    const startNode: Node = {
      x: start.x,
      z: start.z,
      f: 0,
      g: 0,
      h: 0,
      parent: null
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

      if (current.x === end.x && current.z === end.z) {
        const path: { x: number; z: number }[] = [];
        let temp: Node | null = current;
        while (temp) {
          path.push({ x: temp.x, z: temp.z });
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
          neighbor.h = this.heuristic(neighbor, { x: end.x, z: end.z, f: 0, g: 0, h: 0, parent: null });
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

  findNearestAccessible(position: { x: number; z: number }): { x: number; z: number } | null {
    // Si la position est déjà accessible, la retourner
    if (position.z >= 0 && position.z < this.height && 
        position.x >= 0 && position.x < this.width &&
        this.grid[position.z][position.x]) {
      return position;
    }

    // Chercher la cellule accessible la plus proche
    let minDistance = Infinity;
    let nearestCell: { x: number; z: number } | null = null;

    for (let z = 0; z < this.height; z++) {
      for (let x = 0; x < this.width; x++) {
        if (this.grid[z][x]) {
          const distance = Math.sqrt(Math.pow(x - position.x, 2) + Math.pow(z - position.z, 2));
          if (distance < minDistance) {
            minDistance = distance;
            nearestCell = { x, z };
          }
        }
      }
    }

    return nearestCell;
  }

  isAccessible(): boolean {
    const walkableCells: { x: number; z: number }[] = [];
    
    for (let z = 0; z < this.height; z++) {
      for (let x = 0; x < this.width; x++) {
        if (this.grid[z][x]) {
          walkableCells.push({ x, z });
        }
      }
    }

    if (walkableCells.length < 2) return true;

    const visited = new Set<string>();
    const queue = [walkableCells[0]];
    visited.add(`${walkableCells[0].x},${walkableCells[0].z}`);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const neighbors = this.getNeighbors({
        x: current.x,
        z: current.z,
        f: 0,
        g: 0,
        h: 0,
        parent: null
      });

      for (const neighbor of neighbors) {
        const key = `${neighbor.x},${neighbor.z}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ x: neighbor.x, z: neighbor.z });
        }
      }
    }

    return visited.size === walkableCells.length;
  }
}

export function ensureAccessibility(grid: boolean[][], maxAttempts: number = 1000): boolean[][] {
  const pathfinding = new PathFinding(grid);
  
  if (pathfinding.isAccessible()) {
    return grid;
  }

  const height = grid.length;
  const width = grid[0]?.length || 0;
  let attempts = 0;

  while (!pathfinding.isAccessible() && attempts < maxAttempts) {
    const x = Math.floor(Math.random() * width);
    const z = Math.floor(Math.random() * height);
    
    if (!grid[z][x]) {
      grid[z][x] = true;
      pathfinding.grid = grid;
    }
    
    attempts++;
  }

  return grid;
}