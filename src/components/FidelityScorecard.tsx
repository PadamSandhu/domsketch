'use client';

import React from 'react';
import { EvaluationReport } from '../shared/types';

export interface FidelityScorecardProps {
  report: EvaluationReport;
}

export function FidelityScorecard({ report }: FidelityScorecardProps) {
  const { iou, readingOrder, a11y, overallScore } = report;

  return (
    <div className="ds-panel">
      <div className="ds-panel-header">
        <h3>Spatial Fidelity &amp; Accessibility Scorecard</h3>
        <span className="ds-score-badge">{overallScore.toFixed(1)} / 100</span>
      </div>

      <div className="ds-metrics-grid">
        <div className="ds-metric-card">
          <div className="ds-metric-label">Mean Box IoU</div>
          <div className="ds-metric-val">{(iou.meanIoU * 100).toFixed(1)}%</div>
          <div className="ds-metric-sub">
            Matched {iou.matchedCount} · Missing {iou.missingElements.length}
          </div>
        </div>
        <div className="ds-metric-card">
          <div className="ds-metric-label">Alignment Error</div>
          <div className="ds-metric-val">{iou.alignmentErrorPx.toFixed(1)} px</div>
          <div className="ds-metric-sub">Median IoU {(iou.medianIoU * 100).toFixed(1)}%</div>
        </div>
        <div className="ds-metric-card">
          <div className="ds-metric-label">Kendall-Tau Order</div>
          <div className="ds-metric-val">{readingOrder.kendallTau.toFixed(3)}</div>
          <div className="ds-metric-sub">
            {readingOrder.concordantPairs} concordant / {readingOrder.discordantPairs} inverted
          </div>
        </div>
        <div className="ds-metric-card">
          <div className="ds-metric-label">A11y Audit</div>
          <div className="ds-metric-val">{a11y.score} / 100</div>
          <div className="ds-metric-sub">
            Controls labeled: {a11y.labeledControls}/{a11y.totalControls}
          </div>
        </div>
      </div>

      <div className="ds-box-matches">
        <h4>Per-Element Box IoU Projection</h4>
        <div className="ds-match-list">
          {iou.matches.slice(0, 12).map((match) => (
            <div key={match.targetId} className="ds-match-row">
              <span className="ds-match-id">
                {match.targetLabel || match.targetId} <small>({match.targetKind})</small>
              </span>
              <div className="ds-bar-track">
                <div
                  className="ds-bar-fill"
                  style={{ width: `${Math.round(match.iou * 100)}%` }}
                />
              </div>
              <span className="ds-match-val">{(match.iou * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>

      {a11y.issues.length > 0 && (
        <div className="ds-annotations-box">
          <h4>Audit Findings</h4>
          <ul>
            {a11y.issues.map((issue, idx) => (
              <li key={`${issue.nodeId}-${idx}`}>
                <strong>{issue.severity}</strong> [{issue.rule}]: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
