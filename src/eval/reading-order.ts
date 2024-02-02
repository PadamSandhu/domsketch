import {
  ReadingOrderItem,
  ReadingOrderResult,
  SceneNode,
  SemanticNode,
  WireframePrimitive
} from '../shared/types';
import { boxCenter, buildSceneGraph } from '../compiler/scene';

export function computeKendallTau(
  referenceOrder: string[],
  candidateOrder: string[]
): {
  kendallTau: number;
  concordantPairs: number;
  discordantPairs: number;
  totalPairs: number;
  inversions: Array<{ firstId: string; secondId: string }>;
} {
  const candRank = new Map<string, number>();
  candidateOrder.forEach((id, idx) => {
    if (!candRank.has(id)) {
      candRank.set(id, idx);
    }
  });

  const shared = referenceOrder.filter((id) => candRank.has(id));
  const n = shared.length;
  if (n < 2) {
    return {
      kendallTau: 1,
      concordantPairs: 0,
      discordantPairs: 0,
      totalPairs: 0,
      inversions: []
    };
  }

  let concordant = 0;
  let discordant = 0;
  const inversions: Array<{ firstId: string; secondId: string }> = [];

  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const rankI = candRank.get(shared[i])!;
      const rankJ = candRank.get(shared[j])!;
      if (rankI < rankJ) {
        concordant += 1;
      } else if (rankI > rankJ) {
        discordant += 1;
        inversions.push({ firstId: shared[i], secondId: shared[j] });
      }
    }
  }

  const totalPairs = concordant + discordant;
  const kendallTau = totalPairs === 0 ? 1 : (concordant - discordant) / totalPairs;

  return {
    kendallTau: Number(kendallTau.toFixed(4)),
    concordantPairs: concordant,
    discordantPairs: discordant,
    totalPairs,
    inversions
  };
}

function sortSceneReadingOrder(nodes: SceneNode[]): WireframePrimitive[] {
  const sorted = [...nodes].sort((a, b) => {
    const zA = a.primitive.zIndex ?? 0;
    const zB = b.primitive.zIndex ?? 0;
    if (zA !== zB) {
      return zA - zB;
    }
    if (Math.abs(a.bounds.y - b.bounds.y) > 16) {
      return a.bounds.y - b.bounds.y;
    }
    return a.bounds.x - b.bounds.x;
  });

  const out: WireframePrimitive[] = [];
  for (const node of sorted) {
    if (node.children.length === 0) {
      out.push(node.primitive);
    } else {
      out.push(...sortSceneReadingOrder(node.children));
    }
  }
  return out;
}

function collectDomLeafIds(node: SemanticNode): string[] {
  const ids: string[] = [];
  if (node.sourcePrimitiveId && node.children.length === 0) {
    ids.push(node.sourcePrimitiveId);
  }
  for (const child of node.children) {
    ids.push(...collectDomLeafIds(child));
  }
  return ids;
}

export function evaluateReadingOrder(
  primitives: WireframePrimitive[],
  semanticTree: SemanticNode,
  viewportWidth = 1280,
  viewportHeight = 800
): ReadingOrderResult {
  const sceneRoots = buildSceneGraph({
    id: 'eval',
    name: 'eval',
    viewportWidth,
    viewportHeight,
    primitives
  });

  const visualPrimitives = sortSceneReadingOrder(sceneRoots);
  const visualOrder = visualPrimitives.map((p) => p.id);
  const domOrder = collectDomLeafIds(semanticTree);

  const tau = computeKendallTau(visualOrder, domOrder);
  const domRankMap = new Map<string, number>();
  domOrder.forEach((id, idx) => domRankMap.set(id, idx));

  const sequence: ReadingOrderItem[] = visualPrimitives.map((prim, idx) => {
    const center = boxCenter(prim);
    return {
      id: prim.id,
      kind: prim.kind,
      label: prim.label || prim.placeholder,
      visualRank: idx + 1,
      domRank: (domRankMap.get(prim.id) ?? idx) + 1,
      centerX: Math.round(center.x),
      centerY: Math.round(center.y)
    };
  });

  return {
    kendallTau: tau.kendallTau,
    concordantPairs: tau.concordantPairs,
    discordantPairs: tau.discordantPairs,
    totalPairs: tau.totalPairs,
    inversions: tau.inversions,
    sequence
  };
}
