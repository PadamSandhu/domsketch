import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import { POST as compilePost } from '../src/app/api/compile/route';
import { GET as evaluateGet, POST as evaluatePost } from '../src/app/api/evaluate/route';
import {
  DELETE as sketchesDelete,
  GET as sketchesGet,
  POST as sketchesPost
} from '../src/app/api/sketches/route';
import { compileWireframe } from '../src/compiler';
import { SketchStore } from '../src/db/store';
import { auditAccessibility } from '../src/eval/a11y-audit';
import { evaluateCompilation, runBenchmarkSuite } from '../src/eval/benchmark';
import { computeIoU, matchBoundingBoxes } from '../src/eval/iou';
import { computeKendallTau } from '../src/eval/reading-order';
import { PRESET_WIREFRAMES, SAMPLE_WIREFRAME_SVG } from '../src/shared/presets';
import { ProjectedBox, SemanticNode, WireframePrimitive } from '../src/shared/types';

export const evalApiSuite = suite('evaluation metrics, SQLite store & Next.js APIs');

evalApiSuite.before(() => {
  process.env.DOMSKETCH_DB_PATH = ':memory:';
});

evalApiSuite('computes exact IoU for identical, disjoint, and overlapping boxes', () => {
  const a = { x: 0, y: 0, width: 100, height: 100 };
  assert.is(computeIoU(a, { x: 0, y: 0, width: 100, height: 100 }), 1);
  assert.is(computeIoU(a, { x: 200, y: 200, width: 100, height: 100 }), 0);
  const partial = computeIoU(a, { x: 50, y: 0, width: 100, height: 100 });
  assert.ok(Math.abs(partial - 1 / 3) < 0.0001);
});

evalApiSuite('matches boxes and identifies missing and hallucinated elements', () => {
  const targets: WireframePrimitive[] = [
    { id: 't1', kind: 'heading', x: 0, y: 0, width: 200, height: 32 },
    { id: 't2', kind: 'button', x: 0, y: 60, width: 120, height: 40 }
  ];
  const projected: ProjectedBox[] = [
    { id: 'p1', sourcePrimitiveId: 't1', role: 'h1', bounds: { x: 0, y: 0, width: 200, height: 32 } },
    { id: 'p-extra', role: 'div', bounds: { x: 500, y: 500, width: 80, height: 80 } }
  ];

  const res = matchBoundingBoxes(targets, projected, 0.1);
  assert.is(res.matchedCount, 1);
  assert.equal(res.missingElements, ['t2']);
  assert.equal(res.hallucinatedElements, ['p-extra']);
  assert.is(res.meanIoU, 0.5);
});

evalApiSuite('computes Kendall-Tau +1.0 for identical and -1.0 for reversed orders', () => {
  const base = ['a', 'b', 'c', 'd', 'e'];
  const identical = computeKendallTau(base, ['a', 'b', 'c', 'd', 'e']);
  assert.is(identical.kendallTau, 1);
  assert.is(identical.discordantPairs, 0);

  const reversed = computeKendallTau(base, ['e', 'd', 'c', 'b', 'a']);
  assert.is(reversed.kendallTau, -1);
  assert.is(reversed.concordantPairs, 0);
  assert.is(reversed.discordantPairs, 10);

  const partial = computeKendallTau(['a', 'b', 'c'], ['b', 'a', 'c']);
  assert.is(partial.concordantPairs, 2);
  assert.is(partial.discordantPairs, 1);
  assert.ok(Math.abs(partial.kendallTau - 1 / 3) < 0.001);
});

evalApiSuite('audits heading jumps, unlabeled controls, unnamed buttons, and duplicate main', () => {
  const badTree: SemanticNode = {
    id: 'root',
    layoutNodeId: 'l-root',
    role: 'div',
    bounds: { x: 0, y: 0, width: 1000, height: 800 },
    classes: [],
    children: [
      {
        id: 'm1',
        layoutNodeId: 'l-m1',
        role: 'main',
        bounds: { x: 0, y: 0, width: 500, height: 400 },
        classes: [],
        children: [
          { id: 'h1', layoutNodeId: 'l-h1', role: 'h1', text: 'Title', bounds: { x: 0, y: 0, width: 200, height: 32 }, classes: [], children: [] },
          { id: 'h3', layoutNodeId: 'l-h3', role: 'h3', text: 'Skipped', bounds: { x: 0, y: 40, width: 200, height: 24 }, classes: [], children: [] },
          { id: 'inp', layoutNodeId: 'l-inp', role: 'input', bounds: { x: 0, y: 80, width: 200, height: 40 }, classes: [], children: [] },
          { id: 'btn', layoutNodeId: 'l-btn', role: 'button', bounds: { x: 0, y: 140, width: 100, height: 40 }, classes: [], children: [] }
        ]
      },
      { id: 'm2', layoutNodeId: 'l-m2', role: 'main', bounds: { x: 500, y: 0, width: 500, height: 400 }, classes: [], children: [] }
    ]
  };

  const audit = auditAccessibility(badTree);
  assert.is(audit.passed, false);
  assert.is(audit.headingErrors, 1);
  assert.is(audit.missingInputLabels, 1);
  assert.is(audit.unnamedButtons, 1);
  assert.is(audit.landmarkIssues, 1);
  assert.ok(audit.score < 50);
});

