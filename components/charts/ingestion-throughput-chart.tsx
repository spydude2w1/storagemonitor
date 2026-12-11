'use client';

import React, { useState } from 'react';
import type { IngestionThroughputPoint } from '@/types/pipeline';

export function IngestionThroughputChart({
  series,
}: {
  series: IngestionThroughputPoint[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 520;
  const height = 165;
  const padLeft = 28;
  const padRight = 8;
  const padTop = 12;
  const padBottom = 24;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  if (series.length === 0) {
    return (
      <div className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-4 text-xs text-[#5f6368] dark:text-zinc-400">
        No ingestion throughput data recorded.
      </div>
    );
  }

  const maxObs = Math.max(4, ...series.map((s) => s.observations_count));
  const stepW = plotW / series.length;
  const barW = Math.min(24, Math.max(8, stepW * 0.6));
  const yTicks = [0, Math.round(maxObs / 2), maxObs];
  const hovered = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <div className="space-y-2">
      <div className="min-h-[18px] flex items-center justify-between text-[11px] tabular-nums text-[#5f6368] dark:text-zinc-400">
        {hovered ? (
          <span className="text-[#1f1f1f] dark:text-zinc-200 font-medium animate-fade-slide">
            {hovered.date}: {hovered.observations_count} ingested ·{' '}
            {hovered.anomalies_count} outlier(s)
          </span>
        ) : (
          <span>Daily telemetry throughput (last {series.length} days)</span>
        )}
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#5b7fa6] dark:bg-[#82a8d1] inline-block" />
            Clean
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#b88b4a] dark:bg-[#cfa86e] inline-block" />
            &gt;2σ
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Daily observations processed and anomalies isolated"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {yTicks.map((tick) => {
          const y = padTop + plotH - (tick / maxObs) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-[#e3e5e8] dark:stroke-[#242429]"
                strokeWidth="1"
              />
              <text
                x={padLeft - 5}
                y={y + 3}
                textAnchor="end"
                fontSize="9.5"
                className="fill-[#5f6368] dark:fill-zinc-400"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {series.map((pt, idx) => {
          const centerX = padLeft + idx * stepW + stepW / 2;
          const x = centerX - barW / 2;
          const cleanCount = Math.max(0, pt.observations_count - pt.anomalies_count);
          const totalH = (pt.observations_count / maxObs) * plotH;
          const cleanH = (cleanCount / maxObs) * plotH;
          const anomH = Math.max(0, totalH - cleanH);
          const cleanY = padTop + plotH - cleanH;
          const anomY = cleanY - anomH;
          const isActive = hoveredIdx === idx;

          return (
            <g
              key={pt.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              className="cursor-pointer"
            >
              <rect
                x={centerX - stepW / 2}
                y={padTop}
                width={stepW}
                height={plotH}
                fill="transparent"
              />
              <rect
                x={x}
                y={cleanY}
                width={barW}
                height={Math.max(1, cleanH)}
                rx="3"
                className={`${
                  isActive
                    ? 'fill-[#47698f] dark:fill-[#9bb8db]'
                    : 'fill-[#5b7fa6]/85 dark:fill-[#82a8d1]/80'
                } animate-bar-grow`}
                style={{
                  animationDelay: `${idx * 20}ms`,
                  transition: 'fill 150ms ease, height 250ms ease, y 250ms ease',
                }}
              />
              {pt.anomalies_count > 0 ? (
                <rect
                  x={x}
                  y={anomY}
                  width={barW}
                  height={Math.max(3, anomH)}
                  rx="3"
                  className="fill-[#b88b4a] dark:fill-[#cfa86e] animate-bar-grow"
                  style={{ animationDelay: `${idx * 20}ms` }}
                />
              ) : null}
              {idx === 0 || idx === series.length - 1 || idx % 3 === 0 ? (
                <text
                  x={centerX}
                  y={height - 7}
                  textAnchor="middle"
                  fontSize="9"
                  className="fill-[#5f6368] dark:fill-zinc-400"
                >
                  {pt.date.slice(5)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
