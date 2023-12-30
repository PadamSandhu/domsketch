import { CompiledOutput, WireframeSpec } from '../shared/types';
import { projectLayoutBoxes } from '../eval/projection';
import { applyA11yFixes } from './a11y-fixer';
import { buildSceneGraph } from './scene';
import { buildSemanticTree } from './semantics';
import { parseSvgWireframe } from './svg-parser';
import { emitReactTsx } from './tsx-emitter';
import { solveXyCutLayout } from './xy-cut';

export function compileWireframe(
  input: WireframeSpec | string,
  options?: { id?: string; name?: string }
): CompiledOutput {
  const spec = typeof input === 'string' ? parseSvgWireframe(input, options) : input;
  const sceneRoots = buildSceneGraph(spec);
  const { layoutTree, splitLines } = solveXyCutLayout(spec, sceneRoots);
  const semanticTree = buildSemanticTree(layoutTree, spec);
  const a11yAnnotations = applyA11yFixes(semanticTree);
  const tsx = emitReactTsx(semanticTree, spec);
  const projectedBoxes = projectLayoutBoxes(layoutTree, semanticTree);

  return {
    spec,
    sceneRoots,
    layoutTree,
    splitLines,
    semanticTree,
    a11yAnnotations,
    tsx,
    projectedBoxes
  };
}

export { parseSvgWireframe } from './svg-parser';
export { buildSceneGraph, boxArea, intersectionArea, containsBox, unionBoxes } from './scene';
export { detectGridLayout } from './grid-detector';
export { solveXyCutLayout } from './xy-cut';
export { buildSemanticTree } from './semantics';
export { applyA11yFixes } from './a11y-fixer';
export { emitReactTsx } from './tsx-emitter';
export * from './tokens';
