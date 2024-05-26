'use client';

import React from 'react';
import { A11yAnnotation, LayoutNode, SemanticNode } from '../shared/types';

export interface LayoutTreeInspectorProps {
  layoutTree: LayoutNode;
  semanticTree: SemanticNode;
  a11yAnnotations: A11yAnnotation[];
  selectedPrimitiveId?: string | null;
  onSelectPrimitive?: (id: string) => void;
}

function buildLayoutAxisMap(layoutTree: LayoutNode): Map<string, LayoutNode> {
  const map = new Map<string, LayoutNode>();
  function walk(node: LayoutNode): void {
    map.set(node.id, node);
    for (const child of node.children) {
      walk(child);
    }
  }
  walk(layoutTree);
  return map;
}

function formatAxisBadge(layoutNode?: LayoutNode): string {
  if (!layoutNode) {
    return 'node';
  }
  if (layoutNode.axis === 'grid' && layoutNode.gridSpec) {
    return `grid ${layoutNode.gridSpec.columns}x${layoutNode.gridSpec.rows}`;
  }
  if (layoutNode.axis === 'y') {
    return 'flex-col';
  }
  if (layoutNode.axis === 'x') {
    return layoutNode.justifyBetween ? 'flex-row between' : 'flex-row';
  }
  return layoutNode.axis;
}

export function LayoutTreeInspector({
  layoutTree,
  semanticTree,
  a11yAnnotations,
  selectedPrimitiveId = null,
  onSelectPrimitive
}: LayoutTreeInspectorProps) {
  const layoutMap = buildLayoutAxisMap(layoutTree);

  function renderSemanticBranch(node: SemanticNode, depth: number): React.ReactNode {
    const matchedLayout = layoutMap.get(node.layoutNodeId);
    const isSelected = Boolean(node.sourcePrimitiveId && node.sourcePrimitiveId === selectedPrimitiveId);
    const selectable = Boolean(onSelectPrimitive && node.sourcePrimitiveId);
    return (
      <div key={node.id} className="ds-tree-branch" style={{ marginLeft: depth * 14 }}>
        <div
          className={isSelected ? 'ds-tree-row ds-tree-row-selected' : 'ds-tree-row'}
          role={selectable ? 'button' : undefined}
          tabIndex={selectable ? 0 : undefined}
          onClick={selectable ? () => onSelectPrimitive!(node.sourcePrimitiveId!) : undefined}
          onKeyDown={
            selectable
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPrimitive!(node.sourcePrimitiveId!);
                  }
                }
              : undefined
          }
        >
          <span className="ds-tag-pill">{`<${node.role}>`}</span>
          <span className="ds-axis-pill">{formatAxisBadge(matchedLayout)}</span>
          {node.text && <span className="ds-tree-text">{node.text}</span>}
          {node.htmlFor && <span className="ds-a11y-pill">{`for="${node.htmlFor}"`}</span>}
          {node.repeatingGroup && (
            <span className="ds-repeat-pill">
              {`.map(${node.repeatingGroup.items.length})`}
            </span>
          )}
          <span className="ds-class-preview">{node.classes.slice(0, 4).join(' ')}</span>
        </div>
        {node.children.map((child) => renderSemanticBranch(child, depth + 1))}
      </div>
    );
  }

  return (
    <div className="ds-panel">
      <div className="ds-panel-header">
        <h3>Semantic Layout AST</h3>
        <span className="ds-muted">{a11yAnnotations.length} a11y fixes applied</span>
      </div>
      <div className="ds-tree-scroll">{renderSemanticBranch(semanticTree, 0)}</div>
    </div>
  );
}
