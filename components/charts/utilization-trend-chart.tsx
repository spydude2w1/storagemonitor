import React from 'react';
import type { ResourceTrendResult } from '@/types/pipeline';

export function UtilizationTrendChart({
  trend,
}: {
  trend: ResourceTrendResult;
}) {
  const width = 620;
  const height = 240;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = trend.points;
  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-4 text-xs text-[#5f6368] dark:text-zinc-400">
        No timestamped observations to plot.
      </div>
    );
  }

  const maxDataX = Math.max(1, points[points.length - 1].x_days);
  const projectedExtraDays =
    trend.breach_projection.status === 'projected' &&
    trend.breach_projection.days_remaining !== null
      ? Math.min(45, Math.max(0, trend.breach_projection.days_remaining))
      : 0;
  const maxX = maxDataX + projectedExtraDays;

  const yValues = points.map((p) => p.value);
  if (trend.threshold !== null) yValues.push(trend.threshold);
  if (trend.prior_baseline !== null) yValues.push(trend.prior_baseline);
  if (trend.intercept !== null && trend.slope_per_day !== null) {
    yValues.push(trend.intercept + trend.slope_per_day * maxX);
  }

  const rawMinY = Math.min(...yValues);
  const rawMaxY = Math.max(...yValues);
  const yRange = Math.max(5, rawMaxY - rawMinY);
  const minY = Math.max(0, Math.floor(rawMinY - yRange * 0.12));
  const maxY = Math.ceil(rawMaxY + yRange * 0.12);

  const scaleX = (x: number) => padLeft + (x / maxX) * plotW;
  const scaleY = (y: number) =>
    padTop + plotH - ((y - minY) / Math.max(1e-6, maxY - minY)) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));

  const hasFit =
    trend.sufficient_data &&
    trend.intercept !== null &&
    trend.slope_per_day !== null;

  const fitStartY = hasFit ? trend.intercept! : 0;
  const fitEndDataY = hasFit
    ? trend.intercept! + trend.slope_per_day! * maxDataX
    : 0;
  const fitProjectedEndY = hasFit
    ? trend.intercept! + trend.slope_per_day! * maxX
    : 0;

  const bandSigma =
    hasFit && trend.residual_std_dev !== null ? 2 * trend.residual_std_dev : 0;

  const startLabel = trend.points[0].timestamp.slice(0, 10);
  const currentLabel = trend.current_timestamp.slice(0, 10);

  return (
    <div className="space-y-2.5">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#09090b]"
        role="img"
        aria-label={`Linear utilization trend chart for ${trend.resource}`}
      >
        {yTicks.map((tick, idx) => {
          const yPos = scaleY(tick);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={yPos}
                x2={width - padRight}
                y2={yPos}
                className="stroke-[#e3e5e8] dark:stroke-[#242429]"
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={yPos + 3}
                textAnchor="end"
                fontSize="10"
                className="fill-[#5f6368] dark:fill-zinc-400"
              >
                {tick.toFixed(0)}
              </text>
            </g>
          );
        })}

        {trend.prior_baseline !== null ? (
          <g>
            <line
              x1={padLeft}
              y1={scaleY(trend.prior_baseline)}
              x2={width - padRight}
              y2={scaleY(trend.prior_baseline)}
              className="stroke-zinc-400 dark:stroke-zinc-600"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={padLeft + 4}
              y={scaleY(trend.prior_baseline) - 4}
              fontSize="9"
              className="fill-[#5f6368] dark:fill-zinc-400"
            >
              Prior baseline ({trend.prior_baseline.toFixed(1)}
              {trend.unit})
            </text>
          </g>
        ) : null}

        {trend.threshold !== null ? (
          <g>
            <line
              x1={padLeft}
              y1={scaleY(trend.threshold)}
              x2={width - padRight}
              y2={scaleY(trend.threshold)}
              className="stroke-[#a8646e] dark:stroke-[#c98790]"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={width - padRight - 4}
              y={scaleY(trend.threshold) - 5}
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              className="fill-[#7c3942] dark:fill-[#d4969e]"
            >
              Threshold: {trend.threshold}
              {trend.unit}
            </text>
          </g>
        ) : null}

        {hasFit && bandSigma > 0 ? (
          <polygon
            points={[
              `${scaleX(0)},${scaleY(fitStartY + bandSigma)}`,
              `${scaleX(maxDataX)},${scaleY(fitEndDataY + bandSigma)}`,
              `${scaleX(maxDataX)},${scaleY(fitEndDataY - bandSigma)}`,
              `${scaleX(0)},${scaleY(fitStartY - bandSigma)}`,
            ].join(' ')}
            className="fill-[#5b7fa6]/12 dark:fill-[#82a8d1]/12"
          />
        ) : null}

        {hasFit ? (
          <>
            <line
              x1={scaleX(0)}
              y1={scaleY(fitStartY)}
              x2={scaleX(maxDataX)}
              y2={scaleY(fitEndDataY)}
              pathLength={1}
              className="stroke-[#47698f] dark:stroke-[#82a8d1] animate-line-draw"
              strokeWidth="2"
            />
            {projectedExtraDays > 0 ? (
              <line
                x1={scaleX(maxDataX)}
                y1={scaleY(fitEndDataY)}
                x2={scaleX(maxX)}
                y2={scaleY(fitProjectedEndY)}
                className="stroke-[#47698f] dark:stroke-[#82a8d1]"
                strokeWidth="1.75"
                strokeDasharray="4 4"
              />
            ) : null}
          </>
        ) : null}

        {points.map((pt) => {
          const cx = scaleX(pt.x_days);
          const cy = scaleY(pt.value);
          if (pt.is_anomaly) {
            return (
              <g key={pt.row_number}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="5.5"
                  className="fill-[#fbf5eb] stroke-[#b88b4a] dark:fill-[#1c160e] dark:stroke-[#cfa86e]"
                  strokeWidth="2"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r="2"
                  className="fill-[#997238] dark:fill-[#d6b17a]"
                />
              </g>
            );
          }
          return (
            <circle
              key={pt.row_number}
              cx={cx}
              cy={cy}
              r="3"
              className={
                hasFit
                  ? 'fill-[#47698f] dark:fill-[#82a8d1]'
                  : 'fill-[#80868b] dark:fill-zinc-400'
              }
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
          y={height - 12}
          fontSize="10"
          className="fill-[#5f6368] dark:fill-zinc-400"
        >
          {startLabel}
        </text>
        <text
          x={scaleX(maxDataX)}
          y={height - 12}
          textAnchor={projectedExtraDays > 0 ? 'middle' : 'end'}
          fontSize="10"
          className="fill-[#444746] dark:fill-zinc-300"
        >
          {currentLabel}
        </text>
        {projectedExtraDays > 0 && trend.breach_projection.projected_date ? (
          <text
            x={width - padRight}
            y={height - 12}
            textAnchor="end"
            fontSize="10"
            fontWeight="600"
            className="fill-[#2e557d] dark:fill-[#93b5dc]"
          >
            {trend.breach_projection.days_remaining !== null &&
            trend.breach_projection.days_remaining > 45
              ? `+45d view (${trend.breach_projection.projected_date})`
              : trend.breach_projection.projected_date}
          </text>
        ) : null}
      </svg>

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#5f6368] dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#47698f] dark:bg-[#82a8d1] inline-block" />
          Clean Observations
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#fbf5eb] dark:bg-[#1c160e] border-2 border-[#b88b4a] dark:border-[#cfa86e] inline-block" />
          Excluded &gt;2σ Anomaly
        </span>
        {hasFit ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#47698f] dark:bg-[#82a8d1] inline-block" />
            OLS Linear Fit (±2σ band)
          </span>
        ) : null}
        {trend.threshold !== null ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 border-t-2 border-dashed border-[#a8646e] dark:border-[#c98790] inline-block" />
            Capacity Threshold
          </span>
        ) : null}
      </div>
    </div>
  );
}
