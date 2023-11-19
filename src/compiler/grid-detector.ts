import { GridTrackSpec, SceneNode } from '../shared/types';
import { quantizeGapClass } from './tokens';

interface RowBand {
  yMin: number;
  yMax: number;
  items: SceneNode[];
}

function clusterRows(nodes: SceneNode[], tolerancePx = 18): RowBand[] {
  const sorted = [...nodes].sort((a, b) => a.bounds.y - b.bounds.y || a.bounds.x - b.bounds.x);
  const rows: RowBand[] = [];

  for (const node of sorted) {
    const top = node.bounds.y;
    const bottom = node.bounds.y + node.bounds.height;
    let matchedRow: RowBand | null = null;
    for (const row of rows) {
      if (Math.abs(top - row.yMin) <= tolerancePx) {
        matchedRow = row;
        break;
      }
    }
    if (matchedRow) {
      matchedRow.items.push(node);
      matchedRow.yMin = Math.min(matchedRow.yMin, top);
      matchedRow.yMax = Math.max(matchedRow.yMax, bottom);
    } else {
      rows.push({
        yMin: top,
        yMax: bottom,
        items: [node]
      });
    }
  }

  for (const row of rows) {
    row.items.sort((a, b) => a.bounds.x - b.bounds.x);
  }
  return rows;
}

function responsiveGridClass(columns: number): string {
  if (columns === 2) {
    return 'grid-cols-1 md:grid-cols-2';
  }
  if (columns === 3) {
    return 'grid-cols-1 md:grid-cols-3';
  }
  if (columns === 4) {
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  }
  if (columns >= 5) {
    return `grid-cols-2 md:grid-cols-${Math.min(columns, 6)}`;
  }
  return 'grid-cols-1';
}

export function detectGridLayout(nodes: SceneNode[]): { grid: GridTrackSpec; ordered: SceneNode[] } | null {
  if (nodes.length < 2) {
    return null;
  }

  const allBoxLike = nodes.every((n) => n.primitive.kind === 'box' || n.primitive.kind === 'image');
  if (!allBoxLike) {
    return null;
  }

  const rows = clusterRows(nodes);
  if (rows.length === 0) {
    return null;
  }

  const colCount = rows[0].items.length;
  if (colCount < 2 || colCount > 6) {
    return null;
  }

  for (let r = 0; r < rows.length; r += 1) {
    const expected = rows[r].items.length;
    if (r < rows.length - 1 && expected !== colCount) {
      return null;
    }
    if (r === rows.length - 1 && (expected < 1 || expected > colCount)) {
      return null;
    }
  }

  const widths = nodes.map((n) => n.bounds.width);
  const heights = nodes.map((n) => n.bounds.height);
  const minW = Math.min(...widths);
  const maxW = Math.max(...widths);
  const minH = Math.min(...heights);
  const maxH = Math.max(...heights);

  if (minW <= 0 || minH <= 0) {
    return null;
  }
  if (maxW / minW > 1.25 || maxH / minH > 1.35) {
    return null;
  }

  const anchorRow = rows[0].items;
  const colTrackStarts = anchorRow.map((item) => item.bounds.x);
  for (let r = 1; r < rows.length; r += 1) {
    for (let c = 0; c < rows[r].items.length; c += 1) {
      if (Math.abs(rows[r].items[c].bounds.x - colTrackStarts[c]) > 20) {
        return null;
      }
    }
  }

  const colGaps: number[] = [];
  for (const row of rows) {
    for (let c = 0; c < row.items.length - 1; c += 1) {
      const gap = row.items[c + 1].bounds.x - (row.items[c].bounds.x + row.items[c].bounds.width);
      if (gap < -4) {
        return null;
      }
      colGaps.push(Math.max(0, gap));
    }
  }

  if (colGaps.length > 1) {
    const minGap = Math.min(...colGaps);
    const maxGap = Math.max(...colGaps);
    if (maxGap - minGap > 18) {
      return null;
    }
  }

  const rowGaps: number[] = [];
  for (let r = 0; r < rows.length - 1; r += 1) {
    const gap = rows[r + 1].yMin - rows[r].yMax;
    if (gap < -4) {
      return null;
    }
    rowGaps.push(Math.max(0, gap));
  }

  const avgColGap = colGaps.length > 0 ? colGaps.reduce((acc, v) => acc + v, 0) / colGaps.length : 16;
  const avgRowGap = rowGaps.length > 0 ? rowGaps.reduce((acc, v) => acc + v, 0) / rowGaps.length : avgColGap;

  const colGapClass = quantizeGapClass(avgColGap, 'x');
  const rowGapClass = quantizeGapClass(avgRowGap, 'y');
  const unifiedGap = Math.abs(avgColGap - avgRowGap) <= 6 ? quantizeGapClass((avgColGap + avgRowGap) / 2) : `${colGapClass} ${rowGapClass}`;

  const ordered: SceneNode[] = [];
  for (const row of rows) {
    for (const item of row.items) {
      ordered.push(item);
    }
  }

  return {
    grid: {
      columns: colCount,
      rows: rows.length,
      colGapPx: Math.round(avgColGap),
      rowGapPx: Math.round(avgRowGap),
      colWidths: anchorRow.map((item) => Math.round(item.bounds.width)),
      responsiveClass: responsiveGridClass(colCount),
      gapClass: unifiedGap
    },
    ordered
  };
}
