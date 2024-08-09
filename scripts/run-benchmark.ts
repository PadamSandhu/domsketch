import { compileWireframe } from '../src/compiler';
import { evaluateCompilation, runBenchmarkSuite } from '../src/eval/benchmark';
import { SAMPLE_WIREFRAME_SVG } from '../src/shared/presets';

function main(): void {
  const summary = runBenchmarkSuite();
  const svgCompiled = compileWireframe(SAMPLE_WIREFRAME_SVG, {
    id: 'relay-docs-svg',
    name: 'Relay Docs'
  });
  const svgReport = evaluateCompilation(svgCompiled.spec, svgCompiled);

  console.log('=== DOMSketch Spatial Wireframe Benchmark ===');
  for (const item of summary.cases) {
    console.log(
      `${item.id.padEnd(20)} | prims=${String(item.primitiveCount).padStart(2)} | grids=${item.gridCount} | IoU=${item.meanIoU.toFixed(3)} | err=${item.alignmentErrorPx.toFixed(1)}px | tau=${item.kendallTau.toFixed(3)} | a11y=${item.a11yScore} | score=${item.overallScore.toFixed(1)}`
    );
  }
  console.log(
    `svg-relay-docs       | prims=${String(svgCompiled.spec.primitives.length).padStart(2)} | IoU=${svgReport.iou.meanIoU.toFixed(3)} | tau=${svgReport.readingOrder.kendallTau.toFixed(3)} | a11y=${svgReport.a11y.score}`
  );
  console.log(
    `AVERAGE              | IoU=${summary.averageIoU.toFixed(3)} | err=${summary.averageAlignmentErrorPx.toFixed(1)}px | tau=${summary.averageKendallTau.toFixed(3)} | a11y=${summary.averageA11yScore.toFixed(1)} | overall=${summary.averageOverallScore.toFixed(1)}`
  );
}

main();
