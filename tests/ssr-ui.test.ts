import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import BenchmarksPage from '../src/app/benchmarks/page';
import { compileWireframe } from '../src/compiler';
import { CodeOutputPanel } from '../src/components/CodeOutputPanel';
import { FidelityScorecard } from '../src/components/FidelityScorecard';
import { LayoutTreeInspector } from '../src/components/LayoutTreeInspector';
import { StudioWorkspace } from '../src/components/StudioWorkspace';
import { WireframeCanvasSvg } from '../src/components/WireframeCanvasSvg';
import { evaluateCompilation } from '../src/eval/benchmark';
import { PRESET_WIREFRAMES } from '../src/shared/presets';

export const ssrUiSuite = suite('ReactDOMServer SSR component tests');

ssrUiSuite('renders WireframeCanvasSvg with primitives, XY-cut split lines, and projected overlays', () => {
  const spec = PRESET_WIREFRAMES[0];
  const compiled = compileWireframe(spec);
  const html = ReactDOMServer.renderToString(
    React.createElement(WireframeCanvasSvg, {
      spec,
      splitLines: compiled.splitLines,
      projectedBoxes: compiled.projectedBoxes,
      showSplitLines: true,
      showProjected: true
    })
  );

  assert.ok(html.includes('<svg'));
  assert.ok(html.includes('Northstar Store'));
  assert.ok(html.includes('stroke="#f472b6"'));
  assert.ok(html.includes('stroke="#22d3ee"'));
});

ssrUiSuite('renders LayoutTreeInspector, CodeOutputPanel, and FidelityScorecard', () => {
  const spec = PRESET_WIREFRAMES[1];
  const compiled = compileWireframe(spec);
  const report = evaluateCompilation(spec, compiled);

  const astHtml = ReactDOMServer.renderToString(
    React.createElement(LayoutTreeInspector, {
      layoutTree: compiled.layoutTree,
      semanticTree: compiled.semanticTree,
      a11yAnnotations: compiled.a11yAnnotations
    })
  );
  assert.ok(astHtml.includes('Semantic Layout AST'));
  assert.ok(astHtml.includes('&lt;aside&gt;'));
  assert.ok(astHtml.includes('grid 4x1'));

  const codeHtml = ReactDOMServer.renderToString(
    React.createElement(CodeOutputPanel, {
      tsx: compiled.tsx,
      a11yAnnotations: compiled.a11yAnnotations
    })
  );
  assert.ok(codeHtml.includes(`${compiled.tsx.componentName}.tsx`));
  assert.ok(codeHtml.includes('Telemetry Core'));

  const scoreHtml = ReactDOMServer.renderToString(
    React.createElement(FidelityScorecard, { report })
  );
  assert.ok(scoreHtml.includes('Mean Box IoU'));
  assert.ok(scoreHtml.includes('Kendall-Tau Order'));
  assert.ok(scoreHtml.includes('100'));
});

ssrUiSuite('renders StudioWorkspace and BenchmarksPage cleanly via SSR', () => {
  const spec = PRESET_WIREFRAMES[0];
  const compiled = compileWireframe(spec);
  const report = evaluateCompilation(spec, compiled);

  const studioHtml = ReactDOMServer.renderToString(
    React.createElement(StudioWorkspace, {
      presets: PRESET_WIREFRAMES,
      initialCompiled: compiled,
      initialReport: report
    })
  );
  assert.ok(studioHtml.includes('Spatial Wireframe Canvas'));
  assert.ok(studioHtml.includes('Generated TSX'));
  assert.ok(studioHtml.includes('Checkout &amp; Payment Flow'));

  const benchHtml = ReactDOMServer.renderToString(React.createElement(BenchmarksPage));
  assert.ok(benchHtml.includes('DOMSketch Benchmark Suite'));
  assert.ok(benchHtml.includes('Telemetry KPI Dashboard'));
  assert.ok(benchHtml.includes('Engineering Sprint Board'));
});
