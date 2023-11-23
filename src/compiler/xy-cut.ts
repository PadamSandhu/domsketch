import {
  BoundingBox,
  LayoutNode,
  PaddingBox,
  SceneNode,
  SplitLine,
  WireframeSpec
} from '../shared/types';
import { detectGridLayout } from './grid-detector';
import { unionBoxes } from './scene';
import {
  quantizeGapClass,
  quantizeMaxWidthClass,
  quantizePaddingClasses,
  quantizeSurfaceClasses,
  quantizeTypographyClasses
} from './tokens';

interface IntervalGroup {
  start: number;
  end: number;
  nodes: SceneNode[];
}

function splitAlongAxis(
  nodes: SceneNode[],
  axis: 'x' | 'y',
  overlapTolerance = 2
): IntervalGroup[] {
  const sorted = [...nodes].sort((a, b) => {
    const startA = axis === 'y' ? a.bounds.y : a.bounds.x;
    const startB = axis === 'y' ? b.bounds.y : b.bounds.x;
    return startA - startB;
  });

  const groups: IntervalGroup[] = [];
  for (const node of sorted) {
    const start = axis === 'y' ? node.bounds.y : node.bounds.x;
    const size = axis === 'y' ? node.bounds.height : node.bounds.width;
    const end = start + size;

    if (groups.length === 0) {
      groups.push({ start, end, nodes: [node] });
      continue;
    }

    const current = groups[groups.length - 1];
    if (start < current.end - overlapTolerance) {
      current.end = Math.max(current.end, end);
      current.nodes.push(node);
    } else {
      groups.push({ start, end, nodes: [node] });
    }
  }

  return groups;
}

function computePadding(outer: BoundingBox, children: SceneNode[]): PaddingBox {
  if (children.length === 0) {
    return { top: 0, right: 0, bottom: 0, left: 0 };
  }
  const inner = unionBoxes(children.map((c) => c.bounds));
  return {
    top: Math.max(0, Math.round(inner.y - outer.y)),
    right: Math.max(0, Math.round(outer.x + outer.width - (inner.x + inner.width))),
    bottom: Math.max(0, Math.round(outer.y + outer.height - (inner.y + inner.height))),
    left: Math.max(0, Math.round(inner.x - outer.x))
  };
}

function averageGroupGap(groups: IntervalGroup[]): number {
  if (groups.length < 2) {
    return 0;
  }
  let total = 0;
  for (let i = 0; i < groups.length - 1; i += 1) {
    total += Math.max(0, groups[i + 1].start - groups[i].end);
  }
  return Math.round(total / (groups.length - 1));
}

