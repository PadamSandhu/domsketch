import { suite } from 'uvu';
import * as assert from 'uvu/assert';
import {
  buildSceneGraph,
  compileWireframe,
  detectGridLayout,
  parseSvgWireframe,
  quantizeGapClass,
  quantizeMaxWidthClass,
  quantizeSpacingToken,
  solveXyCutLayout
} from '../src/compiler';
import { PRESET_WIREFRAMES, SAMPLE_WIREFRAME_SVG } from '../src/shared/presets';
import { SceneNode, WireframeSpec } from '../src/shared/types';

export const compilerLayoutSuite = suite('xy-cut, grid detection & svg parser');

compilerLayoutSuite('builds containment hierarchy and isolates z-layered modal', () => {
  const settingsSpec = PRESET_WIREFRAMES.find((p) => p.id === 'workspace-settings')!;
  const roots = buildSceneGraph(settingsSpec);

  const rootIds = roots.map((r) => r.id);
  assert.ok(rootIds.includes('ws-hdr'));
  assert.ok(rootIds.includes('ws-rail'));
  assert.ok(rootIds.includes('ws-main'));
  assert.ok(rootIds.includes('ws-modal'));

  const modalNode = roots.find((r) => r.id === 'ws-modal')!;
  assert.is(modalNode.children.length, 4);
  assert.ok(modalNode.children.some((c) => c.id === 'ws-modal-ok'));
});

compilerLayoutSuite('partitions nested rows and columns with justify-between header', () => {
  const checkoutSpec = PRESET_WIREFRAMES.find((p) => p.id === 'checkout-flow')!;
  const roots = buildSceneGraph(checkoutSpec);
  const { layoutTree, splitLines } = solveXyCutLayout(checkoutSpec, roots);

  assert.is(layoutTree.axis, 'y');
  assert.ok(splitLines.some((line) => line.axis === 'horizontal'));
  assert.ok(splitLines.some((line) => line.axis === 'vertical'));

  const headerLayout = layoutTree.children[0];
  assert.is(headerLayout.axis, 'x');
  assert.is(headerLayout.justifyBetween, true);
  assert.ok(headerLayout.tailwindClasses.includes('justify-between'));

  const mainLayout = layoutTree.children[1];
  assert.is(mainLayout.axis, 'x');
  assert.is(mainLayout.children.length, 2);
});

