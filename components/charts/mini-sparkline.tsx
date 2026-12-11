import React from 'react';
import type { AnalyzedPoint, TrendDirection } from '@/types/pipeline';

const STROKE_BY_DIRECTION: Record<TrendDirection, string> = {
  Increasing: '#b88b4a',
  Decreasing: '#5c8d76',
  Stable: '#7a7f87',
  'Insufficient Data': '#a8646e',
};

export function MiniSparkline({
  points,
  direction,
}: {
  points: AnalyzedPoint[];
  direction: TrendDirection;
}) {
  const clean = points.filter((p) => !p.is_anomaly);
  if (clean.length < 2) {
    return <span className="text-[11px] text-slate-400">—</span>;
  }

  const width = 64;
  const height = 20;
  const pad = 2;

  const vals = clean.map((p) => p.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const range = Math.max(1, maxVal - minVal);

  const d = clean
    .map((p, idx) => {
      const x = pad + (idx / (clean.length - 1)) * (width - pad * 2);
      const y = height - pad - ((p.value - minVal) / range) * (height - pad * 2);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const last = clean[clean.length - 1];
  const lastX = width - pad;
  const lastY =
    height - pad - ((last.value - minVal) / range) * (height - pad * 2);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="inline-block overflow-visible"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={STROKE_BY_DIRECTION[direction]}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={lastX}
        cy={lastY}
        r="2"
        fill={STROKE_BY_DIRECTION[direction]}
      />
    </svg>
  );
}