evalApiSuite('achieves high IoU, Kendall-Tau, and 100% A11y score across built-in presets', () => {
  const summary = runBenchmarkSuite();
  assert.is(summary.totalCases, 4);
  assert.ok(summary.averageIoU >= 0.75);
  assert.ok(summary.averageKendallTau >= 0.9);
  assert.is(summary.averageA11yScore, 100);
});

evalApiSuite('evaluates compiled SVG wireframe with high IoU and perfect Kendall-Tau', () => {
  const compiled = compileWireframe(SAMPLE_WIREFRAME_SVG, { id: 'relay-svg', name: 'Relay Docs' });
  const report = evaluateCompilation(compiled.spec, compiled);
  assert.ok(report.iou.meanIoU >= 0.8);
  assert.is(report.readingOrder.kendallTau, 1);
  assert.is(report.a11y.score, 100);
});

evalApiSuite('SketchStore manages presets, CRUD lifecycle, and evaluation history in memory', async () => {
  const store = new SketchStore(':memory:');
  const initial = await store.listSketches();
  assert.ok(initial.length >= 4);

  const customSpec = PRESET_WIREFRAMES[0];
  const saved = await store.saveSketch({
    id: 'custom-checkout',
    name: 'Custom Checkout',
    description: 'Test record',
    sourceType: 'json',
    spec: customSpec
  });
  assert.is(saved.id, 'custom-checkout');

  const fetched = await store.getSketch('custom-checkout');
  assert.ok(fetched !== null);
  assert.is(fetched!.name, 'Custom Checkout');

  const compiled = compileWireframe(customSpec);
  const report = evaluateCompilation(customSpec, compiled);
  report.sketchId = 'custom-checkout';
  await store.saveEvaluation(report);

  const evals = await store.listEvaluations('custom-checkout');
  assert.is(evals.length, 1);
  assert.ok(evals[0].overallScore > 70);

  assert.is(await store.deleteSketch('custom-checkout'), true);
  assert.is(await store.getSketch('custom-checkout'), null);
  store.close();
});

evalApiSuite('POST /api/compile compiles JSON and SVG payloads and rejects invalid payloads', async () => {
  const jsonReq = new Request('http://localhost:3000/api/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spec: PRESET_WIREFRAMES[1] })
  });
  const jsonRes = await compilePost(jsonReq);
  assert.is(jsonRes.status, 200);
  const jsonData = await jsonRes.json();
  assert.ok(jsonData.compiled.tsx.code.includes('TelemetryKPIDashboard'));
  assert.ok(jsonData.evaluation.overallScore > 70);

  const svgReq = new Request('http://localhost:3000/api/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ svg: SAMPLE_WIREFRAME_SVG, name: 'Relay Docs' })
  });
  const svgRes = await compilePost(svgReq);
  assert.is(svgRes.status, 200);
  const svgData = await svgRes.json();
  assert.is(svgData.compiled.tsx.componentName, 'RelayDocs');

  const badReq = new Request('http://localhost:3000/api/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spec: { id: '', primitives: [] } })
  });
  const badRes = await compilePost(badReq);
  assert.is(badRes.status, 400);
});

evalApiSuite('GET and POST /api/evaluate return benchmark summary and evaluation reports', async () => {
  const getRes = await evaluateGet();
  assert.is(getRes.status, 200);
  const getData = await getRes.json();
  assert.is(getData.summary.totalCases, 4);

  const postReq = new Request('http://localhost:3000/api/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ spec: PRESET_WIREFRAMES[3] })
  });
  const postRes = await evaluatePost(postReq);
  assert.is(postRes.status, 200);
  const postData = await postRes.json();
  assert.ok(postData.report.iou.meanIoU > 0.7);
});

evalApiSuite('GET, POST, and DELETE /api/sketches round-trip and handle 404 cases', async () => {
  const createReq = new Request('http://localhost:3000/api/sketches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 'api-test-sketch',
      name: 'API Test Sketch',
      sourceType: 'svg',
      rawSvg: SAMPLE_WIREFRAME_SVG
    })
  });
  const createRes = await sketchesPost(createReq);
  assert.is(createRes.status, 201);

  const listRes = await sketchesGet(new Request('http://localhost:3000/api/sketches'));
  assert.is(listRes.status, 200);
  const listData = await listRes.json();
  assert.ok(listData.sketches.some((s: { id: string }) => s.id === 'api-test-sketch'));

  const foundRes = await sketchesGet(
    new Request('http://localhost:3000/api/sketches?id=checkout-flow')
  );
  assert.is(foundRes.status, 200);
  const foundData = await foundRes.json();
  assert.is(foundData.sketch.id, 'checkout-flow');

  const missingRes = await sketchesGet(
    new Request('http://localhost:3000/api/sketches?id=missing-sketch-id')
  );
  assert.is(missingRes.status, 404);

  const evalMissingRes = await evaluatePost(
    new Request('http://localhost:3000/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sketchId: 'missing-sketch-id' })
    })
  );
  assert.is(evalMissingRes.status, 404);

  const delRes = await sketchesDelete(
    new Request('http://localhost:3000/api/sketches?id=api-test-sketch', { method: 'DELETE' })
  );
  assert.is(delRes.status, 200);
});
