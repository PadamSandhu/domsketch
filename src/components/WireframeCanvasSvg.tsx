'use client';

import React from 'react';
import clsx from 'clsx';
import {
  PrimitiveKind,
  ProjectedBox,
  SplitLine,
  WireframePrimitive,
  WireframeSpec
} from '../shared/types';

export interface WireframeCanvasSvgProps {
  spec: WireframeSpec;
  splitLines?: SplitLine[];
  projectedBoxes?: ProjectedBox[];
  showSplitLines?: boolean;
  showProjected?: boolean;
  selectedPrimitiveId?: string | null;
  onSelectPrimitive?: (id: string) => void;
}

const KIND_STYLES: Record<PrimitiveKind, { fill: string; stroke: string; dash?: string }> = {
  box: { fill: 'rgba(15, 23, 42, 0.45)', stroke: '#334155' },
  text: { fill: 'rgba(51, 65, 85, 0.35)', stroke: '#64748b' },
  heading: { fill: 'rgba(99, 102, 241, 0.16)', stroke: '#818cf8' },
  button: { fill: 'rgba(14, 165, 233, 0.25)', stroke: '#38bdf8' },
  input: { fill: 'rgba(15, 23, 42, 0.85)', stroke: '#475569' },
  select: { fill: 'rgba(15, 23, 42, 0.85)', stroke: '#6366f1' },
  checkbox: { fill: 'rgba(16, 185, 129, 0.18)', stroke: '#34d399' },
  badge: { fill: 'rgba(245, 158, 11, 0.2)', stroke: '#fbbf24' },
  avatar: { fill: 'rgba(139, 92, 246, 0.25)', stroke: '#a78bfa' },
  image: { fill: 'rgba(20, 184, 166, 0.16)', stroke: '#2dd4bf', dash: '4 3' },
  table: { fill: 'rgba(30, 41, 59, 0.65)', stroke: '#64748b' },
  divider: { fill: '#475569', stroke: '#475569' },
  modal: { fill: 'rgba(15, 23, 42, 0.92)', stroke: '#f43f5e' }
};

function renderPrimitiveLabel(prim: WireframePrimitive): string {
  if (prim.label) {
    return prim.label;
  }
  if (prim.placeholder) {
    return prim.placeholder;
  }
  return `${prim.kind}:${prim.id}`;
}

export function WireframeCanvasSvg({
  spec,
  splitLines = [],
  projectedBoxes = [],
  showSplitLines = true,
  showProjected = false,
  selectedPrimitiveId = null,
  onSelectPrimitive
}: WireframeCanvasSvgProps) {
  const orderedPrimitives = [...spec.primitives].sort(
    (a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)
  );

  return (
    <div className="ds-canvas-wrap">
      <svg
        viewBox={`0 0 ${spec.viewportWidth} ${spec.viewportHeight}`}
        className="ds-canvas-svg"
        role="img"
        aria-label={`Wireframe preview for ${spec.name}`}
      >
        <defs>
          <pattern id="ds-grid-bg" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect
          x={0}
          y={0}
          width={spec.viewportWidth}
          height={spec.viewportHeight}
          fill="#0b1120"
        />
        <rect
          x={0}
          y={0}
          width={spec.viewportWidth}
          height={spec.viewportHeight}
          fill="url(#ds-grid-bg)"
        />

        {orderedPrimitives.map((prim) => {
          const style = KIND_STYLES[prim.kind];
          const selected = prim.id === selectedPrimitiveId;
          const rx = prim.kind === 'avatar' ? prim.width / 2 : prim.kind === 'badge' ? 12 : 6;
          return (
            <g
              key={prim.id}
              onClick={onSelectPrimitive ? () => onSelectPrimitive(prim.id) : undefined}
              className={clsx('ds-svg-node', onSelectPrimitive && 'ds-clickable')}
            >
              <rect
                x={prim.x}
                y={prim.y}
                width={prim.width}
                height={prim.height}
                rx={rx}
                fill={style.fill}
                stroke={selected ? '#facc15' : style.stroke}
                strokeWidth={selected ? 2.5 : 1.5}
                strokeDasharray={style.dash}
              />
              {prim.kind !== 'divider' && prim.height >= 16 && (
                <text
                  x={prim.x + 10}
                  y={prim.y + Math.min(20, prim.height * 0.65)}
                  fill="#e2e8f0"
                  fontSize={prim.kind === 'heading' ? 14 : 11}
                  fontWeight={prim.kind === 'heading' ? 600 : 400}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {renderPrimitiveLabel(prim).slice(0, 42)}
                </text>
              )}
            </g>
          );
        })}

        {showProjected &&
          projectedBoxes.map((proj) => (
            <rect
              key={proj.id}
              x={proj.bounds.x}
              y={proj.bounds.y}
              width={proj.bounds.width}
              height={proj.bounds.height}
              fill="none"
              stroke="#22d3ee"
              strokeWidth={1.2}
              strokeDasharray="3 3"
              opacity={0.75}
            />
          ))}

        {showSplitLines &&
          splitLines.map((line) =>
            line.axis === 'horizontal' ? (
              <line
                key={line.id}
                x1={line.start}
                y1={line.position}
                x2={line.end}
                y2={line.position}
                stroke="#f472b6"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                opacity={0.8}
              />
            ) : (
              <line
                key={line.id}
                x1={line.position}
                y1={line.start}
                x2={line.position}
                y2={line.end}
                stroke="#34d399"
                strokeWidth={1.5}
                strokeDasharray="6 4"
                opacity={0.8}
              />
            )
          )}
      </svg>
    </div>
  );
}
