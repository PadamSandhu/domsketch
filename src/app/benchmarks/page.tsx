import React from 'react';
import { runBenchmarkSuite } from '../../eval/benchmark';

export default function BenchmarksPage() {
  const summary = runBenchmarkSuite();

  return (
    <div className="ds-studio">
      <div className="ds-panel">
        <div className="ds-panel-header">
          <h3>DOMSketch Benchmark Suite</h3>
          <span className="ds-score-badge">
            Avg Score: {summary.averageOverallScore.toFixed(1)} / 100
          </span>
        </div>

        <div className="ds-metrics-grid">
          <div className="ds-metric-card">
            <div className="ds-metric-label">Suite Cases</div>
            <div className="ds-metric-val">{summary.totalCases}</div>
            <div className="ds-metric-sub">Built-in wireframe fixtures</div>
          </div>
          <div className="ds-metric-card">
            <div className="ds-metric-label">Average Box IoU</div>
            <div className="ds-metric-val">{(summary.averageIoU * 100).toFixed(1)}%</div>
            <div className="ds-metric-sub">
              Mean center error {summary.averageAlignmentErrorPx.toFixed(1)} px
            </div>
          </div>
          <div className="ds-metric-card">
            <div className="ds-metric-label">Kendall-Tau Order</div>
            <div className="ds-metric-val">{summary.averageKendallTau.toFixed(3)}</div>
            <div className="ds-metric-sub">Visual vs DOM sequence correlation</div>
          </div>
          <div className="ds-metric-card">
            <div className="ds-metric-label">Average A11y Score</div>
            <div className="ds-metric-val">{summary.averageA11yScore.toFixed(0)} / 100</div>
            <div className="ds-metric-sub">Static landmark &amp; label verifier</div>
          </div>
        </div>
      </div>

      <div className="ds-panel">
        <div className="ds-panel-header">
          <h3>Per-Wireframe Breakdown</h3>
        </div>
        <div className="ds-table-wrap">
          <table className="ds-table">
            <thead>
              <tr>
                <th>Wireframe</th>
                <th>Primitives</th>
                <th>Grids</th>
                <th>Mean IoU</th>
                <th>Align Err</th>
                <th>Kendall-Tau</th>
                <th>A11y</th>
                <th>Overall</th>
                <th>TSX Lines</th>
              </tr>
            </thead>
            <tbody>
              {summary.cases.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.primitiveCount}</td>
                  <td>{item.gridCount}</td>
                  <td>{(item.meanIoU * 100).toFixed(1)}%</td>
                  <td>{item.alignmentErrorPx.toFixed(1)} px</td>
                  <td>{item.kendallTau.toFixed(3)}</td>
                  <td>{item.a11yScore}</td>
                  <td>{item.overallScore.toFixed(1)}</td>
                  <td>{item.tsxLineCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
