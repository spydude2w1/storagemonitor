'use client';

import React, { useState } from 'react';
import type { ResourceTrendResult } from '@/types/pipeline';

const SERIES_COLORS = [
  '#5b7fa6', // muted steel blue
  '#5c8d76', // muted sage
  '#b88b4a', // muted ochre
  '#6b8fa3', // soft slate teal
  '#7a7f87', // neutral graphite
  '#a8646e', // dusty rose
];

export function MultiResourceTrajectoryChart({
  trends,
  onSelectResource,
}: {
  trends: ResourceTrendResult[];
  onSelectResource: (resourceId: string) => void;
}) {
  const plottable = trends.filter((t) => t.points.length >= 2).slice(0, 6);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [focusedResourceId, setFocusedResourceId] = useState<string | null>(
    null
  );

  const width = 620;
  const height = 225;
  const padLeft = 38;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  if (plottable.length === 0) {
    return (
      <div className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-4 text-xs text-[#5f6368] dark:text-zinc-400">
        No multi-point time series available to plot.
      </div>
    );
  }

  const allMs = plottable.flatMap((t) => t.points.map((p) => p.timestamp_ms));
  const minMs = Math.min(...allMs);
  const maxMs = Math.max(...allMs);
  const spanMs = Math.max(86_400_000, maxMs - minMs);

  const allVals = plottable.flatMap((t) =>
    t.points.filter((p) => !p.is_anomaly).map((p) => p.value)
  );
  const minY = Math.max(0, Math.floor(Math.min(...allVals, 40) / 10) * 10);
  const maxY = Math.min(100, Math.ceil(Math.max(...allVals, 90) / 10) * 10);

  const scaleX = (ms: number) => padLeft + ((ms - minMs) / spanMs) * plotW;
  const scaleY = (v: number) =>
    padTop + plotH - ((v - minY) / Math.max(1, maxY - minY)) * plotH;

  const yTicks = [minY, Math.round((minY + maxY) / 2), 85, maxY].filter(
    (v, idx, arr) => v >= minY && v <= maxY && arr.indexOf(v) === idx
  );

  const uniqueDates = Array.from(
    new Set(
      plottable.flatMap((t) =>
        t.points.map((p) => p.timestamp.slice(0, 10))
      )
    )
  ).sort();

  const startDate = new Date(minMs).toISOString().slice(5, 10);
  const midDate = new Date(minMs + spanMs / 2).toISOString().slice(5, 10);
  const endDate = new Date(maxMs).toISOString().slice(5, 10);

  const hoveredReadout = hoveredDate
    ? plottable
        .map((t, idx) => {
          const match = t.points.find(
            (p) => p.timestamp.slice(0, 10) === hoveredDate
          );
          if (!match) return null;
          return {
            resource: t.resource,
            value: match.value,
            unit: t.unit,
            color: SERIES_COLORS[idx % SERIES_COLORS.length],
            isAnomaly: match.is_anomaly,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    : [];

  return (
    <div className="space-y-2.5">
      {/* Live hover readout strip */}
      <div className="min-h-[22px] flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
        {hoveredDate && hoveredReadout.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3 text-[#444746] dark:text-zinc-300 animate-fade-slide">
            <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
              {hoveredDate}:
            </span>
            {hoveredReadout.slice(0, 4).map((item) => (
              <span
                key={item.resource}
                className="inline-flex items-center gap-1.5"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.resource.split('-').slice(0, 2).join('-')}:</span>
                <strong
                  className={
                    item.isAnomaly
                      ? 'text-[#785320] dark:text-[#d6b17a]'
                      : 'text-[#1f1f1f] dark:text-zinc-100'
                  }
                >
                  {item.value.toFixed(1)}
                  {item.unit}
                  {item.isAnomaly ? ' (outlier)' : ''}
                </strong>
              </span>
            ))}
          </div>
        ) : (
          <span className="text-[#5f6368] dark:text-zinc-400">
            Hover chart dates to inspect point telemetry · Click any resource tag to drill in
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto"
        role="img"
        aria-label="Multi-resource utilization trajectories"
        onMouseLeave={() => setHoveredDate(null)}
      >
        {/* Subtle threshold zone tint >= 85% */}
        {85 <= maxY ? (
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={Math.max(0, scaleY(85) - padTop)}
            className="fill-[#a8646e]/6 dark:fill-[#c98790]/8"
          />
        ) : null}

        {yTicks.map((tick) => {
          const y = scaleY(tick);
          const isWarnRef = tick === 85;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className={
                  isWarnRef
                    ? 'stroke-[#a8646e]/60 dark:stroke-[#c98790]/45'
                    : 'stroke-[#e3e5e8] dark:stroke-[#242429]'
                }
                strokeWidth="1"
                strokeDasharray={isWarnRef ? '4 4' : undefined}
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                className={
                  isWarnRef
                    ? 'fill-[#7c3942] dark:fill-[#d4969e] font-medium'
                    : 'fill-[#5f6368] dark:fill-zinc-400'
                }
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {/* Vertical hover cursor line */}
        {hoveredDate ? (
          <line
            x1={scaleX(new Date(`${hoveredDate}T00:00:00Z`).getTime())}
            y1={padTop}
            x2={scaleX(new Date(`${hoveredDate}T00:00:00Z`).getTime())}
            y2={height - padBottom}
            className="stroke-[#5b7fa6]/45 dark:stroke-[#82a8d1]/45"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        ) : null}

        {plottable.map((trend, idx) => {
          const color = SERIES_COLORS[idx % SERIES_COLORS.length];
          const cleanPts = trend.points.filter((p) => !p.is_anomaly);
          const pathD = cleanPts
            .map((p, i) => {
              const x = scaleX(p.timestamp_ms).toFixed(1);
              const y = scaleY(p.value).toFixed(1);
              return `${i === 0 ? 'M' : 'L'}${x},${y}`;
            })
            .join(' ');
          const last = cleanPts[cleanPts.length - 1];
          const isDimmed =
            focusedResourceId !== null && focusedResourceId !== trend.resource_id;

          return (
            <g
              key={trend.resource_id}
              style={{
                opacity: isDimmed ? 0.2 : 1,
                transition: 'opacity 180ms ease',
              }}
            >
              <path
                d={pathD}
                pathLength={1}
                fill="none"
                stroke={color}
                strokeWidth={trend.sufficient_data ? '1.9' : '1.4'}
                strokeDasharray={trend.sufficient_data ? undefined : '3 3'}
                strokeLinejoin="round"
                strokeLinecap="round"
                className={trend.sufficient_data ? 'animate-line-draw' : undefined}
              />
              {last ? (
                <circle
                  cx={scaleX(last.timestamp_ms)}
                  cy={scaleY(last.value)}
                  r="3"
                  fill={color}
                />
              ) : null}
            </g>
          );
        })}

        {/* Invisible vertical hit columns for smooth date hovering */}
        {uniqueDates.map((d) => {
          const ms = new Date(`${d}T00:00:00Z`).getTime();
          const cx = scaleX(ms);
          const colW = Math.max(8, plotW / Math.max(1, uniqueDates.length));
          return (
            <rect
              key={d}
              x={cx - colW / 2}
              y={padTop}
              width={colW}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoveredDate(d)}
            />
          );
        })}

        <line
          x1={padLeft}
          y1={height - padBottom}
          x2={width - padRight}
          y2={height - padBottom}
          className="stroke-[#d2d5da] dark:stroke-[#323238]"
          strokeWidth="1"
        />
        <text
          x={padLeft}
          y={height - 10}
          fontSize="10"
          className="fill-[#5f6368] dark:fill-zinc-400"
        >
          {startDate}
        </text>
        <text
          x={padLeft + plotW / 2}
          y={height - 10}
          textAnchor="middle"
          fontSize="10"
          className="fill-[#5f6368] dark:fill-zinc-400"
        >
          {midDate}
        </text>
        <text
          x={width - padRight}
          y={height - 10}
          textAnchor="end"
          fontSize="10"
          className="fill-[#444746] dark:fill-zinc-300"
        >
          {endDate}
        </text>
      </svg>

      {/* Interactive Series Pills */}
      <div className="flex flex-wrap gap-1.5">
        {plottable.map((trend, idx) => {
          const color = SERIES_COLORS[idx % SERIES_COLORS.length];
          return (
            <button
              key={trend.resource_id}
              type="button"
              onMouseEnter={() => setFocusedResourceId(trend.resource_id)}
              onMouseLeave={() => setFocusedResourceId(null)}
              onClick={() => onSelectResource(trend.resource_id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#18181b] px-3 py-1 text-[11px] font-medium text-[#444746] dark:text-zinc-200 hover:border-[#cdd0d5] dark:hover:border-zinc-500 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] cursor-pointer tabular-nums transition-all duration-150"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              <span>{trend.resource}</span>
              <span className="text-[#5f6368] dark:text-zinc-400">
                {trend.current_value.toFixed(1)}
                {trend.unit}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