compilerLayoutSuite('detects 3-column, 4-column, and 2x2 responsive CSS grids', () => {
  const kpiSpec = PRESET_WIREFRAMES.find((p) => p.id === 'analytics-kpi')!;
  const roots = buildSceneGraph(kpiSpec);
  const dashMain = roots.find((r) => r.id === 'dash-main')!;
  const kpiNodes = dashMain.children.filter((c) => c.id.startsWith('kpi-'));

  const detected = detectGridLayout(kpiNodes);
  assert.ok(detected !== null);
  assert.is(detected!.grid.columns, 4);
  assert.is(detected!.grid.rows, 1);
  assert.is(detected!.grid.responsiveClass, 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4');

  const kanbanSpec = PRESET_WIREFRAMES.find((p) => p.id === 'sprint-kanban')!;
  const kanbanCompiled = compileWireframe(kanbanSpec);
  assert.ok(kanbanCompiled.tsx.code.includes('grid-cols-1 md:grid-cols-3'));

  const twoByTwo: SceneNode[] = [0, 1, 2, 3].map((i) => ({
    id: `c-${i}`,
    primitive: {
      id: `c-${i}`,
      kind: 'box',
      x: (i % 2) * 320,
      y: Math.floor(i / 2) * 200,
      width: 300,
      height: 180
    },
    bounds: {
      x: (i % 2) * 320,
      y: Math.floor(i / 2) * 200,
      width: 300,
      height: 180
    },
    children: [],
    depth: 0
  }));

  const grid2x2 = detectGridLayout(twoByTwo);
  assert.ok(grid2x2 !== null);
  assert.is(grid2x2!.grid.columns, 2);
  assert.is(grid2x2!.grid.rows, 2);
  assert.is(grid2x2!.grid.responsiveClass, 'grid-cols-1 md:grid-cols-2');
});

compilerLayoutSuite('does not classify unequal side-by-side panels as uniform grid', () => {
  const unequalSpec: WireframeSpec = {
    id: 'unequal',
    name: 'Unequal Panels',
    viewportWidth: 1000,
    viewportHeight: 600,
    primitives: [
      { id: 'left', kind: 'box', x: 0, y: 0, width: 680, height: 400 },
      { id: 'right', kind: 'box', x: 704, y: 0, width: 296, height: 400 }
    ]
  };
  const roots = buildSceneGraph(unequalSpec);
  assert.is(detectGridLayout(roots), null);
  const { layoutTree } = solveXyCutLayout(unequalSpec, roots);
  assert.is(layoutTree.axis, 'x');
});

compilerLayoutSuite('quantizes pixel spacing and viewport max-width onto Tailwind scale', () => {
  assert.is(quantizeSpacingToken(15).token, '4');
  assert.is(quantizeSpacingToken(25).token, '6');
  assert.is(quantizeGapClass(18), 'gap-4');
  assert.is(quantizeMaxWidthClass(1280), 'max-w-7xl');
  assert.is(quantizeMaxWidthClass(896), 'max-w-4xl');
});

compilerLayoutSuite('parses SAMPLE_WIREFRAME_SVG and compiles 3-column feature grid', () => {
  const spec = parseSvgWireframe(SAMPLE_WIREFRAME_SVG, {
    id: 'relay-docs',
    name: 'Relay Docs'
  });

  assert.is(spec.viewportWidth, 960);
  assert.is(spec.viewportHeight, 640);
  assert.ok(spec.primitives.length >= 10);

  const compiled = compileWireframe(spec);
  assert.ok(compiled.tsx.code.includes('grid-cols-1 md:grid-cols-3'));
  assert.ok(compiled.tsx.code.includes('<header'));
  assert.ok(compiled.tsx.code.includes('Relay Docs'));
});

compilerLayoutSuite('infers avatar, divider, badge, input, and button kinds from plain SVG', () => {
  const rawSvg = `<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
    <circle cx="40" cy="40" r="18" />
    <line x1="20" y1="80" x2="780" y2="80" />
    <rect x="20" y="110" width="96" height="24" rx="12" />
    <text x="32" y="126">Active</text>
    <rect x="20" y="160" width="320" height="40" rx="6" />
    <rect x="20" y="220" width="140" height="38" rx="6" fill="#0f172a" />
    <text x="48" y="244">Submit</text>
  </svg>`;

  const spec = parseSvgWireframe(rawSvg);
  const kinds = spec.primitives.map((p) => p.kind);

  assert.ok(kinds.includes('avatar'));
  assert.ok(kinds.includes('divider'));
  assert.ok(kinds.includes('badge'));
  assert.ok(kinds.includes('input'));
  assert.ok(kinds.includes('button'));

  const badge = spec.primitives.find((p) => p.kind === 'badge')!;
  const btn = spec.primitives.find((p) => p.kind === 'button')!;
  assert.is(badge.label, 'Active');
  assert.is(btn.label, 'Submit');
});

compilerLayoutSuite('parses SVG modal, select, and checkbox annotations into accessible TSX', () => {
  const svgWithModal = `<svg viewBox="0 0 900 600" xmlns="http://www.w3.org/2000/svg">
    <rect data-kind="box" x="20" y="20" width="860" height="560" />
    <rect data-kind="select" data-label="Region" x="60" y="60" width="300" height="40" />
    <rect data-kind="checkbox" data-label="Notify team" x="60" y="120" width="240" height="24" />
    <rect data-kind="modal" data-z="30" data-label="Confirm" x="200" y="200" width="400" height="180" />
    <text data-kind="heading" data-z="31" x="224" y="244">Delete Cluster</text>
    <rect data-kind="button" data-z="31" data-label="Confirm Delete" x="224" y="300" width="150" height="40" />
  </svg>`;

  const compiled = compileWireframe(svgWithModal, { id: 'modal-svg', name: 'Modal View' });
  assert.ok(compiled.tsx.code.includes('<select'));
  assert.ok(compiled.tsx.code.includes('type="checkbox"'));
  assert.ok(compiled.tsx.code.includes('<dialog open aria-modal="true"'));
});

compilerLayoutSuite('rejects invalid or empty SVG strings', () => {
  assert.throws(() => parseSvgWireframe('<div>not svg</div>'), /missing <svg>/i);
  assert.throws(() => parseSvgWireframe('<svg viewBox="0 0 100 100"></svg>'), /zero primitives/i);
});

function countTagMatches(code: string, openRe: RegExp, closeRe: RegExp): [number, number] {
  const opens = (code.match(openRe) ?? []).length;
  const closes = (code.match(closeRe) ?? []).length;
  return [opens, closes];
}

compilerLayoutSuite('synthesizes header, nav, main, form, and explicit label htmlFor associations', () => {
  const checkout = PRESET_WIREFRAMES.find((p) => p.id === 'checkout-flow')!;
  const compiled = compileWireframe(checkout);
  const code = compiled.tsx.code;

  assert.ok(code.includes('<header'));
  assert.ok(code.includes('<nav aria-label="Primary navigation"'));
  assert.ok(code.includes('<form onSubmit={onSubmit}'));
  assert.ok(code.includes('<label htmlFor="full-name"'));
  assert.ok(code.includes('<input id="full-name"'));
  assert.ok(code.includes('<label htmlFor="receipt-email"'));
  assert.ok(code.includes('<input id="receipt-email" type="email"'));
  assert.ok(code.includes('<select id="shipping-region"'));
  assert.ok(code.includes('<button type="submit"'));
  assert.ok(code.includes("import type { FormEvent } from 'react';"));
  assert.ok(code.includes('export interface CheckoutPaymentFlowProps'));
});

compilerLayoutSuite('synthesizes aside sidebar and typed .map() repeating cards for KPI grid', () => {
  const kpi = PRESET_WIREFRAMES.find((p) => p.id === 'analytics-kpi')!;
  const compiled = compileWireframe(kpi);
  const code = compiled.tsx.code;

  assert.ok(code.includes('<aside'));
  assert.ok(code.includes('<nav aria-label="Sidebar navigation"'));
  assert.ok(code.includes('cards.map((item, index) =>'));
  assert.ok(code.includes('export interface CardItem'));
  assert.ok(code.includes('cards?: CardItem[]'));
  assert.ok(code.includes('<table'));
  assert.not.ok(code.includes('FormEvent'));
});

compilerLayoutSuite('synthesizes accessible modal dialog landmark with aria-labelledby', () => {
  const settings = PRESET_WIREFRAMES.find((p) => p.id === 'workspace-settings')!;
  const compiled = compileWireframe(settings);
  const code = compiled.tsx.code;

  assert.ok(code.includes('<dialog open aria-modal="true" aria-labelledby='));
  assert.ok(code.includes('<h1 '));
});

compilerLayoutSuite('emits balanced JSX tags and zero unused imports across all presets', () => {
  for (const preset of PRESET_WIREFRAMES) {
    const compiled = compileWireframe(preset);
    const code = compiled.tsx.code;

    const tags = ['header', 'nav', 'aside', 'main', 'section', 'form', 'dialog', 'table', 'button'];
    for (const tag of tags) {
      const [opens, closes] = countTagMatches(
        code,
        new RegExp(`<${tag}(?:\\s|>)`, 'g'),
        new RegExp(`</${tag}>`, 'g')
      );
      assert.is(opens, closes, `Mismatched <${tag}> tags in ${preset.id}`);
    }

    if (code.includes("import type { FormEvent } from 'react';")) {
      assert.ok(code.includes('FormEvent<HTMLFormElement>'));
    }
  }
});
