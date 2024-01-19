import { BoundingBox, LayoutNode, ProjectedBox, SemanticNode } from '../shared/types';
import { spacingTokenToPx } from '../compiler/tokens';

function extractPaddingFromClasses(classes: string[], fallback: LayoutNode['paddingPx']): {
  top: number;
  right: number;
  bottom: number;
  left: number;
} {
  let left = fallback.left;
  let right = fallback.right;
  let top = fallback.top;
  let bottom = fallback.bottom;

  for (const cls of classes) {
    if (cls.startsWith('p-')) {
      const px = spacingTokenToPx(cls);
      if (px !== null) {
        left = px;
        right = px;
        top = px;
        bottom = px;
      }
    } else if (cls.startsWith('px-')) {
      const px = spacingTokenToPx(cls);
      if (px !== null) {
        left = px;
        right = px;
      }
    } else if (cls.startsWith('py-')) {
      const px = spacingTokenToPx(cls);
      if (px !== null) {
        top = px;
        bottom = px;
      }
    }
  }

  return { top, right, bottom, left };
}

function extractGapFromClasses(classes: string[], fallbackGap: number): { colGap: number; rowGap: number } {
  let colGap = fallbackGap;
  let rowGap = fallbackGap;
  for (const cls of classes) {
    if (cls.startsWith('gap-x-')) {
      const px = spacingTokenToPx(cls);
      if (px !== null) {
        colGap = px;
      }
    } else if (cls.startsWith('gap-y-')) {
      const px = spacingTokenToPx(cls);
      if (px !== null) {
        rowGap = px;
      }
    } else if (cls.startsWith('gap-')) {
      const px = spacingTokenToPx(cls);
      if (px !== null) {
        colGap = px;
        rowGap = px;
      }
    }
  }
  return { colGap, rowGap };
}

function buildRoleMap(semanticTree: SemanticNode): Map<string, SemanticNode> {
  const map = new Map<string, SemanticNode>();
  function walk(node: SemanticNode): void {
    map.set(node.layoutNodeId, node);
    if (node.sourcePrimitiveId) {
      map.set(`prim:${node.sourcePrimitiveId}`, node);
    }
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(semanticTree);
  return map;
}

export function projectLayoutBoxes(
  layoutTree: LayoutNode,
  semanticTree: SemanticNode
): ProjectedBox[] {
  const roleMap = buildRoleMap(semanticTree);
  const projected: ProjectedBox[] = [];
  let boxCounter = 0;

  function recordPrimitiveBox(node: LayoutNode, box: BoundingBox): void {
    if (!node.primitive) {
      return;
    }
    boxCounter += 1;
    const sem = roleMap.get(`prim:${node.primitive.id}`) ?? roleMap.get(node.id);
    projected.push({
      id: `proj-${boxCounter}`,
      sourcePrimitiveId: node.primitive.id,
      role: sem ? sem.role : 'div',
      bounds: {
        x: Math.round(box.x),
        y: Math.round(box.y),
        width: Math.max(1, Math.round(box.width)),
        height: Math.max(1, Math.round(box.height))
      },
      label: node.primitive.label || node.primitive.placeholder
    });
  }

  function simulateNode(node: LayoutNode, originX: number, originY: number, isRoot: boolean): void {
    const activeBounds: BoundingBox = isRoot
      ? { ...node.bounds }
      : {
          x: originX,
          y: originY,
          width: node.bounds.width,
          height: node.bounds.height
        };

    if (node.primitive) {
      recordPrimitiveBox(node, activeBounds);
    }

    if (node.children.length === 0) {
      return;
    }

    const pad = node.primitive
      ? extractPaddingFromClasses(node.tailwindClasses, node.paddingPx)
      : { top: 0, right: 0, bottom: 0, left: 0 };
    const { colGap, rowGap } = extractGapFromClasses(node.tailwindClasses, node.gapPx);
    const innerX = activeBounds.x + pad.left;
    const innerY = activeBounds.y + pad.top;
    const innerWidth = Math.max(1, activeBounds.width - pad.left - pad.right);
    const shiftX = activeBounds.x - node.bounds.x;
    const shiftY = activeBounds.y - node.bounds.y;

    if (node.axis === 'grid' && node.gridSpec) {
      const cols = node.gridSpec.columns;
      const colWidth = Math.max(24, (innerWidth - (cols - 1) * colGap) / cols);
      let currentRowY = innerY;
      let rowMaxH = 0;

      for (let i = 0; i < node.children.length; i += 1) {
        const child = node.children[i];
        const colIdx = i % cols;
        if (i > 0 && colIdx === 0) {
          currentRowY += rowMaxH + rowGap;
          rowMaxH = 0;
        }
        const cellX = innerX + colIdx * (colWidth + colGap);
        const childW = Math.min(child.bounds.width, colWidth);
        const adjustedChild: LayoutNode = {
          ...child,
          bounds: {
            x: cellX,
            y: currentRowY,
            width: Math.abs(child.bounds.width - colWidth) <= 16 ? colWidth : childW,
            height: child.bounds.height
          }
        };
        simulateNode(adjustedChild, cellX, currentRowY, false);
        rowMaxH = Math.max(rowMaxH, child.bounds.height);
      }
      return;
    }

    if (node.axis === 'x') {
      if (node.justifyBetween && node.children.length === 2) {
        const first = node.children[0];
        const second = node.children[1];
        const firstX = innerX;
        const secondX = Math.max(
          firstX + first.bounds.width + colGap,
          innerX + innerWidth - second.bounds.width
        );
        const firstY = isRoot ? first.bounds.y : Math.max(innerY, first.bounds.y + shiftY);
        const secondY = isRoot ? second.bounds.y : Math.max(innerY, second.bounds.y + shiftY);
        simulateNode(first, firstX, firstY, false);
        simulateNode(second, secondX, secondY, false);
        return;
      }

      let cursorX = isRoot ? node.children[0].bounds.x : innerX;
      for (const child of node.children) {
        const childY = isRoot ? child.bounds.y : Math.max(innerY, child.bounds.y + shiftY);
        simulateNode(child, cursorX, childY, false);
        cursorX += child.bounds.width + colGap;
      }
      return;
    }

    let cursorY = isRoot ? node.children[0].bounds.y : innerY;
    for (const child of node.children) {
      if (child.primitive && child.primitive.kind === 'modal' && (child.primitive.zIndex ?? 0) > 0) {
        simulateNode(child, child.bounds.x, child.bounds.y, true);
        continue;
      }
      const childX = isRoot
        ? child.bounds.x
        : Math.max(innerX, child.bounds.x + shiftX);
      simulateNode(child, childX, cursorY, false);
      cursorY += child.bounds.height + rowGap;
    }
  }

  simulateNode(layoutTree, layoutTree.bounds.x, layoutTree.bounds.y, true);
  return projected;
}
