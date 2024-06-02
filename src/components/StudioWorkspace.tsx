'use client';

import React, { useState } from 'react';
import { SAMPLE_WIREFRAME_SVG } from '../shared/presets';
import { CompiledOutput, EvaluationReport, WireframeSpec } from '../shared/types';
import { CodeOutputPanel } from './CodeOutputPanel';
import { FidelityScorecard } from './FidelityScorecard';
import { LayoutTreeInspector } from './LayoutTreeInspector';
import { WireframeCanvasSvg } from './WireframeCanvasSvg';

export interface StudioWorkspaceProps {
  presets: WireframeSpec[];
  initialCompiled: CompiledOutput;
  initialReport: EvaluationReport;
}

export function StudioWorkspace({ presets, initialCompiled, initialReport }: StudioWorkspaceProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(initialCompiled.spec.id);
  const [mode, setMode] = useState<'json' | 'svg'>('json');
  const [sourceText, setSourceText] = useState<string>(JSON.stringify(initialCompiled.spec, null, 2));
  const [compiled, setCompiled] = useState<CompiledOutput>(initialCompiled);
  const [report, setReport] = useState<EvaluationReport>(initialReport);
  const [showSplitLines, setShowSplitLines] = useState<boolean>(true);
  const [showProjected, setShowProjected] = useState<boolean>(false);
  const [selectedPrimitiveId, setSelectedPrimitiveId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'tsx' | 'ast' | 'score'>('tsx');
  const [statusMessage, setStatusMessage] = useState<string>('Ready');
  const [isCompiling, setIsCompiling] = useState<boolean>(false);

  async function runCompile(payload: { spec?: WireframeSpec; svg?: string; name?: string }): Promise<void> {
    setIsCompiling(true);
    setStatusMessage('Compiling spatial scene graph...');
    try {
      const response = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) {
        setStatusMessage(data.error || 'Compilation failed');
        return;
      }
      setCompiled(data.compiled);
      setReport(data.evaluation);
      setStatusMessage(
        `Compiled ${data.compiled.tsx.componentName}.tsx (${(data.evaluation.iou.meanIoU * 100).toFixed(1)}% IoU)`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Network error');
    } finally {
      setIsCompiling(false);
    }
  }

  function handlePresetSelect(id: string): void {
    const found = presets.find((p) => p.id === id);
    if (!found) {
      return;
    }
    setSelectedPresetId(id);
    setMode('json');
    setSourceText(JSON.stringify(found, null, 2));
    setSelectedPrimitiveId(null);
    void runCompile({ spec: found });
  }

  function handleSwitchMode(nextMode: 'json' | 'svg'): void {
    setMode(nextMode);
    if (nextMode === 'svg') {
      setSourceText(SAMPLE_WIREFRAME_SVG);
      void runCompile({ svg: SAMPLE_WIREFRAME_SVG, name: 'Relay Docs' });
    } else {
      const current = presets.find((p) => p.id === selectedPresetId) ?? presets[0];
      setSourceText(JSON.stringify(current, null, 2));
      void runCompile({ spec: current });
    }
  }

  function handleCompileSource(): void {
    if (mode === 'svg') {
      void runCompile({ svg: sourceText, name: 'Custom SVG Sketch' });
      return;
    }
    try {
      const parsed = JSON.parse(sourceText) as WireframeSpec;
      void runCompile({ spec: parsed });
    } catch {
      setStatusMessage('Invalid JSON syntax in wireframe editor');
    }
  }

  async function handleSaveSketch(): Promise<void> {
    setStatusMessage('Saving sketch to SQLite...');
    try {
      const res = await fetch('/api/sketches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: compiled.spec.name,
          description: compiled.spec.description || '',
          sourceType: mode,
          spec: compiled.spec,
          rawSvg: mode === 'svg' ? sourceText : undefined
        })
      });
      if (res.ok) {
        setStatusMessage(`Saved "${compiled.spec.name}" to workspace`);
      } else {
        const err = await res.json();
        setStatusMessage(err.error || 'Failed to save sketch');
      }
    } catch {
      setStatusMessage('Failed to reach sketches API');
    }
  }

  return (
    <div className="ds-studio">
      <div className="ds-toolbar">
        <div className="ds-toolbar-group">
          <label htmlFor="preset-select" className="ds-label">Preset</label>
          <select id="preset-select" className="ds-select" value={selectedPresetId} onChange={(e) => handlePresetSelect(e.target.value)}>
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>{preset.name}</option>
            ))}
          </select>
          <div className="ds-segmented">
            <button type="button" className={mode === 'json' ? 'ds-seg-active' : 'ds-seg-btn'} onClick={() => handleSwitchMode('json')}>JSON Boxes</button>
            <button type="button" className={mode === 'svg' ? 'ds-seg-active' : 'ds-seg-btn'} onClick={() => handleSwitchMode('svg')}>SVG Wireframe</button>
          </div>
        </div>
        <div className="ds-toolbar-group">
          <label className="ds-toggle">
            <input type="checkbox" checked={showSplitLines} onChange={(e) => setShowSplitLines(e.target.checked)} />
            <span>{`XY-Cut Splits (${compiled.splitLines.length})`}</span>
          </label>
          <label className="ds-toggle">
            <input type="checkbox" checked={showProjected} onChange={(e) => setShowProjected(e.target.checked)} />
            <span>Projected Boxes</span>
          </label>
          <button type="button" className="ds-btn-primary" disabled={isCompiling} onClick={handleCompileSource}>
            {isCompiling ? 'Solving...' : 'Compile TSX'}
          </button>
          <button type="button" className="ds-btn-secondary" onClick={handleSaveSketch}>Save Sketch</button>
        </div>
      </div>

      <div className="ds-status-strip" aria-live="polite">
        <span>{statusMessage}</span>
        <span>{`Viewport: ${compiled.spec.viewportWidth}x${compiled.spec.viewportHeight} · ${compiled.spec.primitives.length} primitives · Overall ${report.overallScore.toFixed(1)}/100`}</span>
      </div>

      <div className="ds-workspace-grid">
        <div className="ds-left-col">
          <div className="ds-panel">
            <div className="ds-panel-header">
              <h3>Spatial Wireframe Canvas</h3>
              <span className="ds-muted">Pink: horizontal cuts · Emerald: vertical cuts</span>
            </div>
            <WireframeCanvasSvg
              spec={compiled.spec}
              splitLines={compiled.splitLines}
              projectedBoxes={compiled.projectedBoxes}
              showSplitLines={showSplitLines}
              showProjected={showProjected}
              selectedPrimitiveId={selectedPrimitiveId}
              onSelectPrimitive={setSelectedPrimitiveId}
            />
          </div>
          <div className="ds-panel">
            <div className="ds-panel-header">
              <h3>{mode === 'svg' ? 'Annotated SVG Input' : 'Wireframe Scene JSON'}</h3>
              <span className="ds-muted">{`${sourceText.split('\n').length} lines`}</span>
            </div>
            <textarea aria-label="Wireframe source editor" className="ds-editor" value={sourceText} onChange={(e) => setSourceText(e.target.value)} spellCheck={false} />
          </div>
        </div>

        <div className="ds-right-col">
          <div className="ds-tabs" role="tablist" aria-label="Compiler output views">
            <button type="button" role="tab" aria-selected={activeTab === 'tsx'} className={activeTab === 'tsx' ? 'ds-tab-active' : 'ds-tab'} onClick={() => setActiveTab('tsx')}>Generated TSX</button>
            <button type="button" role="tab" aria-selected={activeTab === 'ast'} className={activeTab === 'ast' ? 'ds-tab-active' : 'ds-tab'} onClick={() => setActiveTab('ast')}>Layout AST</button>
            <button type="button" role="tab" aria-selected={activeTab === 'score'} className={activeTab === 'score' ? 'ds-tab-active' : 'ds-tab'} onClick={() => setActiveTab('score')}>{`Fidelity Scorecard (${report.overallScore.toFixed(0)})`}</button>
          </div>
          {activeTab === 'tsx' && <CodeOutputPanel tsx={compiled.tsx} a11yAnnotations={compiled.a11yAnnotations} />}
          {activeTab === 'ast' && (
            <LayoutTreeInspector
              layoutTree={compiled.layoutTree}
              semanticTree={compiled.semanticTree}
              a11yAnnotations={compiled.a11yAnnotations}
              selectedPrimitiveId={selectedPrimitiveId}
              onSelectPrimitive={setSelectedPrimitiveId}
            />
          )}
          {activeTab === 'score' && <FidelityScorecard report={report} />}
        </div>
      </div>
    </div>
  );
}