export function solveXyCutLayout(
  spec: WireframeSpec,
  sceneRoots: SceneNode[]
): { layoutTree: LayoutNode; splitLines: SplitLine[] } {
  const splitLines: SplitLine[] = [];
  let nodeCounter = 0;

  function nextId(prefix: string): string {
    nodeCounter += 1;
    return `${prefix}-${nodeCounter}`;
  }

  function buildLeafFromScene(node: SceneNode, depth: number): LayoutNode {
    if (node.children.length > 0) {
      return buildContainerFromScene(node, depth);
    }
    const classes = quantizeTypographyClasses(node.primitive.kind, node.bounds.height);
    return {
      id: nextId('leaf'),
      bounds: { ...node.bounds },
      axis: 'leaf',
      paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
      gapPx: 0,
      primitive: node.primitive,
      children: [],
      tailwindClasses: classes
    };
  }

  function buildContainerFromScene(node: SceneNode, depth: number): LayoutNode {
    const padding = computePadding(node.bounds, node.children);
    const padClasses = quantizePaddingClasses(padding);
    const surfaceClasses = quantizeSurfaceClasses(
      node.primitive.kind,
      node.bounds.width,
      node.bounds.height
    );

    if (node.children.length === 0) {
      return {
        id: nextId('box'),
        bounds: { ...node.bounds },
        axis: 'leaf',
        paddingPx: padding,
        gapPx: 0,
        primitive: node.primitive,
        children: [],
        tailwindClasses: [...surfaceClasses, ...padClasses]
      };
    }

    const innerLayout = partitionSiblings(node.bounds, node.children, depth + 1, node.primitive);
    innerLayout.paddingPx = padding;
    innerLayout.primitive = node.primitive;
    innerLayout.bounds = { ...node.bounds };

    const merged = new Set<string>([...surfaceClasses, ...padClasses, ...innerLayout.tailwindClasses]);
    innerLayout.tailwindClasses = Array.from(merged);
    return innerLayout;
  }

  function partitionSiblings(
    containerBounds: BoundingBox,
    siblings: SceneNode[],
    depth: number,
    ownerPrimitive?: SceneNode['primitive']
  ): LayoutNode {
    if (siblings.length === 1) {
      const only = siblings[0];
      if (only.children.length > 0) {
        return buildContainerFromScene(only, depth);
      }
      const leaf = buildLeafFromScene(only, depth);
      if (!ownerPrimitive) {
        return leaf;
      }
      return {
        id: nextId('single'),
        bounds: { ...containerBounds },
        axis: 'y',
        paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
        gapPx: 0,
        children: [leaf],
        tailwindClasses: ['flex', 'flex-col']
      };
    }

    const gridMatch = detectGridLayout(siblings);
    if (gridMatch) {
      const gridChildren = gridMatch.ordered.map((item) => buildLeafFromScene(item, depth + 1));
      return {
        id: nextId('grid'),
        bounds: { ...containerBounds },
        axis: 'grid',
        paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
        gapPx: gridMatch.grid.colGapPx,
        gridSpec: gridMatch.grid,
        children: gridChildren,
        tailwindClasses: ['grid', gridMatch.grid.responsiveClass, gridMatch.grid.gapClass]
      };
    }

    const yGroups = splitAlongAxis(siblings, 'y');
    if (yGroups.length >= 2) {
      for (let i = 0; i < yGroups.length - 1; i += 1) {
        const cutY = Math.round((yGroups[i].end + yGroups[i + 1].start) / 2);
        splitLines.push({
          id: nextId('cut-h'),
          axis: 'horizontal',
          position: cutY,
          start: containerBounds.x,
          end: containerBounds.x + containerBounds.width,
          depth
        });
      }

      const gapPx = averageGroupGap(yGroups);
      const children = yGroups.map((group) => {
        if (group.nodes.length === 1) {
          return buildLeafFromScene(group.nodes[0], depth + 1);
        }
        const groupBounds = unionBoxes(group.nodes.map((n) => n.bounds));
        return partitionSiblings(groupBounds, group.nodes, depth + 1);
      });

      return {
        id: nextId('col'),
        bounds: { ...containerBounds },
        axis: 'y',
        paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
        gapPx,
        children,
        tailwindClasses: ['flex', 'flex-col', quantizeGapClass(gapPx)]
      };
    }

    const xGroups = splitAlongAxis(siblings, 'x');
    if (xGroups.length >= 2) {
      let maxGap = 0;
      let maxGapIdx = -1;
      for (let i = 0; i < xGroups.length - 1; i += 1) {
        const gap = xGroups[i + 1].start - xGroups[i].end;
        if (gap > maxGap) {
          maxGap = gap;
          maxGapIdx = i;
        }
      }

      const isWideHeaderSplit =
        containerBounds.width > 0 &&
        containerBounds.height <= 96 &&
        maxGap > containerBounds.width * 0.25 &&
        maxGapIdx >= 0;

      if (isWideHeaderSplit && xGroups.length > 2) {
        const leftNodes = xGroups.slice(0, maxGapIdx + 1).flatMap((g) => g.nodes);
        const rightNodes = xGroups.slice(maxGapIdx + 1).flatMap((g) => g.nodes);
        const cutX = Math.round((xGroups[maxGapIdx].end + xGroups[maxGapIdx + 1].start) / 2);
        splitLines.push({
          id: nextId('cut-v'),
          axis: 'vertical',
          position: cutX,
          start: containerBounds.y,
          end: containerBounds.y + containerBounds.height,
          depth
        });

        const leftChild =
          leftNodes.length === 1
            ? buildLeafFromScene(leftNodes[0], depth + 1)
            : partitionSiblings(unionBoxes(leftNodes.map((n) => n.bounds)), leftNodes, depth + 1);
        const rightChild =
          rightNodes.length === 1
            ? buildLeafFromScene(rightNodes[0], depth + 1)
            : partitionSiblings(unionBoxes(rightNodes.map((n) => n.bounds)), rightNodes, depth + 1);

        return {
          id: nextId('row'),
          bounds: { ...containerBounds },
          axis: 'x',
          justifyBetween: true,
          paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
          gapPx: Math.round(maxGap),
          children: [leftChild, rightChild],
          tailwindClasses: ['flex', 'flex-row', 'items-center', 'justify-between', 'gap-4']
        };
      }

      for (let i = 0; i < xGroups.length - 1; i += 1) {
        const cutX = Math.round((xGroups[i].end + xGroups[i + 1].start) / 2);
        splitLines.push({
          id: nextId('cut-v'),
          axis: 'vertical',
          position: cutX,
          start: containerBounds.y,
          end: containerBounds.y + containerBounds.height,
          depth
        });
      }

      const gapPx = averageGroupGap(xGroups);
      const justifyBetween =
        xGroups.length === 2 &&
        containerBounds.width > 0 &&
        maxGap > containerBounds.width * 0.25 &&
        containerBounds.height <= 96;

      const children = xGroups.map((group) => {
        if (group.nodes.length === 1) {
          return buildLeafFromScene(group.nodes[0], depth + 1);
        }
        const groupBounds = unionBoxes(group.nodes.map((n) => n.bounds));
        return partitionSiblings(groupBounds, group.nodes, depth + 1);
      });

      const classes = justifyBetween
        ? ['flex', 'flex-row', 'items-center', 'justify-between', quantizeGapClass(gapPx)]
        : ['flex', 'flex-row', 'items-start', quantizeGapClass(gapPx)];

      return {
        id: nextId('row'),
        bounds: { ...containerBounds },
        axis: 'x',
        justifyBetween,
        paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
        gapPx,
        children,
        tailwindClasses: classes
      };
    }

    const fallbackChildren = siblings.map((s) => buildLeafFromScene(s, depth + 1));
    return {
      id: nextId('stack'),
      bounds: { ...containerBounds },
      axis: 'stack',
      paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
      gapPx: 16,
      children: fallbackChildren,
      tailwindClasses: ['flex', 'flex-col', 'gap-4']
    };
  }

  const flowRoots = sceneRoots.filter((r) => !(r.primitive.kind === 'modal' && (r.primitive.zIndex ?? 0) > 0));
  const modalRoots = sceneRoots.filter((r) => r.primitive.kind === 'modal' && (r.primitive.zIndex ?? 0) > 0);

  const viewportBounds: BoundingBox = {
    x: 0,
    y: 0,
    width: spec.viewportWidth,
    height: spec.viewportHeight
  };

  const baseTree =
    flowRoots.length > 0
      ? partitionSiblings(viewportBounds, flowRoots, 0)
      : {
          id: nextId('root'),
          bounds: viewportBounds,
          axis: 'y' as const,
          paddingPx: { top: 0, right: 0, bottom: 0, left: 0 },
          gapPx: 16,
          children: [],
          tailwindClasses: ['flex', 'flex-col', 'gap-4']
        };

  for (const modal of modalRoots) {
    baseTree.children.push(buildContainerFromScene(modal, 1));
  }

  const maxW = quantizeMaxWidthClass(spec.viewportWidth);
  const rootClasses = new Set<string>(['min-h-screen', 'w-full', maxW, 'mx-auto', ...baseTree.tailwindClasses]);
  baseTree.tailwindClasses = Array.from(rootClasses);

  return { layoutTree: baseTree, splitLines };
}
