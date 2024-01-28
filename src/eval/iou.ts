import {
  BoundingBox,
  BoxMatch,
  IoUResult,
  ProjectedBox,
  WireframePrimitive
} from '../shared/types';
import { boxArea, boxCenter, intersectionArea } from '../compiler/scene';

export function computeIoU(a: BoundingBox, b: BoundingBox): number {
  const inter = intersectionArea(a, b);
  if (inter <= 0) {
    return 0;
  }
  const union = boxArea(a) + boxArea(b) - inter;
  if (union <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, inter / union));
}

export function computeCenterError(a: BoundingBox, b: BoundingBox): number {
  const ca = boxCenter(a);
  const cb = boxCenter(b);
  return Math.hypot(ca.x - cb.x, ca.y - cb.y);
}

interface CandidatePair {
  targetIdx: number;
  projIdx: number;
  iou: number;
  centerError: number;
  score: number;
}

export function matchBoundingBoxes(
  targets: WireframePrimitive[],
  projected: ProjectedBox[],
  minMatchIoU = 0.05
): IoUResult {
  if (targets.length === 0) {
    return {
      meanIoU: 1,
      medianIoU: 1,
      minIoU: 1,
      alignmentErrorPx: 0,
      matchedCount: 0,
      missingElements: [],
      hallucinatedElements: projected.map((p) => p.id),
      matches: []
    };
  }

  const pairs: CandidatePair[] = [];
  for (let t = 0; t < targets.length; t += 1) {
    for (let p = 0; p < projected.length; p += 1) {
      const iou = computeIoU(targets[t], projected[p].bounds);
      const centerError = computeCenterError(targets[t], projected[p].bounds);
      const idBonus = projected[p].sourcePrimitiveId === targets[t].id ? 0.02 : 0;
      const distBonus = 1 / (1 + centerError);
      pairs.push({
        targetIdx: t,
        projIdx: p,
        iou,
        centerError,
        score: iou + idBonus + distBonus * 0.001
      });
    }
  }

  pairs.sort((a, b) => b.score - a.score);

  const assignedTargets = new Map<number, CandidatePair>();
  const usedProj = new Set<number>();

  for (const pair of pairs) {
    if (assignedTargets.has(pair.targetIdx) || usedProj.has(pair.projIdx)) {
      continue;
    }
    if (pair.iou >= minMatchIoU) {
      assignedTargets.set(pair.targetIdx, pair);
      usedProj.add(pair.projIdx);
    }
  }

  const matches: BoxMatch[] = [];
  const missingElements: string[] = [];
  const iouValues: number[] = [];
  const centerErrors: number[] = [];

  for (let t = 0; t < targets.length; t += 1) {
    const target = targets[t];
    const assigned = assignedTargets.get(t);
    if (assigned) {
      const proj = projected[assigned.projIdx];
      iouValues.push(assigned.iou);
      centerErrors.push(assigned.centerError);
      matches.push({
        targetId: target.id,
        projectedId: proj.id,
        targetKind: target.kind,
        targetLabel: target.label || target.placeholder,
        iou: Number(assigned.iou.toFixed(4)),
        centerErrorPx: Number(assigned.centerError.toFixed(2)),
        matched: true
      });
    } else {
      iouValues.push(0);
      missingElements.push(target.id);
      matches.push({
        targetId: target.id,
        projectedId: null,
        targetKind: target.kind,
        targetLabel: target.label || target.placeholder,
        iou: 0,
        centerErrorPx: 0,
        matched: false
      });
    }
  }

  const hallucinatedElements: string[] = [];
  for (let p = 0; p < projected.length; p += 1) {
    if (!usedProj.has(p)) {
      hallucinatedElements.push(projected[p].id);
    }
  }

  const sortedIous = [...iouValues].sort((a, b) => a - b);
  const mid = Math.floor(sortedIous.length / 2);
  const medianIoU =
    sortedIous.length % 2 === 0
      ? (sortedIous[mid - 1] + sortedIous[mid]) / 2
      : sortedIous[mid];
  const meanIoU = iouValues.reduce((acc, v) => acc + v, 0) / iouValues.length;
  const minIoU = sortedIous[0] ?? 0;
  const alignmentErrorPx =
    centerErrors.length > 0
      ? centerErrors.reduce((acc, v) => acc + v, 0) / centerErrors.length
      : 0;

  return {
    meanIoU: Number(meanIoU.toFixed(4)),
    medianIoU: Number(medianIoU.toFixed(4)),
    minIoU: Number(minIoU.toFixed(4)),
    alignmentErrorPx: Number(alignmentErrorPx.toFixed(2)),
    matchedCount: assignedTargets.size,
    missingElements,
    hallucinatedElements,
    matches
  };
}
