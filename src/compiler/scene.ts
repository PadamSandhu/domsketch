import { BoundingBox, PrimitiveKind, SceneNode, WireframePrimitive, WireframeSpec } from '../shared/types';

const CONTAINER_KINDS = new Set<PrimitiveKind>(['box', 'modal', 'table']);

export function boxArea(box: BoundingBox): number {
  return Math.max(0, box.width) * Math.max(0, box.height);
}

export function intersectionArea(a: BoundingBox, b: BoundingBox): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  if (x2 <= x1 || y2 <= y1) {
    return 0;
  }
  return (x2 - x1) * (y2 - y1);
}

export function containsBox(outer: BoundingBox, inner: BoundingBox, tolerancePx = 4): boolean {
  return (
    inner.x >= outer.x - tolerancePx &&
    inner.y >= outer.y - tolerancePx &&
    inner.x + inner.width <= outer.x + outer.width + tolerancePx &&
    inner.y + inner.height <= outer.y + outer.height + tolerancePx
  );
}

export function unionBoxes(boxes: BoundingBox[]): BoundingBox {
  if (boxes.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  let minX = boxes[0].x;
  let minY = boxes[0].y;
  let maxX = boxes[0].x + boxes[0].width;
  let maxY = boxes[0].y + boxes[0].height;
  for (let i = 1; i < boxes.length; i += 1) {
    minX = Math.min(minX, boxes[i].x);
    minY = Math.min(minY, boxes[i].y);
    maxX = Math.max(maxX, boxes[i].x + boxes[i].width);
    maxY = Math.max(maxY, boxes[i].y + boxes[i].height);
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY)
  };
}

export function boxCenter(box: BoundingBox): { x: number; y: number } {
  return {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2
  };
}

export function isContainerKind(kind: PrimitiveKind): boolean {
  return CONTAINER_KINDS.has(kind);
}

export function buildSceneGraph(spec: WireframeSpec): SceneNode[] {
  const sorted = [...spec.primitives].sort((a, b) => {
    const zDiff = (a.zIndex ?? 0) - (b.zIndex ?? 0);
    if (zDiff !== 0) {
      return zDiff;
    }
    const areaDiff = boxArea(b) - boxArea(a);
    if (areaDiff !== 0) {
      return areaDiff;
    }
    if (a.y !== b.y) {
      return a.y - b.y;
    }
    return a.x - b.x;
  });

  const nodes: SceneNode[] = sorted.map((primitive) => ({
    id: primitive.id,
    primitive,
    bounds: {
      x: primitive.x,
      y: primitive.y,
      width: primitive.width,
      height: primitive.height
    },
    children: [],
    depth: 0
  }));

  const parentMap = new Map<string, SceneNode | null>();

  for (let i = 0; i < nodes.length; i += 1) {
    const child = nodes[i];
    const childZ = child.primitive.zIndex ?? 0;
    const childArea = boxArea(child.bounds);

    if (child.primitive.kind === 'modal' && childZ > 0) {
      parentMap.set(child.id, null);
      continue;
    }

    let bestParent: SceneNode | null = null;
    let bestParentArea = Infinity;
    let bestParentZ = -Infinity;

    for (let j = 0; j < nodes.length; j += 1) {
      if (i === j) {
        continue;
      }
      const candidate = nodes[j];
      if (!isContainerKind(candidate.primitive.kind)) {
        continue;
      }
      const candidateArea = boxArea(candidate.bounds);
      if (candidateArea <= childArea * 1.04) {
        continue;
      }
      const candidateZ = candidate.primitive.zIndex ?? 0;
      if (candidateZ > childZ) {
        continue;
      }
      if (!containsBox(candidate.bounds, child.bounds, 4)) {
        continue;
      }

      if (candidateZ > bestParentZ || (candidateZ === bestParentZ && candidateArea < bestParentArea)) {
        bestParent = candidate;
        bestParentArea = candidateArea;
        bestParentZ = candidateZ;
      }
    }

    parentMap.set(child.id, bestParent);
  }

  const roots: SceneNode[] = [];
  for (const node of nodes) {
    const parent = parentMap.get(node.id) ?? null;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  function assignDepthAndOrder(node: SceneNode, depth: number): void {
    node.depth = depth;
    node.children.sort((a, b) => {
      if (Math.abs(a.bounds.y - b.bounds.y) > 8) {
        return a.bounds.y - b.bounds.y;
      }
      return a.bounds.x - b.bounds.x;
    });
    for (const child of node.children) {
      assignDepthAndOrder(child, depth + 1);
    }
  }

  roots.sort((a, b) => {
    const zDiff = (a.primitive.zIndex ?? 0) - (b.primitive.zIndex ?? 0);
    if (zDiff !== 0) {
      return zDiff;
    }
    if (Math.abs(a.bounds.y - b.bounds.y) > 8) {
      return a.bounds.y - b.bounds.y;
    }
    return a.bounds.x - b.bounds.x;
  });

  for (const root of roots) {
    assignDepthAndOrder(root, 0);
  }

  return roots;
}

export function flattenScenePrimitives(roots: SceneNode[]): WireframePrimitive[] {
  const result: WireframePrimitive[] = [];
  function walk(node: SceneNode): void {
    result.push(node.primitive);
    for (const child of node.children) {
      walk(child);
    }
  }
  for (const root of roots) {
    walk(root);
  }
  return result;
}
