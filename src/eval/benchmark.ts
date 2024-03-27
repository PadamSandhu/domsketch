import { compileWireframe } from '../compiler';
import { PRESET_WIREFRAMES } from '../shared/presets';
import {
  BenchmarkCaseResult,
  BenchmarkSummary,
  CompiledOutput,
  EvaluationReport,
  LayoutNode,
  WireframeSpec
} from '../shared/types';
import { auditAccessibility } from './a11y-audit';
import { matchBoundingBoxes } from './iou';
import { evaluateReadingOrder } from './reading-order';

function countGridNodes(node: LayoutNode): number {
  let count = node.axis === 'grid' ? 1 : 0;
  for (const child of node.children) {
    count += countGridNodes(child);
  }
  return count;
}

export function evaluateCompilation(
  spec: WireframeSpec,
  compiled: CompiledOutput
): EvaluationReport {
  const iou = matchBoundingBoxes(spec.primitives, compiled.projectedBoxes);
  const readingOrder = evaluateReadingOrder(
    spec.primitives,
    compiled.semanticTree,
    spec.viewportWidth,
    spec.viewportHeight
  );
  const a11y = auditAccessibility(compiled.semanticTree);

  const tauNormalized = ((readingOrder.kendallTau + 1) / 2) * 100;
  const overallScore = Number(
    (iou.meanIoU * 100 * 0.45 + tauNormalized * 0.3 + a11y.score * 0.25).toFixed(2)
  );

  return {
    sketchId: spec.id,
    sketchName: spec.name,
    iou,
    readingOrder,
    a11y,
    overallScore,
    evaluatedAt: new Date().toISOString()
  };
}

export function runBenchmarkSuite(specs: WireframeSpec[] = PRESET_WIREFRAMES): BenchmarkSummary {
  const cases: BenchmarkCaseResult[] = [];

  for (const spec of specs) {
    const start = Date.now();
    const compiled = compileWireframe(spec);
    const report = evaluateCompilation(spec, compiled);
    const compileMs = Math.max(1, Date.now() - start);

    cases.push({
      id: spec.id,
      name: spec.name,
      primitiveCount: spec.primitives.length,
      gridCount: countGridNodes(compiled.layoutTree),
      meanIoU: report.iou.meanIoU,
      alignmentErrorPx: report.iou.alignmentErrorPx,
      kendallTau: report.readingOrder.kendallTau,
      a11yScore: report.a11y.score,
      overallScore: report.overallScore,
      tsxLineCount: compiled.tsx.lineCount,
      compileMs
    });
  }

  const totalCases = cases.length;
  const avg = (getter: (c: BenchmarkCaseResult) => number): number => {
    if (totalCases === 0) {
      return 0;
    }
    return Number((cases.reduce((acc, c) => acc + getter(c), 0) / totalCases).toFixed(4));
  };

  return {
    totalCases,
    averageIoU: avg((c) => c.meanIoU),
    averageAlignmentErrorPx: Number(avg((c) => c.alignmentErrorPx).toFixed(2)),
    averageKendallTau: avg((c) => c.kendallTau),
    averageA11yScore: Number(avg((c) => c.a11yScore).toFixed(2)),
    averageOverallScore: Number(avg((c) => c.overallScore).toFixed(2)),
    cases
  };
}
