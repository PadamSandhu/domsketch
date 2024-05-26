'use client';

import React, { useState } from 'react';
import { A11yAnnotation, EmittedTsx } from '../shared/types';

export interface CodeOutputPanelProps {
  tsx: EmittedTsx;
  a11yAnnotations: A11yAnnotation[];
}

export function CodeOutputPanel({ tsx, a11yAnnotations }: CodeOutputPanelProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(tsx.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  const codeLines = tsx.code.split('\n');

  return (
    <div className="ds-panel">
      <div className="ds-panel-header">
        <div>
          <h3>{`${tsx.componentName}.tsx`}</h3>
          <span className="ds-muted">
            {`${tsx.lineCount} lines · ${tsx.propFields.length} typed props · ${tsx.imports.length} imports`}
          </span>
        </div>
        <button type="button" className="ds-btn-secondary" onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy TSX'}
        </button>
      </div>
      <pre className="ds-code-block">
        <code>
          {codeLines.map((line, index) => (
            <div key={index} className="ds-code-line">
              <span className="ds-line-num">{index + 1}</span>
              <span>{line}</span>
            </div>
          ))}
        </code>
      </pre>
      {a11yAnnotations.length > 0 && (
        <div className="ds-annotations-box">
          <h4>Automated Accessibility Repairs</h4>
          <ul>
            {a11yAnnotations.slice(0, 8).map((item, idx) => (
              <li key={`${item.nodeId}-${idx}`}>
                <code>{item.rule}</code>: {item.detail}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
